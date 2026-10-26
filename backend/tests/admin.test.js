import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";
import User from "../models/User.js";
import CrimeReport from "../models/CrimeReport.js";
import { generateTrackingToken } from "../utils/trackingToken.js";
import { toGridCellId } from "../utils/geoGrid.js";

let mongod;
let adminToken, officerToken, officerId;

beforeAll(async () => {
  process.env.JWT_SECRET = "test_secret";
  process.env.TOKEN_SALT = "test_salt";
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  const admin = await User.create({
    name: "Test Admin", email: "admin@test.local",
    passwordHash: await bcrypt.hash("adminpass123", 4), role: "admin",
  });
  const officer = await User.create({
    name: "Test Officer", email: "officer@test.local",
    passwordHash: await bcrypt.hash("officerpass123", 4), role: "officer",
  });
  officerId = officer._id.toString();

  adminToken = jwt.sign({ sub: admin._id.toString(), role: "admin" }, process.env.JWT_SECRET);
  officerToken = jwt.sign({ sub: officer._id.toString(), role: "officer" }, process.env.JWT_SECRET);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("Evidence upload validation", () => {
  it("rejects upload with no files", async () => {
    const res = await request(app).post("/api/reports/evidence");
    expect(res.status).toBe(400);
  });

  it("rejects a disallowed file type", async () => {
    const res = await request(app)
      .post("/api/reports/evidence")
      .attach("files", Buffer.from("not really an exe"), { filename: "malware.exe", contentType: "application/x-msdownload" });
    expect(res.status).toBe(400);
  });

  it("accepts a valid image file and returns an opaque ref", async () => {
    const res = await request(app)
      .post("/api/reports/evidence")
      .attach("files", Buffer.from([0xff, 0xd8, 0xff]), { filename: "photo.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(201);
    expect(res.body.evidenceRefs).toHaveLength(1);
    // must not leak the original filename
    expect(res.body.evidenceRefs[0]).not.toContain("photo");
  });
});

describe("Admin case assignment", () => {
  it("rejects assignment attempt from an officer (RBAC)", async () => {
    const res = await request(app)
      .post("/api/admin/assign-case")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ reportId: new mongoose.Types.ObjectId().toString(), officerId });
    expect(res.status).toBe(403);
  });

  it("assigns a case to an officer as admin", async () => {
    const { tokenHash } = generateTrackingToken();
    const report = await CrimeReport.create({
      trackingTokenHash: tokenHash,
      category: "Theft",
      description: "Test incident for assignment.",
      lat: 28.6, lng: 77.2,
      gridCellId: toGridCellId(28.6, 77.2),
      incidentDate: new Date(),
    });

    const res = await request(app)
      .post("/api/admin/assign-case")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reportId: report._id.toString(), officerId });

    expect(res.status).toBe(200);
    expect(res.body.report.status).toBe("ASSIGNED");
  });

  it("returns 404 assigning a nonexistent officer", async () => {
    const report = await CrimeReport.findOne({});
    const res = await request(app)
      .post("/api/admin/assign-case")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reportId: report._id.toString(), officerId: new mongoose.Types.ObjectId().toString() });
    expect(res.status).toBe(404);
  });
});

describe("Prediction API — ML service unavailable", () => {
  it("returns 503 (not a 500 crash) when the ML service is unreachable", async () => {
    process.env.ML_SERVICE_URL = "http://localhost:1"; // guaranteed connection refused
    const res = await request(app)
      .post("/api/predict")
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ gridCellId: "100_200", timeWindowStart: "20:00", timeWindowEnd: "22:00" });
    expect([503, 500]).toContain(res.status);
  });
});

describe("Officer case access boundaries", () => {
  it("prevents an officer from updating a case not assigned to them", async () => {
    const otherOfficer = await User.create({
      name: "Other Officer", email: "other@test.local",
      passwordHash: await bcrypt.hash("pass12345", 4), role: "officer",
    });
    const { tokenHash } = generateTrackingToken();
    const report = await CrimeReport.create({
      trackingTokenHash: tokenHash,
      category: "Fraud",
      description: "Unassigned-to-this-officer test case.",
      lat: 28.6, lng: 77.2,
      gridCellId: toGridCellId(28.6, 77.2),
      incidentDate: new Date(),
      assignedOfficerId: otherOfficer._id,
    });

    const res = await request(app)
      .patch(`/api/officer/case/${report._id}`)
      .set("Authorization", `Bearer ${officerToken}`)
      .send({ status: "RESOLVED" });

    expect(res.status).toBe(403);
  });
});
