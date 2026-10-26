"""
Trains and evaluates the CrimeIntel risk-prediction models:
  1. Logistic Regression (baseline)
  2. Random Forest (baseline)
  3. CNN over grid-cell/time "images" (advanced)

Uses a TIME-AWARE train/test split (train on earlier dates, test on later
dates) to avoid leaking future information into training, per project
requirement (section 10). SMOTE, if used, is applied to the TRAIN split
only.

Outputs: models/*.joblib (or .keras), evaluation/results.json, and a
model comparison table.

Usage:
    python train.py --data ../data/synthetic_crime_data.csv
"""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
import joblib

CELL_SIZE_DEG = 0.005
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, classification_report,
)

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
from preprocessing.pipeline import run_pipeline, build_training_table  # noqa: E402

FEATURE_COLS = [
    "hour", "day_of_week", "is_weekend", "is_peak_hour",
    "hour_sin", "hour_cos", "dow_sin", "dow_cos", "cell_historical_density",
]

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "models", "artifacts")
EVAL_DIR = os.path.join(os.path.dirname(__file__), "..", "evaluation")


def time_aware_split(table: pd.DataFrame, test_frac: float = 0.2):
    table = table.sort_values("date")
    split_idx = int(len(table) * (1 - test_frac))
    return table.iloc[:split_idx], table.iloc[split_idx:]


def evaluate(name, y_true, y_pred, y_prob=None):
    result = {
        "model": name,
        "accuracy": round(accuracy_score(y_true, y_pred), 4),
        "precision": round(precision_score(y_true, y_pred, zero_division=0), 4),
        "recall": round(recall_score(y_true, y_pred, zero_division=0), 4),
        "f1": round(f1_score(y_true, y_pred, zero_division=0), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
    }
    if y_prob is not None:
        try:
            result["roc_auc"] = round(roc_auc_score(y_true, y_prob), 4)
        except ValueError:
            result["roc_auc"] = None
    print(f"\n=== {name} ===")
    print(classification_report(y_true, y_pred, zero_division=0))
    return result


def train_logistic_regression(X_train, y_train, X_test, y_test):
    model = LogisticRegression(max_iter=1000, class_weight="balanced")
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    probs = model.predict_proba(X_test)[:, 1]
    return model, evaluate("Logistic Regression", y_test, preds, probs)


def train_random_forest(X_train, y_train, X_test, y_test):
    model = RandomForestClassifier(
        n_estimators=200, max_depth=12, class_weight="balanced", random_state=42, n_jobs=-1
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    probs = model.predict_proba(X_test)[:, 1]
    return model, evaluate("Random Forest", y_test, preds, probs)


def try_train_cnn(X_train, y_train, X_test, y_test):
    """
    Optional CNN model. Only attempted if TensorFlow is installed AND the
    dataset is large enough to support it (per project rule: only include
    advanced models if the dataset supports them). Falls back gracefully.
    """
    try:
        import tensorflow as tf
        from tensorflow.keras import layers, models
    except ImportError:
        print("[train] TensorFlow not installed — skipping CNN model. "
              "Install tensorflow to enable it (see requirements.txt).")
        return None, None

    if len(X_train) < 2000:
        print("[train] Dataset too small for a meaningful CNN — skipping.")
        return None, None

    # Reshape tabular features into a small pseudo-image (1 x n_features x 1)
    # so a 1D-conv CNN can learn local feature interactions. This is a
    # simplified stand-in for a true spatial-grid CNN, appropriate for a
    # B.Tech project scope; document this simplification in the report.
    n_features = X_train.shape[1]
    Xtr = X_train.reshape(-1, n_features, 1)
    Xte = X_test.reshape(-1, n_features, 1)

    model = models.Sequential([
        layers.Input(shape=(n_features, 1)),
        layers.Conv1D(32, 3, activation="relu", padding="same"),
        layers.BatchNormalization(),
        layers.Conv1D(64, 3, activation="relu", padding="same"),
        layers.GlobalAveragePooling1D(),
        layers.Dense(32, activation="relu"),
        layers.Dropout(0.3),
        layers.Dense(1, activation="sigmoid"),
    ])
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    model.fit(Xtr, y_train, epochs=15, batch_size=64, validation_split=0.15, verbose=0)

    probs = model.predict(Xte, verbose=0).ravel()
    preds = (probs >= 0.5).astype(int)
    return model, evaluate("CNN", y_test, preds, probs)


def main(data_path: str, use_smote: bool):
    os.makedirs(MODEL_DIR, exist_ok=True)
    os.makedirs(EVAL_DIR, exist_ok=True)

    print(f"[train] Loading raw data from {data_path}")
    raw = pd.read_csv(data_path)
    processed = run_pipeline(raw)
    table = build_training_table(processed)
    print(f"[train] Training table: {len(table)} rows, "
          f"{table['label'].mean():.2%} positive rate")

    train_df, test_df = time_aware_split(table)
    X_train, y_train = train_df[FEATURE_COLS].values, train_df["label"].values
    X_test, y_test = test_df[FEATURE_COLS].values, test_df["label"].values

    if use_smote:
        from imblearn.over_sampling import SMOTE
        X_train, y_train = SMOTE(random_state=42).fit_resample(X_train, y_train)
        print(f"[train] Applied SMOTE to TRAIN split only. New train size: {len(X_train)}")

    results = []

    lr_model, lr_result = train_logistic_regression(X_train, y_train, X_test, y_test)
    results.append(lr_result)
    joblib.dump(lr_model, os.path.join(MODEL_DIR, "logistic_regression.joblib"))

    rf_model, rf_result = train_random_forest(X_train, y_train, X_test, y_test)
    results.append(rf_result)
    joblib.dump(rf_model, os.path.join(MODEL_DIR, "random_forest.joblib"))

    cnn_model, cnn_result = try_train_cnn(X_train, y_train, X_test, y_test)
    if cnn_result:
        results.append(cnn_result)
        cnn_model.save(os.path.join(MODEL_DIR, "cnn_model.keras"))

    # Best model = highest F1 (imbalanced task -> F1 more informative than accuracy)
    best = max(results, key=lambda r: r["f1"])
    print(f"\n[train] Best model by F1: {best['model']} (F1={best['f1']})")

    joblib.dump({"feature_cols": FEATURE_COLS, "best_model": best["model"]},
                os.path.join(MODEL_DIR, "metadata.joblib"))

    with open(os.path.join(EVAL_DIR, "results.json"), "w") as f:
        json.dump({"results": results, "best_model": best["model"], "trained_at": pd.Timestamp.now().isoformat()}, f, indent=2)

    print(f"[train] Results written to {os.path.join(EVAL_DIR, 'results.json')}")
    print("[train] NOTE: these are ACTUAL experimental results on this dataset, not paper-reference values.")

    # Cache a representative set of grid cells (with lat/lng + historical
    # density) so the /risk-grid endpoint can serve a predictive heatmap
    # without needing a live DB connection from the ML service.
    cell_summary = (
        processed.groupby("grid_cell_id")
        .agg(lat=("lat", "mean"), lng=("lng", "mean"), density=("category", "count"))
        .reset_index()
        .sort_values("density", ascending=False)
        .head(300)
    )
    cache_path = os.path.join(os.path.dirname(__file__), "grid_cell_cache.json")
    cell_summary.to_dict(orient="records")
    with open(cache_path, "w") as f:
        json.dump(
            [
                {"grid_cell_id": r["grid_cell_id"], "lat": round(r["lat"], 6), "lng": round(r["lng"], 6), "density": float(r["density"])}
                for _, r in cell_summary.iterrows()
            ],
            f,
        )
    print(f"[train] Grid cell cache written to {cache_path} ({len(cell_summary)} cells)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=str, required=True)
    parser.add_argument("--smote", action="store_true", help="Apply SMOTE to training split only")
    args = parser.parse_args()
    main(args.data, args.smote)
