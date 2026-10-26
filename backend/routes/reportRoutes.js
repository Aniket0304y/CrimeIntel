import { Router } from "express";
import { submitReport, trackReport, uploadEvidence } from "../controllers/reportController.js";
import { validateBody, reportSchema, trackTokenSchema } from "../utils/validators.js";
import { reportSubmitLimiter, trackLookupLimiter } from "../middleware/rateLimiters.js";
import { evidenceUpload, handleUploadErrors } from "../middleware/evidenceUpload.js";

const router = Router();

// Anonymous evidence upload — returns storage refs to attach to a report.
// Rate-limited the same as report submission to prevent abuse.
router.post(
  "/evidence",
  reportSubmitLimiter,
  evidenceUpload.array("files", 5),
  handleUploadErrors,
  uploadEvidence
);

router.post("/", reportSubmitLimiter, validateBody(reportSchema), submitReport);
router.get("/track/:token", trackLookupLimiter, (req, res, next) => {
  req.body = { token: req.params.token };
  next();
}, validateBody(trackTokenSchema), trackReport);

export default router;
