/**
 * SEEDS THE DATABASE WITH SYNTHETIC / DEMO DATA ONLY.
 * All records created here are flagged isDemoData: true and are meant
 * strictly for college presentation / viva purposes. This is NOT
 * real-world crime data. See docs/README.md > Demo Mode.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import CrimeReport from "../models/CrimeReport.js";
import { CrimeCategory } from "../models/index.js";
import { generateTrackingToken } from "./trackingToken.js";
import { toGridCellId } from "./geoGrid.js";

const CATEGORIES = ["Theft", "Robbery", "Assault", "Burglary", "Fraud", "Cyber Crime", "Vandalism", "Harassment", "Missing Person", "Other"];
const STATUSES = ["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION", "RESOLVED", "CLOSED"];
const SEVERITIES = ["low", "medium", "high", "critical"];

// Rough bounding box standing in for a demo city — replace with a real
// city's bounds if using a real public dataset.
const BASE_LAT = 28.6139;
const BASE_LNG = 77.2090;

function randomChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomInRange(min, max) { return min + Math.random() * (max - min); }

async function seed() {
  await connectDB();

  console.log("[seed] Clearing existing demo data...");
  await CrimeReport.deleteMany({ isDemoData: true });
  await User.deleteMany({ email: { $in: [process.env.DEMO_ADMIN_EMAIL, process.env.DEMO_OFFICER_EMAIL] } });

  console.log("[seed] Creating demo accounts...");
  const adminHash = await bcrypt.hash(process.env.DEMO_ADMIN_PASSWORD || "ChangeMe_Admin123!", 12);
  const officerHash = await bcrypt.hash(process.env.DEMO_OFFICER_PASSWORD || "ChangeMe_Officer123!", 12);

  const admin = await User.create({
    name: "Demo Admin", email: process.env.DEMO_ADMIN_EMAIL || "admin@crimeintel.local",
    passwordHash: adminHash, role: "admin",
  });
  const officer = await User.create({
    name: "Demo Officer", email: process.env.DEMO_OFFICER_EMAIL || "officer@crimeintel.local",
    passwordHash: officerHash, role: "officer", badgeId: "DEMO-101",
  });

  console.log("[seed] Seeding crime categories...");
  await CrimeCategory.deleteMany({});
  await CrimeCategory.insertMany(CATEGORIES.map((name) => ({ name, active: true })));

  console.log("[seed] Generating synthetic crime reports...");
  const reports = [];
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  for (let i = 0; i < 500; i++) {
    const lat = BASE_LAT + randomInRange(-0.08, 0.08);
    const lng = BASE_LNG + randomInRange(-0.08, 0.08);
    const daysAgo = Math.floor(randomInRange(0, 365));
    const incidentDate = new Date(now - daysAgo * ONE_DAY);
    incidentDate.setHours(Math.floor(randomInRange(0, 24)), Math.floor(randomInRange(0, 60)));

    const { tokenHash } = generateTrackingToken();
    const status = randomChoice(STATUSES);

    reports.push({
      trackingTokenHash: tokenHash,
      category: randomChoice(CATEGORIES),
      description: "Synthetic demo incident report generated for presentation purposes.",
      lat, lng,
      gridCellId: toGridCellId(lat, lng),
      incidentDate,
      severity: randomChoice(SEVERITIES),
      status,
      priority: randomChoice(["low", "medium", "high"]),
      assignedOfficerId: status !== "SUBMITTED" ? officer._id : null,
      isDemoData: true,
    });
  }

  await CrimeReport.insertMany(reports);

  console.log("[seed] Done.");
  console.log(`[seed] Demo admin login: ${admin.email}`);
  console.log(`[seed] Demo officer login: ${officer.email}`);
  console.log("[seed] Passwords are set via DEMO_ADMIN_PASSWORD / DEMO_OFFICER_PASSWORD env vars.");
  console.log("[seed] All 500 seeded reports are flagged isDemoData: true (SYNTHETIC, not real crime data).");
  process.exit(0);
}

seed().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
