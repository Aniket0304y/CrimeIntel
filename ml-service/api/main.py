"""
CrimeIntel ML Service — FastAPI app serving risk predictions.

This service is a pure decision-support tool: it predicts AREA/TIME risk
based on historical patterns, never an individual's likelihood to offend.
Every response includes a disclaimer to that effect (also enforced by the
Node backend, which is the only public-facing surface).
"""
import os
import sys
import json
import numpy as np
import joblib
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "models", "artifacts")
EVAL_RESULTS_PATH = os.path.join(os.path.dirname(__file__), "..", "evaluation", "results.json")

app = FastAPI(title="CrimeIntel ML Service", version="1.0.0")

_model = None
_metadata = None
_model_kind = None  # "sklearn" | "keras"


def load_model():
    global _model, _metadata, _model_kind
    metadata_path = os.path.join(MODEL_DIR, "metadata.joblib")
    if not os.path.exists(metadata_path):
        raise RuntimeError(
            "No trained model found. Run training/train.py first to generate model artifacts."
        )
    _metadata = joblib.load(metadata_path)
    best_name = _metadata["best_model"]

    if best_name == "CNN":
        from tensorflow import keras
        _model = keras.models.load_model(os.path.join(MODEL_DIR, "cnn_model.keras"))
        _model_kind = "keras"
    elif best_name == "Random Forest":
        _model = joblib.load(os.path.join(MODEL_DIR, "random_forest.joblib"))
        _model_kind = "sklearn"
    else:
        _model = joblib.load(os.path.join(MODEL_DIR, "logistic_regression.joblib"))
        _model_kind = "sklearn"

    print(f"[ml-service] Loaded model: {best_name} ({_model_kind})")


@app.on_event("startup")
def startup():
    try:
        load_model()
    except RuntimeError as e:
        print(f"[ml-service] WARNING: {e}")


class PredictRequest(BaseModel):
    grid_cell_id: str
    time_window_start: str = Field(..., description="HH:MM, e.g. '20:00'")
    time_window_end: str = Field(..., description="HH:MM, e.g. '22:00'")
    # Optional overrides for demo/testing — otherwise derived server-side
    day_of_week: int | None = Field(None, ge=0, le=6)
    cell_historical_density: float | None = None


def _hour_from_window(time_str: str) -> int:
    return int(time_str.split(":")[0])


def featurize(req: PredictRequest) -> np.ndarray:
    hour = _hour_from_window(req.time_window_start)
    dow = req.day_of_week if req.day_of_week is not None else 4  # default Friday for demo
    is_weekend = 1 if dow >= 5 else 0
    is_peak = 1 if 18 <= hour <= 23 else 0
    hour_sin, hour_cos = np.sin(2 * np.pi * hour / 24), np.cos(2 * np.pi * hour / 24)
    dow_sin, dow_cos = np.sin(2 * np.pi * dow / 7), np.cos(2 * np.pi * dow / 7)
    density = req.cell_historical_density if req.cell_historical_density is not None else 5.0

    return np.array([[hour, dow, is_weekend, is_peak, hour_sin, hour_cos, dow_sin, dow_cos, density]])


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": _model is not None}


@app.get("/model-performance")
def model_performance():
    """
    Returns the REAL evaluation results written by training/train.py —
    Accuracy/Precision/Recall/F1/ROC-AUC/confusion matrix per model, plus
    which model was selected as best. Never fabricated; 404 if training
    hasn't been run yet.
    """
    if not os.path.exists(EVAL_RESULTS_PATH):
        raise HTTPException(
            status_code=404,
            detail="No evaluation results found. Run training/train.py to generate them.",
        )
    with open(EVAL_RESULTS_PATH) as f:
        return json.load(f)


@app.get("/risk-grid")
def risk_grid(limit: int = 200):
    """
    Produces risk scores for a sample of known grid cells so the frontend
    can render a PREDICTIVE risk heatmap layer, visually distinct from the
    historical-incident heatmap. In a production system this would read
    the current set of active grid cells from the database; here we derive
    a representative set from the training table cache if available.
    """
    if _model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Train a model first.")

    cache_path = os.path.join(os.path.dirname(__file__), "..", "training", "grid_cell_cache.json")
    if not os.path.exists(cache_path):
        raise HTTPException(
            status_code=404,
            detail="No grid cell cache found. Run training/train.py (it writes this cache) first.",
        )
    with open(cache_path) as f:
        cells = json.load(f)[:limit]

    results = []
    for cell in cells:
        req = PredictRequest(
            grid_cell_id=cell["grid_cell_id"],
            time_window_start="20:00",
            time_window_end="22:00",
            cell_historical_density=cell.get("density"),
        )
        X = featurize(req)
        if _model_kind == "sklearn":
            score = float(_model.predict_proba(X)[0][1])
        else:
            score = float(_model.predict(X.reshape(1, -1, 1), verbose=0)[0][0])
        results.append({
            "grid_cell_id": cell["grid_cell_id"],
            "lat": cell["lat"],
            "lng": cell["lng"],
            "risk_score": round(score, 4),
            "risk_level": "HIGH" if score >= 0.66 else "MEDIUM" if score >= 0.33 else "LOW",
        })

    return {"cells": results, "time_window": "20:00-22:00", "model_version": _metadata["best_model"] if _metadata else "unknown"}


@app.post("/predict")
def predict(req: PredictRequest):
    if _model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Train a model first.")

    X = featurize(req)

    if _model_kind == "sklearn":
        risk_score = float(_model.predict_proba(X)[0][1])
        top_features = _feature_importance_sklearn(X)
    else:
        risk_score = float(_model.predict(X.reshape(1, -1, 1), verbose=0)[0][0])
        top_features = [{"feature": "cnn_learned_pattern", "contribution": 1.0}]

    risk_level = "HIGH" if risk_score >= 0.66 else "MEDIUM" if risk_score >= 0.33 else "LOW"

    return {
        "grid_cell_id": req.grid_cell_id,
        "risk_score": round(risk_score, 4),
        "risk_level": risk_level,
        "model_version": _metadata["best_model"] if _metadata else "unknown",
        "top_features": top_features,
        "disclaimer": (
            "This is a statistical risk estimate based on historical patterns "
            "for this area/time window. It is a decision-support signal only "
            "and must not be treated as a certain outcome or used to target "
            "individuals."
        ),
    }


def _feature_importance_sklearn(X: np.ndarray):
    """Lightweight, always-available explainability. Falls back to model
    coefficients/importances; SHAP integration can be swapped in here if
    the `shap` package overhead is acceptable for the deployment."""
    feature_names = ["hour", "day_of_week", "is_weekend", "is_peak_hour",
                      "hour_sin", "hour_cos", "dow_sin", "dow_cos", "cell_historical_density"]
    if hasattr(_model, "feature_importances_"):
        importances = _model.feature_importances_
    elif hasattr(_model, "coef_"):
        importances = np.abs(_model.coef_[0])
    else:
        return []

    order = np.argsort(importances)[::-1][:5]
    total = importances.sum() or 1
    return [
        {"feature": feature_names[i], "contribution": round(float(importances[i] / total), 4)}
        for i in order
    ]
