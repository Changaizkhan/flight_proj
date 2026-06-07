#!/usr/bin/env node
/**
 * Test MongoDB connection using MONGODB_URI from .env
 * Run: npm run db:test
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import { resolveMongoUri, maskMongoUri } from "../server/config/mongoUri.js";

dotenv.config();

const uri = resolveMongoUri();
if (!uri) {
  console.error("❌ MONGODB_URI is not set in .env");
  process.exit(1);
}

console.log("Testing:", maskMongoUri(uri));

try {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15_000,
    autoSelectFamily: false,
  });
  const db = mongoose.connection.db.databaseName;
  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log("✅ Connected successfully");
  console.log("   Database:", db);
  console.log("   Collections:", collections.map((c) => c.name).join(", ") || "(none yet)");
  await mongoose.disconnect();
  process.exit(0);
} catch (err) {
  console.error("❌ Connection failed:", err.message);
  process.exit(1);
}
