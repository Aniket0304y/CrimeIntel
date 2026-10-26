import CrimeReport from "../models/CrimeReport.js";
import { CaseUpdate, AuditLog } from "../models/index.js";

export async function getMyCases(req, res) {
  const { status, priority, page = 1, limit = 20 } = req.query;
  const filter = { assignedOfficerId: req.user.id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const cases = await CrimeReport.find(filter)
    .sort({ incidentDate: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  const total = await CrimeReport.countDocuments(filter);
  res.json({ cases, total, page: Number(page), limit: Number(limit) });
}

export async function getCaseDetail(req, res) {
  const report = await CrimeReport.findById(req.params.id);
  if (!report) return res.status(404).json({ error: "Case not found" });
  if (report.assignedOfficerId?.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "Not assigned to this case" });
  }
  const updates = await CaseUpdate.find({ reportId: report._id }).sort({ createdAt: -1 });
  res.json({ report, updates });
}

export async function updateCase(req, res) {
  const report = await CrimeReport.findById(req.params.id);
  if (!report) return res.status(404).json({ error: "Case not found" });
  if (report.assignedOfficerId?.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "Not assigned to this case" });
  }

  const { status, priority, note } = req.validated;
  const statusFrom = report.status;

  if (status) report.status = status;
  if (priority) report.priority = priority;
  await report.save();

  if (status || note) {
    await CaseUpdate.create({
      reportId: report._id,
      updatedBy: req.user.id,
      note,
      statusFrom,
      statusTo: status || statusFrom,
    });
  }

  await AuditLog.create({
    actorId: req.user.id,
    action: "CASE_UPDATED",
    targetType: "CrimeReport",
    targetId: report._id,
    metadata: { statusFrom, statusTo: report.status },
  });

  res.json({ message: "Case updated", report });
}
