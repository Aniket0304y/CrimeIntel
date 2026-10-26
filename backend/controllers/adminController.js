import bcrypt from "bcryptjs";
import User from "../models/User.js";
import CrimeReport from "../models/CrimeReport.js";
import { CrimeCategory, AuditLog, Hotspot } from "../models/index.js";

export async function listReports(req, res) {
  const { status, category, priority, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;

  const reports = await CrimeReport.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .populate("assignedOfficerId", "name badgeId");

  const total = await CrimeReport.countDocuments(filter);
  res.json({ reports, total, page: Number(page), limit: Number(limit) });
}

export async function assignCase(req, res) {
  const { reportId, officerId } = req.body;
  const officer = await User.findOne({ _id: officerId, role: "officer" });
  if (!officer) return res.status(404).json({ error: "Officer not found" });

  const report = await CrimeReport.findByIdAndUpdate(
    reportId,
    { assignedOfficerId: officerId, status: "ASSIGNED" },
    { new: true }
  );
  if (!report) return res.status(404).json({ error: "Report not found" });

  await AuditLog.create({
    actorId: req.user.id,
    action: "CASE_ASSIGNED",
    targetType: "CrimeReport",
    targetId: report._id,
    metadata: { officerId },
  });

  res.json({ message: "Case assigned", report });
}

export async function systemStats(req, res) {
  const [total, pending, resolved, highPriority, activeHotspots] = await Promise.all([
    CrimeReport.countDocuments({}),
    CrimeReport.countDocuments({ status: { $in: ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION"] } }),
    CrimeReport.countDocuments({ status: { $in: ["RESOLVED", "CLOSED"] } }),
    CrimeReport.countDocuments({ priority: "high" }),
    Hotspot.countDocuments({}),
  ]);
  res.json({ totalReports: total, pendingCases: pending, resolvedCases: resolved, highPriorityCases: highPriority, activeHotspots });
}

export async function createOfficer(req, res) {
  const { name, email, password, badgeId, department } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const officer = await User.create({ name, email, passwordHash, role: "officer", badgeId, department });
  res.status(201).json({ id: officer._id, name: officer.name, email: officer.email });
}

export async function listOfficers(req, res) {
  const officers = await User.find({ role: "officer", active: true }).select("name badgeId department");
  res.json({ officers });
}

export async function listCategories(req, res) {
  const categories = await CrimeCategory.find({}).sort({ name: 1 });
  res.json({ categories });
}

export async function upsertCategory(req, res) {
  const { name, description, active = true } = req.body;
  const category = await CrimeCategory.findOneAndUpdate(
    { name },
    { name, description, active },
    { upsert: true, new: true }
  );
  res.json({ category });
}
