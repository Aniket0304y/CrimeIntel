import mongoose from "mongoose";

// NOTE (privacy-by-design): this schema deliberately has NO name, phone,
// email, or device-identifying fields for the reporter. The only link
// back to the citizen is `trackingTokenHash` — a one-way hash of a token
// only the citizen holds. See docs/PRIVACY.md.
const crimeReportSchema = new mongoose.Schema(
  {
    trackingTokenHash: { type: String, required: true, unique: true, index: true },

    category: { type: String, required: true, index: true },
    description: { type: String, required: true, maxlength: 3000 },

    // Location is stored as approximate coordinates snapped to a grid cell
    // (see ml-service/preprocessing) rather than exact address.
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    gridCellId: { type: String, index: true },

    incidentDate: { type: Date, required: true, index: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },

    evidenceRefs: [{ type: String }], // storage keys, not raw files

    status: {
      type: String,
      enum: ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION", "RESOLVED", "CLOSED"],
      default: "SUBMITTED",
      index: true,
    },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },

    assignedOfficerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    isDemoData: { type: Boolean, default: false }, // flags synthetic/demo seed records
  },
  { timestamps: true }
);

crimeReportSchema.index({ incidentDate: -1 });
crimeReportSchema.index({ gridCellId: 1, incidentDate: -1 });

export default mongoose.model("CrimeReport", crimeReportSchema);
