import jwt from "jsonwebtoken";
import { fallbackAuth } from "../services/dbFallback.js";
import { isMongoReady } from "../utils/mongoReady.js";
import { User } from "../models/user.js";
import { AppError } from "./error.js";
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-admin-token-signing-key";
const requireAdmin = async (req, res, next) => {
  try {
    let token = "";
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.admin_token) {
      token = req.cookies.admin_token;
    }
    if (!token) {
      return next(new AppError("Unauthorized: Access denied. Administrative token is missing.", 401));
    }
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (e) {
      return next(new AppError("Unauthorized: Token verification failed or expired.", 401));
    }
    let matchedUser = null;
    if (isMongoReady()) {
      const userId = decoded.id || decoded._id;
      if (userId) {
        matchedUser = await User.findById(String(userId));
      }
      if (!matchedUser && decoded.email) {
        matchedUser = await User.findOne({
          email: { $regex: new RegExp(`^${String(decoded.email).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
        });
      }
      if (!matchedUser && decoded.username) {
        matchedUser = await User.findOne({ username: decoded.username });
      }
    } else {
      matchedUser = fallbackAuth.getUserByUsername(decoded.username);
    }
    if (!matchedUser) {
      return next(new AppError("Unauthorized: Registered admin profile was not found on this server.", 401));
    }
    req.user = {
      _id: matchedUser._id?.toString() || matchedUser.id,
      username: matchedUser.username,
      email: matchedUser.email,
      name: matchedUser.name,
      role: matchedUser.role
    };
    next();
  } catch (err) {
    next(err);
  }
};
export {
  requireAdmin
};
