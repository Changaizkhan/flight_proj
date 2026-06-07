import { jsx, jsxs } from "react/jsx-runtime";
import { Plane, Calendar, ShieldAlert, Award, DollarSign } from "lucide-react";
function StatsCards({ stats }) {
  const cards = [
    {
      title: "Active Bookings",
      value: stats.totalBookings,
      subtitle: "Recorded tickets on cluster",
      badge: "+12%",
      badgeColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
      icon: Plane,
      iconColor: "text-indigo-600 bg-indigo-50 border-indigo-100"
    },
    {
      title: "Boarding Today",
      value: stats.todayBookings,
      subtitle: "Manifest created today",
      badge: "Today",
      badgeColor: "text-teal-600 bg-teal-50 border-teal-150",
      icon: Calendar,
      iconColor: "text-teal-600 bg-teal-50 border-teal-100"
    },
    {
      title: "Confirmed Flights",
      value: stats.confirmedBookings,
      subtitle: "IATA verification passed",
      badge: "Verified",
      badgeColor: "text-emerald-600 bg-emerald-50 border-emerald-100",
      icon: Award,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100"
    },
    {
      title: "Pending Approvals",
      value: stats.pendingBookings,
      subtitle: "Awaiting tower dispatch",
      badge: "Urgent",
      badgeColor: "text-amber-600 bg-amber-50 border-amber-100",
      icon: ShieldAlert,
      iconColor: "text-amber-600 bg-amber-50 border-amber-100"
    },
    {
      title: "Accumulated Fare Revenue",
      value: `$${(stats.totalRevenue || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`,
      subtitle: "Sum of active ticket payments",
      badge: "Stable",
      badgeColor: "text-slate-500 bg-slate-50 border-slate-100",
      icon: DollarSign,
      iconColor: "text-emerald-600 bg-emerald-50 border-emerald-100"
    }
  ];
  return /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5", children: cards.map((c, idx) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: "bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md hover:border-slate-300/90 transition-all duration-300 flex flex-col justify-between space-y-3 cursor-default group",
        children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-bold text-slate-400 uppercase tracking-widest block", children: c.title }),
            /* @__PURE__ */ jsx("div", { className: `p-2 rounded-xl border shrink-0 transition-all duration-300 group-hover:scale-105 ${c.iconColor}`, children: /* @__PURE__ */ jsx(c.icon, { className: "w-4.5 h-4.5" }) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-1", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-baseline gap-2", children: [
              /* @__PURE__ */ jsx("span", { className: "text-2xl font-bold text-slate-900 tracking-tight block", children: c.value }),
              /* @__PURE__ */ jsx("span", { className: `text-[9px] font-bold px-1.5 py-0.5 rounded border ${c.badgeColor}`, children: c.badge })
            ] }),
            /* @__PURE__ */ jsx("span", { className: "text-[10px] font-medium text-slate-500 block leading-normal", children: c.subtitle })
          ] })
        ]
      },
      idx
    )) });
}
export {
  StatsCards as default
};
