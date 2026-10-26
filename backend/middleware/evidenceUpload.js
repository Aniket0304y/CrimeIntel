import multer from "multer";
import path from "path";
import crypto from "crypto";

// Allow-list of evidence file types. Rejecting everything else at the
// multer layer (not just by extension) reduces the risk of disguised
// executables or scripts being uploaded as "evidence".
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8MB per file
const MAX_FILES = 5;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, process.env.EVIDENCE_UPLOAD_DIR || "uploads/evidence"),
  filename: (req, file, cb) => {
    // Never trust the client-supplied filename — generate our own to
    // avoid path traversal and to prevent the original filename (which
    // could contain identifying information) from being persisted.
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${crypto.randomBytes(16).toString("hex")}${ext}`;
    cb(null, safeName);
  },
});

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new Error("Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF."));
  }
  cb(null, true);
}

export const evidenceUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: MAX_FILES },
});

/** Wraps multer's error handling so upload failures return clean JSON. */
export function handleUploadErrors(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ error: err.message || "File upload failed." });
  }
  next();
}
