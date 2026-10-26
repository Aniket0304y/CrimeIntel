import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";

let mongod;

beforeAll(async () => {
  process.env.JWT_SECRET = "test_secret";
  process.env.TOKEN_SALT = "test_salt";
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("Anonymous reporting", () => {
  it("rejects a report with missing required fields", async () => {
    const res = await request(app).post("/api/reports").send({ category: "Theft" });
    expect(res.status).toBe(400);
  });

  it("accepts a valid report and returns a tracking token, never a DB id", async () => {
    const res = await request(app).post("/api/reports").send({
      category: "Theft",
      description: "Someone took my bicycle from outside the library.",
      incidentDate: new Date().toISOString(),
      lat: 28.6139,
      lng: 77.2090,
      severity: "medium",
    });
    expect(res.status).toBe(201);
    expect(res.body.trackingToken).toMatch(/^CI-/);
    expect(res.body.trackingToken).not.toMatch(/^[0-9a-f]{24}$/); // not a raw ObjectId
  });

  it("looks up a report by valid token", async () => {
    const submit = await request(app).post("/api/reports").send({
      category: "Vandalism",
      description: "Graffiti sprayed on the community center wall overnight.",
      incidentDate: new Date().toISOString(),
      lat: 28.61, lng: 77.21, severity: "low",
    });
    const track = await request(app).get(`/api/reports/track/${submit.body.trackingToken}`);
    expect(track.status).toBe(200);
    expect(track.body.category).toBe("Vandalism");
  });

  it("returns 404 for an invalid/unknown token", async () => {
    const res = await request(app).get("/api/reports/track/CI-doesnotexist000000000000");
    expect(res.status).toBe(404);
  });
});

describe("Authorization", () => {
  it("rejects unauthenticated access to admin routes", async () => {
    const res = await request(app).get("/api/admin/reports");
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated access to officer routes", async () => {
    const res = await request(app).get("/api/officer/cases");
    expect(res.status).toBe(401);
  });

  it("rejects invalid login credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com", password: "wrongpassword",
    });
    expect(res.status).toBe(401);
  });
});
