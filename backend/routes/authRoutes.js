import { Router } from "express";
import { login, me } from "../controllers/authController.js";
import { validateBody, loginSchema } from "../utils/validators.js";
import { loginLimiter } from "../middleware/rateLimiters.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", loginLimiter, validateBody(loginSchema), login);
router.get("/me", requireAuth, me);

export default router;
