import mongoose, { Schema } from "mongoose";
const UserSchema = new Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, required: true, enum: ["admin", "superadmin"], default: "admin" }
}, {
  timestamps: true
});
const User = mongoose.models.User || mongoose.model("User", UserSchema);
export {
  User,
  UserSchema
};
