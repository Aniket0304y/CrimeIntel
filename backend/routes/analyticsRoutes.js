import { Router } from "express";
import {
  crimeTrends, categoryDistribution, hourlyDistribution, weekdayDistribution, hotspotRanking,
} from "../controllers/analyticsController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("officer", "admin"));

router.get("/crime-trends", crimeTrends);
router.get("/category-distribution", categoryDistribution);
router.get("/hourly-distribution", hourlyDistribution);
router.get("/weekday-distribution", weekdayDistribution);
router.get("/hotspots", hotspotRanking);

export default router;
