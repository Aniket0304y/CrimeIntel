/**
 * ONE-OFF FIX SCRIPT.
 * Drops a leftover "caseId_1" unique index that exists in this MongoDB
 * database from a different, older project. CrimeIntel's schema does not
 * use a caseId field, so this index causes a duplicate-key error on every
 * report insert (since every document has caseId: null, and a unique
 * index rejects more than one null value).
 *
 * Run once with: node utils/fixLegacyIndex.js
 * Safe to run multiple times — if the index is already gone, it just
 * reports that and exits.
 */
import "dotenv/config";
import mongoose from "mongoose";

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const collection = db.collection("crimereports");

  const indexes = await collection.indexes();
  console.log("Current indexes on crimereports:", indexes.map((i) => i.name));

  const hasLegacyIndex = indexes.some((i) => i.name === "caseId_1");
  if (!hasLegacyIndex) {
    console.log('No "caseId_1" index found — nothing to do. You are good.');
  } else {
    await collection.dropIndex("caseId_1");
    console.log('Dropped legacy index "caseId_1". Report submission should work now.');
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to fix index:", err.message);
  process.exit(1);
});