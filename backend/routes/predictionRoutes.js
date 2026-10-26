import { Router } from "express";
import {
  requestPrediction, listPredictions, modelPerformance, predictedRiskGrid,
} from "../controllers/predictionController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("officer", "admin"));

router.post("/", requestPrediction);
router.get("/", listPredictions);
router.get("/risk-grid", predictedRiskGrid);

export default router;
export { modelPerformance };
