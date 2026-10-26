import { Router } from "express";
import { getMyCases, getCaseDetail, updateCase } from "../controllers/officerController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody, caseUpdateSchema } from "../utils/validators.js";

const router = Router();
router.use(requireAuth, requireRole("officer", "admin"));

router.get("/cases", getMyCases);
router.get("/case/:id", getCaseDetail);
router.patch("/case/:id", validateBody(caseUpdateSchema), updateCase);

export default router;
