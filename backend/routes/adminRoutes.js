import { Router } from "express";
import {
  listReports, assignCase, systemStats, createOfficer, listOfficers, listCategories, upsertCategory,
} from "../controllers/adminController.js";
import { listPredictions, modelPerformance } from "../controllers/predictionController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

router.get("/reports", listReports);
router.post("/assign-case", assignCase);
router.get("/stats", systemStats);
router.post("/officers", createOfficer);
router.get("/officers", listOfficers);
router.get("/categories", listCategories);
router.post("/categories", upsertCategory);
router.get("/predictions", listPredictions);
router.get("/model-performance", modelPerformance);

export default router;
