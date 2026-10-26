import mongoose from "mongoose";

export const CrimeCategory = mongoose.model(
  "CrimeCategory",
  new mongoose.Schema(
    {
      name: { type: String, required: true, unique: true, trim: true },
      description: { type: String, trim: true },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

export const CaseUpdate = mongoose.model(
  "CaseUpdate",
  new mongoose.Schema(
    {
      reportId: { type: mongoose.Schema.Types.ObjectId, ref: "CrimeReport", required: true, index: true },
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      note: { type: String, maxlength: 2000 },
      statusFrom: { type: String },
      statusTo: { type: String },
    },
    { timestamps: true }
  )
);

export const Prediction = mongoose.model(
  "Prediction",
  new mongoose.Schema(
    {
      gridCellId: { type: String, required: true, index: true },
      timeWindowStart: { type: String, required: true }, // e.g. "20:00"
      timeWindowEnd: { type: String, required: true },
      riskScore: { type: Number, required: true, min: 0, max: 1 },
      riskLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], required: true },
      modelVersion: { type: String, required: true },
      topFeatures: [
        {
          feature: String,
          contribution: Number,
        },
      ],
    },
    { timestamps: true }
  )
);

export const Hotspot = mongoose.model(
  "Hotspot",
  new mongoose.Schema(
    {
      gridCellId: { type: String, required: true, index: true },
      centerLat: Number,
      centerLng: Number,
      incidentCount: { type: Number, default: 0 },
      windowStart: Date,
      windowEnd: Date,
    },
    { timestamps: true }
  )
);

export const AuditLog = mongoose.model(
  "AuditLog",
  new mongoose.Schema(
    {
      actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      action: { type: String, required: true },
      targetType: { type: String },
      targetId: { type: mongoose.Schema.Types.ObjectId },
      metadata: { type: mongoose.Schema.Types.Mixed },
    },
    { timestamps: true }
  )
);
