import fs from "fs";
import path from "path";
import { User } from "../models/user.js";

const DATA_DIR = path.join(process.cwd(), "server", "data");
const MIGRATION_MARKER = path.join(DATA_DIR, ".mongo-migrated");

function readJsonFile(filename) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function migrateFallbackToMongo() {
  if (fs.existsSync(MIGRATION_MARKER)) {
    return;
  }
  const users = readJsonFile("users.json");
  let usersSynced = 0;

  for (const row of users) {
    const { _id, ...doc } = row;
    const username = doc.username;
    if (!username) continue;
    await User.findOneAndUpdate({ username }, { $set: doc }, { upsert: true, new: true });
    usersSynced++;
  }

  if (usersSynced) {
    console.log(`📦 Migrated fallback JSON → MongoDB: ${usersSynced} user(s)`);
  }
  fs.writeFileSync(MIGRATION_MARKER, new Date().toISOString());
}

export { migrateFallbackToMongo };
