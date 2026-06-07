import mongoose from "mongoose";
import { setMongoOnline } from "../services/dbFallback.js";
import { resolveMongoUri, maskMongoUri } from "./mongoUri.js";
import { User } from "../models/user.js";
import bcryptjs from "bcryptjs";

const MONGO_OPTIONS = {
  serverSelectionTimeoutMS: 15_000,
  autoSelectFamily: false,
};

async function connectDB() {
  const mongoUri = resolveMongoUri();

  if (!mongoUri) {
    console.error("\n❌ MongoDB is required. Add your connection string to .env:\n");
    console.error('   MONGODB_URI="mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/airline-dashboard?retryWrites=true&w=majority"\n');
    console.error("   See MONGODB_SETUP.md for Atlas steps.\n");
    process.exit(1);
  }

  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(mongoUri, MONGO_OPTIONS);
    setMongoOnline(true);
    console.log(`🚀 MongoDB connected → ${maskMongoUri(mongoUri)}`);
    await seedAdminUser();
  } catch (err) {
    console.error(`\n❌ MongoDB connection failed: ${err.message}`);
    console.error(`   URI (masked): ${maskMongoUri(mongoUri)}`);
    console.error("   Check MONGODB_URI, Atlas Network Access (IP), and database user password.\n");
    setMongoOnline(false);
    process.exit(1);
  }
}

const SEED_ADMIN = {
  username: "flyways",
  email: "flywayys197@gmail.com",
  password: "Flamingo78123",
  name: "Flyawways Admin",
  role: "superadmin",
};

/** Ensure default dashboard login exists (not your Atlas DB username) */
async function seedAdminUser() {
  try {
    const salt = await bcryptjs.genSalt(10);
    const passwordHash = bcryptjs.hashSync(SEED_ADMIN.password, salt);
    const existing = await User.findOne({
      email: { $regex: new RegExp(`^${SEED_ADMIN.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    });

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.username = SEED_ADMIN.username;
      existing.name = SEED_ADMIN.name;
      existing.role = SEED_ADMIN.role;
      await existing.save();
      console.log(`✅ Admin user synced in MongoDB (email: ${SEED_ADMIN.email})`);
      return;
    }

    await User.create({
      username: SEED_ADMIN.username,
      email: SEED_ADMIN.email,
      passwordHash,
      name: SEED_ADMIN.name,
      role: SEED_ADMIN.role,
    });
    console.log(`✅ Default admin user created in MongoDB (email: ${SEED_ADMIN.email})`);
  } catch (error) {
    console.error("Warning: could not seed admin user:", error.message);
  }
}

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

export { connectDB, isDbReady };
