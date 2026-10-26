import CrimeReport from "../models/CrimeReport.js";
import { generateTrackingToken, hashTrackingToken } from "../utils/trackingToken.js";
import { toGridCellId } from "../utils/geoGrid.js";
import { AuditLog } from "../models/index.js";

// Fields a citizen may legally submit — everything else is dropped even
// if present in the request body (defense in depth on top of zod schema).
function pickAllowedFields(body) {
  const { category, description, incidentDate, lat, lng, severity, evidenceRefs } = body;
  return { category, description, incidentDate, lat, lng, severity, evidenceRefs };
}

export async function submitReport(req, res) {
  try {
    const data = pickAllowedFields(req.validated);
    const { rawToken, tokenHash } = generateTrackingToken();
    const gridCellId = toGridCellId(data.lat, data.lng);

    const report = await CrimeReport.create({
      ...data,
      incidentDate: new Date(data.incidentDate),
      gridCellId,
      trackingTokenHash: tokenHash,
      status: "SUBMITTED",
    });

    await AuditLog.create({
      action: "REPORT_SUBMITTED",
      targetType: "CrimeReport",
      targetId: report._id,
      metadata: { category: report.category, gridCellId },
    });

    // rawToken is returned exactly once — the client must show/store it
    // for the citizen; we never persist or log it ourselves.
    return res.status(201).json({
      message: "Report submitted successfully.",
      trackingToken: rawToken,
      warning: "Save this token now — it cannot be recovered later and is the only way to check your report's status.",
    });
  } catch (err) {
    console.error("[submitReport]", err.message);
    return res.status(500).json({ error: "Failed to submit report. Please try again." });
  }
}

/**
 * Accepts up to 5 evidence files (already validated/renamed by multer)
 * and returns opaque storage refs the citizen can include in their
 * report submission. Files are NOT linked to any identity — the ref is
 * just the generated filename, which reveals nothing about the uploader.
 */
export async function uploadEvidence(req, res) {
  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({ error: "No files uploaded." });
  }
  const evidenceRefs = files.map((f) => f.filename);
  return res.status(201).json({ evidenceRefs });
}

export async function trackReport(req, res) {
  try {
    const { token } = req.validated;
    const tokenHash = hashTrackingToken(token);
    const report = await CrimeReport.findOne({ trackingTokenHash: tokenHash }).select(
      "category status priority incidentDate createdAt updatedAt"
    );

    if (!report) {
      return res.status(404).json({ error: "No report found for this token." });
    }

    return res.json({
      category: report.category,
      status: report.status,
      priority: report.priority,
      incidentDate: report.incidentDate,
      submittedAt: report.createdAt,
      lastUpdated: report.updatedAt,
    });
  } catch (err) {
    console.error("[trackReport]", err.message);
    return res.status(500).json({ error: "Failed to look up report." });
  }
}
