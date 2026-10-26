import { z } from "zod";

export const CATEGORIES = [
  "Theft", "Robbery", "Assault", "Burglary", "Fraud",
  "Cyber Crime", "Vandalism", "Harassment", "Missing Person", "Other",
];

export const reportSchema = z.object({
  category: z.enum(CATEGORIES),
  description: z.string().min(10, "Please provide more detail (min 10 characters)").max(3000),
  incidentDate: z.string().refine((d) => !isNaN(Date.parse(d)), "Invalid date/time"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  evidenceRefs: z.array(z.string()).max(5).optional().default([]),
});

export const trackTokenSchema = z.object({
  token: z.string().min(10).max(64),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const caseUpdateSchema = z.object({
  status: z.enum(["SUBMITTED", "UNDER_REVIEW", "ASSIGNED", "INVESTIGATION", "RESOLVED", "CLOSED"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  note: z.string().max(2000).optional(),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Validation failed", details: result.error.flatten() });
    }
    req.validated = result.data;
    next();
  };
}
