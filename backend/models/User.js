import mongoose from "mongoose";

// Only admins and officers have accounts. Citizens/anonymous reporters
// never appear in this collection — that is intentional (see PRIVACY.md).
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "officer"], required: true },
    badgeId: { type: String, trim: true }, // officers only
    department: { type: String, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });

export default mongoose.model("User", userSchema);
