import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { AuditLog } from "../models/index.js";

export async function login(req, res) {
  try {
    const { email, password } = req.validated;
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.active) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    });

    await AuditLog.create({ actorId: user._id, action: "LOGIN", targetType: "User", targetId: user._id });

    return res.json({
      token,
      user: { id: user._id, name: user.name, role: user.role, email: user.email },
    });
  } catch (err) {
    console.error("[login]", err.message);
    return res.status(500).json({ error: "Login failed. Please try again." });
  }
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  return res.json({ id: user._id, name: user.name, role: user.role, email: user.email });
}
