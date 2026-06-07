import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { flushSync } from "react-dom";
import {
  Plane,
  LogOut,
  Plus,
  Search,
  Trash2,
  Edit,
  ChevronUp,
  Download,
  Eye,
  Terminal,
  Database,
  RefreshCw,
  X
} from "lucide-react";
import CreateBookingModal from "./components/CreateBookingModal.jsx";
import ConfirmModal from "./components/ConfirmModal.jsx";
import AlertModal from "./components/AlertModal.jsx";
import StatsCards from "./components/StatsCards.jsx";
import { buildSuggestionsFromBookings } from "./utils/bookingSuggestions.js";

function isTokenExpired(token) {
  try {
    const part = token.split(".")[1];
    if (!part) return true;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    if (!payload?.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function clearStoredSession() {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin_profile");
}

function authFetchOptions(token, init = {}) {
  return {
    credentials: "include",
    ...init,
    headers: {
      ...(init.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
}

function readStoredSession() {
  try {
    const storedToken = localStorage.getItem("admin_token");
    const profileRaw = localStorage.getItem("admin_profile");
    if (!storedToken || !profileRaw || isTokenExpired(storedToken)) {
      clearStoredSession();
      return { isLoggedIn: false, token: "", admin: null };
    }
    return {
      isLoggedIn: true,
      token: storedToken,
      admin: JSON.parse(profileRaw),
    };
  } catch {
    clearStoredSession();
    return { isLoggedIn: false, token: "", admin: null };
  }
}

function App() {
  const storedSession = readStoredSession();
  const [isLoggedIn, setIsLoggedIn] = useState(storedSession.isLoggedIn);
  const [token, setToken] = useState(storedSession.token);
  const [admin, setAdmin] = useState(storedSession.admin);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsTotal, setBookingsTotal] = useState(0);
  const [stats, setStats] = useState({
    totalBookings: 0,
    todayBookings: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
    totalRevenue: 0,
    recentLogs: []
  });
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const skipSearchDebounce = useRef(false);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [itemsLimit, setItemsLimit] = useState(10);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [bookingFormMode, setBookingFormMode] = useState("create");
  const [editingBooking, setEditingBooking] = useState(null);
  const [fieldSuggestions, setFieldSuggestions] = useState({});
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState({ text: "", type: "success" });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, id: "", ref: "" });
  const [sessionChecked, setSessionChecked] = useState(!storedSession.isLoggedIn);

  useEffect(() => {
    if (!storedSession.isLoggedIn || !storedSession.token) {
      setSessionChecked(true);
      return;
    }

    let cancelled = false;
    const restoreSession = async () => {
      try {
        const res = await fetch("/api/auth/me", authFetchOptions(storedSession.token));
        if (cancelled) return;
        if (!res.ok) {
          clearStoredSession();
          setToken("");
          setAdmin(null);
          setIsLoggedIn(false);
          setBookings([]);
          return;
        }
        const data = await res.json();
        if (data.success && data.admin) {
          setAdmin(data.admin);
          localStorage.setItem("admin_profile", JSON.stringify(data.admin));
        }
      } catch {
        if (!cancelled) {
          clearStoredSession();
          setToken("");
          setAdmin(null);
          setIsLoggedIn(false);
          setBookings([]);
        }
      } finally {
        if (!cancelled) setSessionChecked(true);
      }
    };

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const clearFilters = () => {
    skipSearchDebounce.current = true;
    setSearchInput("");
    setSearchTerm("");
    setSelectedStatus("All");
    setCurrentPage(1);
    setRefreshTrigger((prev) => prev + 1);
  };
  const hasActiveFilters = searchTerm.trim() !== "" || selectedStatus !== "All" || currentPage > 1;

  useEffect(() => {
    if (skipSearchDebounce.current) {
      skipSearchDebounce.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const dashboardAbortRef = useRef(null);

  const handleLogout = useCallback(async () => {
    try {
      await fetch(
        "/api/auth/logout",
        authFetchOptions(token, { method: "POST" })
      );
    } catch {
    } finally {
      clearStoredSession();
      setToken("");
      setAdmin(null);
      setIsLoggedIn(false);
      setSessionChecked(true);
      setBookings([]);
    }
  }, [token]);

  const fetchDashboardData = useCallback(async () => {
    if (!isLoggedIn || !token || !sessionChecked) return;

    if (dashboardAbortRef.current) {
      dashboardAbortRef.current.abort();
    }
    const controller = new AbortController();
    dashboardAbortRef.current = controller;
    const { signal } = controller;

    const search = searchTerm.trim();
    const queryParams = new URLSearchParams({
      status: selectedStatus,
      sortBy,
      sortOrder,
      page: String(currentPage),
      limit: String(itemsLimit),
    });
    if (search) queryParams.set("search", search);

    const withSignal = (init = {}) => authFetchOptions(token, { ...init, signal });

    setDashboardLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        fetch("/api/dashboard/stats", withSignal()),
        fetch(`/api/bookings?${queryParams}`, withSignal()),
      ]);

      if (signal.aborted) return;

      if (statsRes.status === 401 || listRes.status === 401) {
        handleLogout();
        return;
      }

      const statsData = await statsRes.json();
      if (statsRes.ok && statsData.success) {
        setStats(statsData.stats);
      }

      const listData = await listRes.json();
      if (listRes.ok && listData.success) {
        const pages = Math.max(listData.pages || 1, 1);
        const list = Array.isArray(listData.bookings) ? listData.bookings : [];
        setBookingsTotal(Number(listData.total) || list.length);
        if (currentPage > pages) {
          if (currentPage !== 1) {
            setCurrentPage(1);
            return;
          }
          setBookings(list);
          setTotalPages(pages);
        } else {
          setBookings(list);
          setTotalPages(pages);
        }
      } else {
        setBookings([]);
        setFeedbackMsg({
          text: listData.message || "Could not load bookings. Try clearing filters.",
          type: "error",
        });
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
      setFeedbackMsg({ text: "Error polling backend clusters. Check server nodes.", type: "error" });
    } finally {
      if (!signal.aborted) {
        setDashboardLoading(false);
      }
    }
  }, [
    isLoggedIn,
    token,
    sessionChecked,
    searchTerm,
    selectedStatus,
    sortBy,
    sortOrder,
    currentPage,
    itemsLimit,
    handleLogout,
  ]);

  const loadFieldSuggestions = useCallback(async () => {
    if (!token) return;
    try {
      const queryParams = new URLSearchParams({
        status: "All",
        page: "1",
        limit: "500",
        sortBy: "createdAt",
        sortOrder: "desc",
      });
      const res = await fetch(`/api/bookings?${queryParams}`, authFetchOptions(token));
      const data = await res.json();
      if (res.ok && data.success) {
        setFieldSuggestions(buildSuggestionsFromBookings(data.bookings || []));
      }
    } catch {
      /* suggestions are optional */
    }
  }, [token]);

  const openCreateTicket = useCallback(() => {
    setBookingFormMode("create");
    setEditingBooking(null);
    setIsCreateModalOpen(true);
    loadFieldSuggestions();
  }, [loadFieldSuggestions]);

  useEffect(() => {
    fetchDashboardData();
    return () => {
      if (dashboardAbortRef.current) {
        dashboardAbortRef.current.abort();
        dashboardAbortRef.current = null;
      }
    };
  }, [fetchDashboardData, refreshTrigger]);
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch(
        "/api/auth/login",
        authFetchOptions("", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        })
      );
      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("admin_token", data.token);
        localStorage.setItem("admin_profile", JSON.stringify(data.admin));
        setToken(data.token);
        setAdmin(data.admin);
        setIsLoggedIn(true);
        setSessionChecked(true);
        skipSearchDebounce.current = true;
        flushSync(() => {
          setSearchInput("");
          setSearchTerm("");
          setSelectedStatus("All");
          setCurrentPage(1);
        });
        setRefreshTrigger((prev) => prev + 1);
        setFeedbackMsg({ text: data.message, type: "success" });
      } else {
        setAuthError(data.message || "Verification rejected. Check credentials.");
      }
    } catch (err) {
      setAuthError("Connection to airline auth gate failed. Try again.");
    } finally {
      setAuthLoading(false);
    }
  };
  const handleSaveBooking = async (payload, mode = "create") => {
    try {
      const isUpdate = mode === "edit" && Boolean(editingBooking?._id || editingBooking?.id);
      const bookingId = editingBooking?._id || editingBooking?.id;
      const body = { ...payload };
      if (!isUpdate) {
        delete body._id;
        delete body.id;
        delete body.bookingReference;
        delete body.trackingId;
        delete body.createdAt;
        delete body.updatedAt;
      }
      const url = isUpdate && bookingId ? `/api/bookings/${bookingId}` : "/api/bookings";
      const method = isUpdate && bookingId ? "PUT" : "POST";
      const res = await fetch(
        url,
        authFetchOptions(token, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        })
      );
      const data = await res.json();
      if (res.ok && data.success) {
        const saved = data.booking;
        setIsCreateModalOpen(false);
        setEditingBooking(null);
        setBookingFormMode("create");
        skipSearchDebounce.current = true;
        flushSync(() => {
          setSearchInput("");
          setSearchTerm("");
          setSelectedStatus("All");
          setCurrentPage(1);
        });
        if (saved) {
          const savedId = saved._id || saved.id;
          setBookings((prev) => {
            const rest = prev.filter((b) => (b._id || b.id) !== savedId);
            return [saved, ...rest];
          });
          setBookingsTotal((t) => Math.max(t + 1, 1));
        }
        setFeedbackMsg({ text: data.message, type: "success" });
        if (!isUpdate) loadFieldSuggestions();
        setRefreshTrigger((prev) => prev + 1);
      } else {
        setFeedbackMsg({ text: data.message || "Failure writing ticket.", type: "error" });
      }
    } catch (err) {
      setFeedbackMsg({ text: "Cluster write error. Server rejected transaction.", type: "error" });
    }
  };
  const openDeleteConfirm = (id, ref) => {
    setConfirmDialog({ open: true, id, ref });
  };

  const handleDeleteBooking = async () => {
    const { id, ref } = confirmDialog;
    setConfirmDialog({ open: false, id: "", ref: "" });
    if (!id) return;
    try {
      const res = await fetch(
        `/api/bookings/${id}`,
        authFetchOptions(token, { method: "DELETE" })
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedbackMsg({ text: data.message, type: "success" });
        setRefreshTrigger((prev) => prev + 1);
      } else {
        setFeedbackMsg({ text: data.message || "Fail to archive document.", type: "error" });
      }
    } catch {
      setFeedbackMsg({ text: "Archiving process returned exception.", type: "error" });
    }
  };
  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await fetch(
        `/api/bookings/${id}/status`,
        authFetchOptions(token, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingStatus: newStatus }),
        })
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedbackMsg({ text: data.message, type: "success" });
        setRefreshTrigger((prev) => prev + 1);
      } else {
        setFeedbackMsg({ text: data.message || "Failed to update flight status state.", type: "error" });
      }
    } catch {
      setFeedbackMsg({ text: "Failed state migration route.", type: "error" });
    }
  };
  const getStatusStyle = (status) => {
    switch (status) {
      case "Confirmed":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "Booked":
        return "bg-indigo-100 text-indigo-800 border-indigo-300";
      case "Pending":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "Cancelled":
        return "bg-rose-100 text-rose-800 border-rose-300";
      case "Completed":
        return "bg-slate-100 text-slate-805 border-slate-350";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white", children: [
    /* @__PURE__ */ jsx(AlertModal, {
      isOpen: Boolean(feedbackMsg.text),
      message: feedbackMsg.text,
      type: feedbackMsg.type,
      onClose: () => setFeedbackMsg({ text: "", type: "success" })
    }),
    /* @__PURE__ */ jsx(AlertModal, {
      isOpen: Boolean(authError),
      title: "Login Failed",
      message: authError,
      type: "error",
      onClose: () => setAuthError("")
    }),
    /* @__PURE__ */ jsx(ConfirmModal, {
      isOpen: confirmDialog.open,
      title: "Delete Ticket?",
      message: `Are you sure you want to delete and soft-archive Booking Ticket Reference [${confirmDialog.ref}]?`,
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      onConfirm: handleDeleteBooking,
      onClose: () => setConfirmDialog({ open: false, id: "", ref: "" })
    }),
    !isLoggedIn ? (
      // ==========================================
      // AUTHORIZATION ENTRANCE SPLIT-WALL
      // ==========================================
      /* @__PURE__ */ jsxs("div", { className: "min-h-screen grid grid-cols-1 lg:grid-cols-12", children: [
        /* @__PURE__ */ jsxs("div", { className: "lg:col-span-7 bg-slate-900 text-white p-8 lg:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[400px]", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-4 max-w-lg z-10 px-4", children: [
            /* @__PURE__ */ jsx("span", { className: "inline-block px-2.5 py-1 bg-amber-500/10 text-amber-400 text-[10px] font-bold tracking-widest rounded border border-amber-500/20 uppercase", children: "Admin Portal" }),
            /* @__PURE__ */ jsx("h1", { className: "text-3xl lg:text-5xl font-extrabold tracking-tight text-white", children: "FLYAWWAYS" }),
            /* @__PURE__ */ jsx("p", { className: "text-lg lg:text-xl font-semibold text-amber-400/90", children: "Air Ticket Company" }),
            /* @__PURE__ */ jsx("p", { className: "text-sm text-slate-300 leading-relaxed mx-auto", children: "Manage flight bookings, passenger records, and tickets from one secure dashboard." })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "absolute -right-32 -bottom-32 text-indigo-950 opacity-15", children: /* @__PURE__ */ jsx(Plane, { className: "w-128 h-128 rotate-45 stroke-1" }) })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "lg:col-span-5 bg-white p-8 lg:p-16 flex flex-col justify-center border-l border-slate-100", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md w-full mx-auto space-y-6", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsx("h2", { className: "text-xl font-bold text-slate-900", children: "Sign In to Dashboard" }),
          ] }),
          /* @__PURE__ */ jsxs("form", { onSubmit: handleLogin, className: "space-y-4", children: [
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5", children: "ADMIN EMAIL" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "email",
                  required: true,
                  autoComplete: "email",
                  placeholder: "Enter admin email",
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  className: "w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded px-3 py-2.5 focus:bg-white focus:ring-1 focus:ring-indigo-600 focus:outline-hidden"
                }
              )
            ] }),
            /* @__PURE__ */ jsxs("div", { children: [
              /* @__PURE__ */ jsx("label", { className: "block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1.5", children: "SECURITY ACCESS PASSWORD" }),
              /* @__PURE__ */ jsx(
                "input",
                {
                  type: "password",
                  required: true,
                  placeholder: "Enter access password",
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  className: "w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded px-3 py-2.5 focus:bg-white focus:ring-1 focus:ring-indigo-600 focus:outline-hidden"
                }
              )
            ] }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "submit",
                disabled: authLoading,
                className: "w-full py-3 px-4 bg-indigo-600 hover:bg-slate-900 font-bold text-white text-xs rounded transition uppercase tracking-wider shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer",
                children: authLoading ? /* @__PURE__ */ jsxs(Fragment, { children: [
                  /* @__PURE__ */ jsx("div", { className: "animate-spin rounded-full h-4 w-4 border-b-2 border-white" }),
                  /* @__PURE__ */ jsx("span", { children: "Authorizing..." })
                ] }) : "Authenticate Client"
              }
            )
          ] })
        ] }) })
      ] })
    ) : !sessionChecked ? (
      /* @__PURE__ */ jsx("div", { className: "min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm font-semibold", children: "Restoring admin session..." })
    ) : (
      // ==========================================
      // AUTHENTICATED WORKSPACE WORK ENVIRONMENT
      // ==========================================
      /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-slate-50 font-sans text-slate-900 flex w-full", children: [
        /* @__PURE__ */ jsxs("aside", { className: "w-20 bg-slate-900 text-slate-300 hidden md:flex flex-col items-center py-8 space-y-8 shadow-2xl shrink-0", children: [
          /* @__PURE__ */ jsx("div", { className: "w-11 h-11 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-indigo-900/40 hover:scale-105 transition duration-300", children: /* @__PURE__ */ jsx(Plane, { className: "w-5.5 h-5.5 rotate-45 text-white" }) }),
          /* @__PURE__ */ jsxs("nav", { className: "flex-1 flex flex-col space-y-5 pt-4", children: [
            /* @__PURE__ */ jsx(
              "div",
              {
                className: "p-3 bg-slate-800 text-indigo-400 rounded-xl shadow-xs cursor-pointer border border-slate-750 transition duration-200",
                title: "Unified Dispatch Control",
                children: /* @__PURE__ */ jsx(Database, { className: "w-5.5 h-5.5" })
              }
            ),
            /* @__PURE__ */ jsx(
              "div",
              {
                onClick: openCreateTicket,
                className: "p-3 text-slate-500 hover:text-indigo-400 hover:bg-slate-800/50 rounded-xl transition duration-200 cursor-pointer",
                title: "Add New Passenger Ticket",
                children: /* @__PURE__ */ jsx(Plus, { className: "w-5.5 h-5.5" })
              }
            ),
            /* @__PURE__ */ jsx(
              "div",
              {
                onClick: () => setRefreshTrigger((prev) => prev + 1),
                className: "p-3 text-slate-500 hover:text-indigo-400 hover:bg-slate-800/50 rounded-xl transition duration-200 cursor-pointer",
                title: "Force Reload Data Clusters",
                children: /* @__PURE__ */ jsx(RefreshCw, { className: `w-5.5 h-5.5 ${dashboardLoading ? "animate-spin" : ""}` })
              }
            )
          ] }),
          /* @__PURE__ */ jsx(
            "div",
            {
              onClick: handleLogout,
              className: "p-3 text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 rounded-xl transition duration-200 mt-auto cursor-pointer",
              title: "Sign Out Console",
              children: /* @__PURE__ */ jsx(LogOut, { className: "w-5.5 h-5.5" })
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col min-w-0 min-h-screen", children: [
          /* @__PURE__ */ jsxs("header", { className: "h-16 bg-white border-b border-slate-200/80 px-6 lg:px-8 flex items-center justify-between sticky top-0 z-40 shadow-xs text-slate-800 shrink-0", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center space-x-4", children: [
              /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsx(Plane, { className: "w-5 h-5 text-indigo-600 rotate-45 block md:hidden" }),
                /* @__PURE__ */ jsx("h1", { className: "text-sm md:text-base font-bold text-slate-900 tracking-tight", children: "FLYAWWAYS" })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "hidden md:block h-5 w-px bg-slate-200 mx-2" }),
              /* @__PURE__ */ jsxs("div", { className: "relative hidden md:block", children: [
                /* @__PURE__ */ jsx(
                  "input",
                  {
                    type: "text",
                    placeholder: "Search passenger, ref or track ID...",
                    value: searchInput,
                    onChange: (e) => setSearchInput(e.target.value),
                    className: "bg-slate-50 border border-slate-200 focus:bg-white rounded-lg py-1.5 pl-9 pr-4 text-xs w-72 focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 outline-none transition-all font-semibold"
                  }
                ),
                /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "flex items-center space-x-4 md:space-x-6", children: [
              /* @__PURE__ */ jsxs(
                "button",
                {
                  onClick: openCreateTicket,
                  className: "flex items-center space-x-1.5 bg-indigo-600 hover:bg-slate-900 text-white px-3.5 py-1.5 md:px-4 md:py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer",
                  children: [
                    /* @__PURE__ */ jsx(Plus, { className: "w-4 h-4" }),
                    /* @__PURE__ */ jsx("span", { children: "New Ticket" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxs("div", { className: "flex items-center space-x-3 border-l border-slate-100 pl-4 md:pl-6", children: [
                /* @__PURE__ */ jsxs("div", { className: "text-right hidden sm:block", children: [
                  /* @__PURE__ */ jsx("p", { className: "text-xs font-bold text-slate-800 leading-tight", children: admin?.name || "System Admin" }),
                  /* @__PURE__ */ jsxs("p", { className: "text-[10px] text-slate-400 tracking-wide", children: [
                    "@",
                    admin?.username || "admin"
                  ] })
                ] }),
                /* @__PURE__ */ jsx("div", { className: "w-8 h-8 md:w-10 md:h-10 bg-indigo-50 border-2 border-indigo-100 rounded-full overflow-hidden flex items-center justify-center text-indigo-700 font-extrabold text-xs", children: admin?.username ? admin.username.substring(0, 2).toUpperCase() : "AD" })
              ] }),
              /* @__PURE__ */ jsx(
                "button",
                {
                  onClick: handleLogout,
                  title: "Sign Out",
                  className: "p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer md:hidden block",
                  children: /* @__PURE__ */ jsx(LogOut, { className: "w-4 h-4" })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxs("main", { className: "flex-1 p-6 lg:p-8 space-y-6 overflow-y-auto max-w-7xl w-full mx-auto", children: [
            /* @__PURE__ */ jsx(StatsCards, { stats }),
            /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("div", { className: "bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col", children: [
              hasActiveFilters && bookings.length === 0 && !dashboardLoading && /* @__PURE__ */ jsxs("div", { className: "mx-4 mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-2", children: [
                /* @__PURE__ */ jsxs("p", { className: "text-xs text-amber-900 font-semibold", children: [
                  "Tickets are hidden by filters",
                  searchTerm.trim() ? ` (search: "${searchTerm.trim()}")` : searchInput.trim() ? ` (typing: "${searchInput.trim()}")` : "",
                  selectedStatus !== "All" ? ` · status: ${selectedStatus}` : ""
                ] }),
                /* @__PURE__ */ jsx("button", { type: "button", onClick: clearFilters, className: "px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer", children: "Show all tickets" })
              ] }),
              /* @__PURE__ */ jsxs("div", { className: "p-4 bg-slate-50/50 border-b border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4", children: [
                /* @__PURE__ */ jsxs("div", { className: "relative flex-1 w-full sm:w-auto", children: [
                  /* @__PURE__ */ jsx(
                    "input",
                    {
                      type: "text",
                      placeholder: "Search Passport, Name, Track ID...",
                      value: searchInput,
                      onChange: (e) => setSearchInput(e.target.value),
                      className: "w-full text-xs font-semibold bg-white border border-slate-250/70 rounded-lg pl-9 pr-3 py-2 focus:ring-2 focus:ring-indigo-500/25 outline-none focus:border-indigo-500"
                    }
                  ),
                  /* @__PURE__ */ jsx(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-2.5" })
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end", children: [
                  /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-bold text-slate-500", children: [bookingsTotal, " ticket", bookingsTotal === 1 ? "" : "s", " in database"] }),
                  /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5 text-[10px] font-bold text-slate-400 tracking-wider", children: [
                    /* @__PURE__ */ jsx("span", { children: "STATUS:" }),
                    /* @__PURE__ */ jsxs(
                      "select",
                      {
                        value: selectedStatus,
                        onChange: (e) => {
                          setSelectedStatus(e.target.value);
                          setCurrentPage(1);
                        },
                        className: "bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10",
                        children: [
                          /* @__PURE__ */ jsx("option", { value: "All", children: "All statuses" }),
                          /* @__PURE__ */ jsx("option", { value: "Booked", children: "Booked" }),
                          /* @__PURE__ */ jsx("option", { value: "Confirmed", children: "Confirmed" }),
                          /* @__PURE__ */ jsx("option", { value: "Pending", children: "Pending" }),
                          /* @__PURE__ */ jsx("option", { value: "Cancelled", children: "Cancelled" }),
                          /* @__PURE__ */ jsx("option", { value: "Completed", children: "Completed" })
                        ]
                      }
                    )
                  ] }),
                  hasActiveFilters && /* @__PURE__ */ jsxs(
                    "button",
                    {
                      type: "button",
                      onClick: clearFilters,
                      className: "px-3 py-1.5 bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-lg flex items-center gap-1 transition cursor-pointer",
                      children: [
                        /* @__PURE__ */ jsx(X, { className: "w-3.5 h-3.5" }),
                        "Clear filters"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxs(
                    "a",
                    {
                      href: `/api/bookings/export/csv?Authorization=Bearer ${token}`,
                      download: true,
                      onClick: (e) => {
                        e.preventDefault();
                        window.open(`/api/bookings/export/csv?token=${token}`, "_blank");
                        setFeedbackMsg({ text: "Compiling flight spreadsheets. CSV export triggered.", type: "success" });
                      },
                      className: "px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-350 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1 shadow-xs transition cursor-pointer",
                      children: [
                        /* @__PURE__ */ jsx(Download, { className: "w-4 h-4" }),
                        /* @__PURE__ */ jsx("span", { children: "Export CSV" })
                      ]
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
                /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { className: "bg-slate-100 text-slate-500 uppercase font-extrabold border-b border-slate-200 tracking-wider", children: [
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Booking Ref / Track Id" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Passenger / Passport" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Sector Route" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4", children: "Departing Date" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-center", children: "Status state" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-right", children: "Fare" }),
                  /* @__PURE__ */ jsx("th", { className: "py-3 px-4 text-center", children: "Dispatch Actions" })
                ] }) }),
                /* @__PURE__ */ jsx("tbody", { className: "divide-y divide-slate-100", children: bookings.length === 0 ? /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", { colSpan: 7, className: "text-center py-12 text-slate-400 font-semibold text-sm", children: [
                  /* @__PURE__ */ jsx("p", { children: hasActiveFilters ? "No tickets match your search or filters." : 'No tickets yet. Click "New Ticket" to add one.' }),
                  hasActiveFilters && /* @__PURE__ */ jsx(
                    "button",
                    {
                      type: "button",
                      onClick: clearFilters,
                      className: "mt-3 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition cursor-pointer",
                      children: "Clear search & filters"
                    }
                  )
                ] }) }) : bookings.map((b) => {
                  const isExpanded = expandedBookingId === b._id || expandedBookingId === b.id;
                  return /* @__PURE__ */ jsxs(React.Fragment, { children: [
                    /* @__PURE__ */ jsxs("tr", { className: `hover:bg-indigo-50/20 transition ${isExpanded ? "bg-indigo-50/10" : ""}`, children: [
                      /* @__PURE__ */ jsxs("td", { className: "py-4 px-4", children: [
                        /* @__PURE__ */ jsx("div", { className: "font-bold text-slate-800", children: b.bookingReference }),
                        /* @__PURE__ */ jsxs("div", { className: "font-mono text-[10px] text-amber-600 mt-0.5 font-bold flex items-center gap-1", children: [
                          /* @__PURE__ */ jsx(Terminal, { className: "w-3 h-3" }),
                          b.trackingId
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxs("td", { className: "py-4 px-4", children: [
                        /* @__PURE__ */ jsxs("div", { className: "font-bold text-indigo-950 truncate max-w-[150px]", children: [
                          (b.surname || "—").toUpperCase(),
                          ", ",
                          b.givenName || "—"
                        ] }),
                        /* @__PURE__ */ jsxs("div", { className: "font-mono text-[10px] text-slate-400 mt-0.5", children: [
                          "P: ",
                          b.passportNumber
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxs("td", { className: "py-4 px-4 font-bold text-slate-700", children: [
                        /* @__PURE__ */ jsx("span", { children: b.fromCode }),
                        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-slate-400 mx-1", children: "\u2794" }),
                        /* @__PURE__ */ jsx("span", { children: b.toCode }),
                        /* @__PURE__ */ jsx("span", { className: "text-[9px] text-indigo-600 block bg-indigo-50 px-1 border border-indigo-150 inline-block font-bold rounded-sm mt-1", children: b.stops === 0 ? "Direct Route" : `${b.stops} stops` })
                      ] }),
                      /* @__PURE__ */ jsxs("td", { className: "py-4 px-4 font-semibold text-slate-600", children: [
                        /* @__PURE__ */ jsx("div", { children: b.departureDate }),
                        /* @__PURE__ */ jsxs("div", { className: "font-mono text-[10px] text-slate-400 mt-0.5", children: [
                          b.departureTime,
                          " (",
                          b.departureDay,
                          ")"
                        ] })
                      ] }),
                      /* @__PURE__ */ jsx("td", { className: "py-4 px-4 text-center", children: /* @__PURE__ */ jsxs(
                        "select",
                        {
                          value: b.bookingStatus,
                          onChange: (e) => handleStatusChange(b._id || b.id || "", e.target.value),
                          className: `px-2 py-1 text-[11px] font-bold border rounded-full ${getStatusStyle(b.bookingStatus)} text-center font-bold font-sans cursor-pointer`,
                          children: [
                            /* @__PURE__ */ jsx("option", { value: "Booked", children: "Booked" }),
                            /* @__PURE__ */ jsx("option", { value: "Confirmed", children: "Confirmed" }),
                            /* @__PURE__ */ jsx("option", { value: "Pending", children: "Pending" }),
                            /* @__PURE__ */ jsx("option", { value: "Cancelled", children: "Cancelled" }),
                            /* @__PURE__ */ jsx("option", { value: "Completed", children: "Completed" })
                          ]
                        }
                      ) }),
                      /* @__PURE__ */ jsxs("td", { className: "py-4 px-4 text-right font-bold text-slate-800", children: [
                        "$",
                        b.amount?.toLocaleString("en-US", { minimumFractionDigits: 2 })
                      ] }),
                      /* @__PURE__ */ jsx("td", { className: "py-4 px-4 text-center", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-center gap-2", children: [
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            onClick: () => setExpandedBookingId(isExpanded ? null : b._id || b.id || null),
                            title: "Inspect Segment Details",
                            className: "p-1.5 hover:bg-slate-200 text-slate-500 hover:text-indigo-600 transition rounded cursor-pointer",
                            children: isExpanded ? /* @__PURE__ */ jsx(ChevronUp, { className: "w-4 h-4" }) : /* @__PURE__ */ jsx(Eye, { className: "w-4 h-4" })
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            onClick: () => {
                              setBookingFormMode("edit");
                              setEditingBooking(b);
                              setIsCreateModalOpen(true);
                            },
                            title: "Edit Ticket Field Parameters",
                            className: "p-1.5 hover:bg-slate-200 text-slate-500 hover:text-amber-600 transition rounded cursor-pointer",
                            children: /* @__PURE__ */ jsx(Edit, { className: "w-4 h-4" })
                          }
                        ),
                        /* @__PURE__ */ jsx(
                          "button",
                          {
                            onClick: () => openDeleteConfirm(b._id || b.id || "", b.bookingReference),
                            title: "Soft Delete Ticket",
                            className: "p-1.5 hover:bg-slate-200 text-slate-550 hover:text-rose-600 transition rounded cursor-pointer",
                            children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" })
                          }
                        )
                      ] }) })
                    ] }),
                    isExpanded && /* @__PURE__ */ jsx("tr", { className: "bg-slate-50 border-y border-slate-200 animate-fadeIn text-xs", children: /* @__PURE__ */ jsx("td", { colSpan: 7, className: "p-5", children: /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [
                      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
                        /* @__PURE__ */ jsxs("h4", { className: "font-bold text-indigo-900 border-b border-indigo-100 pb-1.5 flex items-center gap-1.5", children: [
                          /* @__PURE__ */ jsx(Plane, { className: "w-4.5 h-4.5 rotate-45 text-indigo-600" }),
                          "Flight Timeline Segments (",
                          b.flightSegments?.length || 0,
                          ")"
                        ] }),
                        /* @__PURE__ */ jsx("div", { className: "space-y-3", children: b.flightSegments?.map((seg, idx) => /* @__PURE__ */ jsxs("div", { className: "bg-white p-3 rounded border border-slate-200 flex flex-col space-y-2 relative", children: [
                          /* @__PURE__ */ jsx("span", { className: "absolute right-2 top-2 px-1.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[9px] font-bold rounded", children: seg.cabinClass }),
                          /* @__PURE__ */ jsxs("div", { className: "font-bold text-slate-800", children: [
                            "Segment #",
                            idx + 1,
                            ": ",
                            seg.airline,
                            " (",
                            seg.flightNumber,
                            ")"
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-4 text-[11px] pt-1", children: [
                            /* @__PURE__ */ jsxs("div", { children: [
                              /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-bold text-slate-400 block", children: [
                                "DEPARTURE (",
                                seg.routeFrom,
                                ")"
                              ] }),
                              /* @__PURE__ */ jsxs("span", { className: "font-semibold text-slate-700", children: [
                                seg.flightDate,
                                " @ ",
                                seg.departureTime
                              ] })
                            ] }),
                            /* @__PURE__ */ jsxs("div", { children: [
                              /* @__PURE__ */ jsxs("span", { className: "text-[10px] font-bold text-slate-400 block", children: [
                                "ARRIVAL (",
                                seg.routeTo,
                                ")"
                              ] }),
                              /* @__PURE__ */ jsxs("span", { className: "font-semibold text-slate-700", children: [
                                seg.arrivalDate,
                                " @ ",
                                seg.arrivalTime
                              ] })
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxs("div", { className: "text-[10px] text-slate-400 mt-1 flex justify-between border-t border-slate-100 pt-2 font-mono", children: [
                            /* @__PURE__ */ jsxs("span", { children: [
                              "Aircraft: ",
                              /* @__PURE__ */ jsx("strong", { className: "text-slate-600 font-sans", children: seg.aircraft })
                            ] }),
                            /* @__PURE__ */ jsxs("span", { children: [
                              "Duration: ",
                              /* @__PURE__ */ jsx("strong", { className: "text-slate-600 font-sans", children: seg.flightDuration })
                            ] })
                          ] })
                        ] }, idx)) })
                      ] }),
                      /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
                        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
                          /* @__PURE__ */ jsx("h4", { className: "font-bold text-indigo-900 border-b border-indigo-100 pb-1.5", children: "Traveler Contact Directory" }),
                          /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3 text-[11px]", children: [
                            /* @__PURE__ */ jsxs("div", { children: [
                              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-slate-400 block", children: "EMAIL ADDRESS" }),
                              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: b.emailAddress })
                            ] }),
                            /* @__PURE__ */ jsxs("div", { children: [
                              /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-slate-400 block", children: "PHONE CONTACT" }),
                              /* @__PURE__ */ jsx("span", { className: "font-semibold text-slate-700", children: b.contactNumber })
                            ] })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxs("div", { className: "space-y-1.5", children: [
                          /* @__PURE__ */ jsx("h4", { className: "font-bold text-indigo-900 text-xs", children: "Baggage Allocation Manifest" }),
                          /* @__PURE__ */ jsxs("div", { className: "bg-white p-2.5 rounded border border-slate-200", children: [
                            /* @__PURE__ */ jsxs("div", { className: "font-bold text-slate-750 text-xs mb-1", children: [
                              "Allowed Checked Bags: ",
                              /* @__PURE__ */ jsx("span", { className: "text-indigo-600 font-extrabold", children: b.allowedBags }),
                              " Item(s)"
                            ] }),
                            /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5 pt-0.5", children: b.bagDetails?.map((bag, bIdx) => /* @__PURE__ */ jsxs("span", { className: "px-2 py-0.5 bg-slate-100 border border-slate-300 text-slate-600 font-semibold rounded text-[9px] block", children: [
                              "Bag ",
                              bIdx + 1,
                              ": ",
                              bag.weight || 0,
                              " kg"
                            ] }, bIdx)) })
                          ] })
                        ] }),
                        b.layoverAirport && /* @__PURE__ */ jsxs("div", { className: "bg-amber-50 border border-amber-200 text-amber-900 p-2.5 rounded", children: [
                          /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold block uppercase tracking-wider text-amber-700", children: "TRANSIT LAYOVER INFORMATION" }),
                          /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-semibold mt-0.5", children: [
                            "Connection at ",
                            /* @__PURE__ */ jsx("strong", { children: b.layoverAirport }),
                            ". Layover Duration: ",
                            /* @__PURE__ */ jsx("strong", { children: b.layoverTime })
                          ] })
                        ] })
                      ] })
                    ] }) }) })
                  ] }, b._id || b.id);
                }) })
              ] }) }),
              /* @__PURE__ */ jsxs("div", { className: "p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs", children: [
                /* @__PURE__ */ jsxs("div", { className: "text-slate-500 font-semibold", children: [
                  "Page ",
                  /* @__PURE__ */ jsx("span", { className: "font-extrabold text-slate-800", children: currentPage }),
                  " of ",
                  /* @__PURE__ */ jsx("span", { className: "font-extrabold text-slate-800", children: totalPages }),
                  " info blocks"
                ] }),
                /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      disabled: currentPage <= 1 || dashboardLoading,
                      onClick: () => setCurrentPage((prev) => Math.max(prev - 1, 1)),
                      className: "px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-707 font-bold rounded transition disabled:opacity-50 disabled:hover:bg-white cursor-pointer",
                      children: "Prev"
                    }
                  ),
                  /* @__PURE__ */ jsx(
                    "button",
                    {
                      disabled: currentPage >= totalPages || dashboardLoading,
                      onClick: () => setCurrentPage((prev) => Math.min(prev + 1, totalPages)),
                      className: "px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-707 font-bold rounded transition disabled:opacity-50 disabled:hover:bg-white cursor-pointer",
                      children: "Next"
                    }
                  )
                ] })
              ] })
            ] }) })
          ] }),
          /* @__PURE__ */ jsx(
            CreateBookingModal,
            {
              isOpen: isCreateModalOpen,
              onClose: () => {
                setIsCreateModalOpen(false);
                setEditingBooking(null);
                setBookingFormMode("create");
              },
              onSave: handleSaveBooking,
              formMode: bookingFormMode,
              editingBooking,
              fieldSuggestions: bookingFormMode === "create" ? fieldSuggestions : {},
            }
          )
        ] })
      ] })
    )
  ] });
}
export {
  App as default
};
