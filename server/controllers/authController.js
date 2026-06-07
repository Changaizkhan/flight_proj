import jwt from "jsonwebtoken";
import bcryptjs from "bcryptjs";
import mongoose from "mongoose";
import { fallbackAuth } from "../services/dbFallback.js";
import { User } from "../models/user.js";
import { ActivityLog } from "../models/activityLog.js";
import { AppError } from "../middleware/error.js";

const JWT_SECRET = process.env.JWT_SECRET || "super-secret-admin-token-signing-key";

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findUserByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;

  if (isMongoReady()) {
    return User.findOne({
      email: { $regex: new RegExp(`^${escapeRegex(normalized)}$`, "i") },
    });
  }
  return fallbackAuth.getUserByEmail(normalized);
}

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return next(new AppError("Please provide email and password.", 400));
    }
    let user = await findUserByEmail(email);
    if (!user) {
      return next(new AppError("Invalid credentials. No account found for this email.", 401));
    }
    const isMatched = bcryptjs.compareSync(password, user.passwordHash);
    if (!isMatched) {
      return next(new AppError("Invalid credentials. Password block does not match database record.", 401));
    }
    const payload = {
      id: user._id?.toString?.() || user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });
    if (isMongoReady()) {
      await ActivityLog.create({
        action: "LOGIN",
        details: `Successful administrator log in session initiated by @${user.username}`,
        performedBy: user.username,
      });
    }
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 8 * 60 * 60 * 1e3
      // 8 hours
    };
    res.cookie("admin_token", token, cookieOptions);
    res.status(200).json({
      success: true,
      message: "Access Granted. Welcome back to Flight Booking Control Tower.",
      token,
      admin: {
        id: user._id || user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
};
const getSession = async (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      name: req.user.name,
      role: req.user.role,
    },
  });
};

const logout = async (req, res, next) => {
  try {
    const activeUser = req.user?.username || "admin";
    if (isMongoReady()) {
      await ActivityLog.create({
        action: "LOGOUT",
        details: `Administrator session terminated by logout command for @${activeUser}`,
        performedBy: activeUser,
      });
    }
    res.clearCookie("admin_token");
    res.status(200).json({
      success: true,
      message: "Logged out successfully. Secure portal disconnected."
    });
  } catch (err) {
    next(err);
  }
};
export {
  getSession,
  login,
  logout,
};
