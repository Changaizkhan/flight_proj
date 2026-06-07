import mongoose from "mongoose";

/** True when Mongoose is connected (do not rely on in-memory flags). */
export function isMongoReady() {
  return mongoose.connection.readyState === 1;
}
