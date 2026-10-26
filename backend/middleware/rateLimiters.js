import rateLimit from "express-rate-limit";

// Public anonymous endpoints get a tighter limiter than authed routes to
// reduce spam/abuse without requiring any identity from the citizen.
export const reportSubmitLimiter = rateLimit({
  windowMs: Number(process.env.REPORT_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  max: Number(process.env.REPORT_RATE_LIMIT_MAX || 5),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many reports submitted from this network. Please try again later." },
});

export const trackLookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many status checks. Please try again later." },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." },
});
