import express from "express";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
dotenv.config();
import { connectDB, isDbReady } from "./server/config/db.js";
import { errorHandler } from "./server/middleware/error.js";
import authRoutes from "./server/routes/authRoutes.js";
import bookingRoutes from "./server/routes/bookingRoutes.js";
import trackRoutes from "./server/routes/trackRoutes.js";
import dashboardRoutes from "./server/routes/dashboardRoutes.js";
async function bootstrapServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3e3;
  await connectDB();
  app.use(cors({
    origin: true,
    // Allows smooth sandboxed inside-iframe transactions
    credentials: true
  }));
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" }
  }));
  app.use(morgan("dev"));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  const isProd = process.env.NODE_ENV === "production";

  const trackLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: isProd ? 120 : 5000,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => !isProd,
    message: {
      success: false,
      message: "Too many tracking lookups. Please wait a minute and try again.",
    },
  });

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isProd ? 1000 : 10000,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => !isProd,
    message: {
      success: false,
      message: "Too many requests dispatched from this IP. Administrative rate limiting actively protecting server nodes.",
    },
  });

  app.get("/api/health", (req, res) => {
    res.status(200).json({
      success: true,
      message: "Airline Dispatch API Cluster is online.",
      database: isDbReady() ? "mongodb" : "disconnected",
      timestamp: new Date().toISOString()
    });
  });

  app.use("/api/track", trackLimiter, trackRoutes);
  app.use("/api", apiLimiter);
  app.use("/api/auth", authRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api", (req, res) => {
    res.status(404).json({
      success: false,
      message: `Unknown API route: ${req.method} ${req.originalUrl}`,
    });
  });

  const apiOnly = process.env.DEV_API_ONLY === "true";
  if (process.env.NODE_ENV !== "production" && !apiOnly) {
    console.log("\u{1F514} Dev Mode: Integrating Vite interactive middleware...");
    const viteInstance = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(viteInstance.middlewares);
  } else if (apiOnly) {
    console.log("\u{1F527} API-only mode (frontend: run npm run dev:web on port 5173)");
  } else {
    console.log("\u{1F4E6} Production Mode: Serving compiled built files from dist/ directory...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  app.use(errorHandler);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`====================================================`);
    console.log(`\u2708\uFE0F  AIRLINE BACKEND SERVER IS STANDING BY AT:`);
    console.log(`\u{1F517} http://localhost:${PORT}`);
    console.log(`\u{1F680} Host Range: 0.0.0.0 (Container ingress routing safe)`);
    console.log(`====================================================`);
  });
}
bootstrapServer().catch((error) => {
  console.error("\u81F4\u547D\u7684\u30A8\u30E9\u30FC: Failed to bootstrap Express + Vite server cluster:", error);
});
