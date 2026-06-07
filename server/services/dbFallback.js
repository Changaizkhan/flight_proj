import fs from "fs";
import path from "path";
import mongoose from "mongoose";

const DATA_DIR = path.join(process.cwd(), "server", "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

let isMongoOnline = false;

function setMongoOnline(status) {
  isMongoOnline = status;
}

function isMongoConnected() {
  return isMongoOnline && mongoose.connection.readyState === 1;
}

function readFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading database file ${filePath}:`, err);
    return [];
  }
}

const fallbackAuth = {
  getUserByUsername: (username) => {
    const users = readFile(USERS_FILE);
    return users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  },
  getUserByEmail: (email) => {
    const users = readFile(USERS_FILE);
    return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
};

export { fallbackAuth, isMongoConnected, setMongoOnline };
