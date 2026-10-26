import axios from "axios";
import { Prediction } from "../models/index.js";

const ML_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

export async function requestPrediction(req, res) {
  try {
    const { gridCellId, timeWindowStart, timeWindowEnd } = req.body;
    if (!gridCellId || !timeWindowStart || !timeWindowEnd) {
      return res.status(400).json({ error: "gridCellId, timeWindowStart, timeWindowEnd are required" });
    }

    const { data } = await axios.post(`${ML_URL}/predict`, {
      grid_cell_id: gridCellId,
      time_window_start: timeWindowStart,
      time_window_end: timeWindowEnd,
    }, { timeout: 8000 });

    const prediction = await Prediction.create({
      gridCellId,
      timeWindowStart,
      timeWindowEnd,
      riskScore: data.risk_score,
      riskLevel: data.risk_level,
      modelVersion: data.model_version,
      topFeatures: data.top_features || [],
    });

    res.json({
      ...prediction.toObject(),
      disclaimer:
        "This is a statistical risk estimate based on historical data and should not be treated as a definitive prediction.",
    });
  } catch (err) {
    console.error("[requestPrediction]", err.message);
    if (err.code === "ECONNREFUSED" || err.code === "ECONNABORTED") {
      return res.status(503).json({ error: "ML service is currently unavailable. Please try again shortly." });
    }
    return res.status(500).json({ error: "Prediction request failed." });
  }
}

export async function listPredictions(req, res) {
  const predictions = await Prediction.find({}).sort({ createdAt: -1 }).limit(100);
  res.json({ predictions });
}

/**
 * Proxies the ML service's real evaluation/results.json (produced by
 * training/train.py on the actual dataset used). Never hardcode model
 * metrics here — if the ML service or the results file isn't available,
 * return 503 rather than fabricating numbers.
 */
export async function modelPerformance(req, res) {
  try {
    const { data } = await axios.get(`${ML_URL}/model-performance`, { timeout: 5000 });
    res.json(data);
  } catch (err) {
    console.error("[modelPerformance]", err.message);
    if (err.response?.status === 404) {
      return res.status(404).json({ error: "No trained model results available yet. Run training/train.py first." });
    }
    return res.status(503).json({ error: "ML service is currently unavailable." });
  }
}

/** Predicted risk cells for the map's predictive-risk heatmap layer. */
export async function predictedRiskGrid(req, res) {
  try {
    const { data } = await axios.get(`${ML_URL}/risk-grid`, { timeout: 8000 });
    res.json(data);
  } catch (err) {
    console.error("[predictedRiskGrid]", err.message);
    return res.status(503).json({ error: "ML service is currently unavailable." });
  }
}
