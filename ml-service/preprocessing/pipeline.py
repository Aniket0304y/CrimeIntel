"""
Preprocessing + feature engineering pipeline for CrimeIntel.

Turns raw incident-level records (category, timestamp, lat, lng) into a
grid-cell x time-window level table suitable for risk classification,
with spatial and cyclical-temporal features as described in the project
methodology (section 7/9/10 of the spec).
"""
import numpy as np
import pandas as pd

CELL_SIZE_DEG = 0.005  # ~500m, matches backend/utils/geoGrid.js


def clean_raw(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df = df.drop_duplicates(subset=["incident_id"]) if "incident_id" in df.columns else df.drop_duplicates()
    df = df.dropna(subset=["category", "timestamp", "lat", "lng"])
    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
    df = df.dropna(subset=["timestamp"])
    df = df[(df["lat"].between(-90, 90)) & (df["lng"].between(-180, 180))]
    return df.reset_index(drop=True)


def add_grid_cell(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["grid_y"] = (df["lat"] / CELL_SIZE_DEG).round().astype(int)
    df["grid_x"] = (df["lng"] / CELL_SIZE_DEG).round().astype(int)
    df["grid_cell_id"] = df["grid_y"].astype(str) + "_" + df["grid_x"].astype(str)
    return df


def add_temporal_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    ts = df["timestamp"]
    df["hour"] = ts.dt.hour
    df["day_of_week"] = ts.dt.dayofweek  # 0=Mon
    df["month"] = ts.dt.month
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)
    df["is_peak_hour"] = df["hour"].between(18, 23).astype(int)

    # Cyclical encoding so the model understands hour 23 and hour 0 are adjacent
    df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24)
    df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24)
    df["dow_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7)
    df["dow_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7)
    df["month_sin"] = np.sin(2 * np.pi * df["month"] / 12)
    df["month_cos"] = np.cos(2 * np.pi * df["month"] / 12)
    return df


def add_spatial_density_features(df: pd.DataFrame) -> pd.DataFrame:
    """Historical incident count per grid cell — a simple but effective
    spatial-density feature. Computed on the full history, so this must
    only ever be computed from data available BEFORE the prediction time
    when used for time-aware evaluation (see build_training_table)."""
    df = df.copy()
    cell_counts = df.groupby("grid_cell_id")["category"].transform("count")
    df["cell_historical_density"] = cell_counts
    return df


def encode_category(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    dummies = pd.get_dummies(df["category"], prefix="cat")
    return pd.concat([df, dummies], axis=1)


def run_pipeline(raw_df: pd.DataFrame) -> pd.DataFrame:
    df = clean_raw(raw_df)
    df = add_grid_cell(df)
    df = add_temporal_features(df)
    df = add_spatial_density_features(df)
    df = encode_category(df)
    return df


def build_training_table(df: pd.DataFrame, negative_ratio: float = 1.0, seed: int = 42) -> pd.DataFrame:
    """
    Builds a binary classification table: for each (grid_cell, hour-bucket,
    day) combination that had at least one incident -> label 1 (positive).
    Randomly samples an equal-ish number of (cell, hour-bucket, day)
    combinations with NO incident -> label 0 (negative), to avoid the
    class imbalance of "most cells at most hours have no crime".
    """
    rng = np.random.default_rng(seed)
    df = df.copy()
    df["date"] = df["timestamp"].dt.date
    df["hour_bucket"] = (df["hour"] // 3) * 3  # 3-hour windows

    positives = df.drop_duplicates(subset=["grid_cell_id", "date", "hour_bucket"]).copy()
    positives["label"] = 1

    all_cells = df["grid_cell_id"].unique()
    all_dates = pd.Series(df["date"].unique())
    all_buckets = list(range(0, 24, 3))

    n_negatives = int(len(positives) * negative_ratio)
    neg_rows = []
    existing_keys = set(zip(positives["grid_cell_id"], positives["date"], positives["hour_bucket"]))
    attempts = 0
    while len(neg_rows) < n_negatives and attempts < n_negatives * 20:
        attempts += 1
        cell = rng.choice(all_cells)
        date = rng.choice(all_dates)
        bucket = rng.choice(all_buckets)
        key = (cell, date, bucket)
        if key in existing_keys:
            continue
        existing_keys.add(key)
        neg_rows.append({"grid_cell_id": cell, "date": date, "hour_bucket": bucket, "label": 0})

    negatives = pd.DataFrame(neg_rows)
    # Negatives get neutral/default temporal + density features (no matching incident row)
    negatives["hour"] = negatives["hour_bucket"]
    negatives["hour_sin"] = np.sin(2 * np.pi * negatives["hour"] / 24)
    negatives["hour_cos"] = np.cos(2 * np.pi * negatives["hour"] / 24)
    negatives["day_of_week"] = pd.to_datetime(negatives["date"]).dt.dayofweek
    negatives["is_weekend"] = (negatives["day_of_week"] >= 5).astype(int)
    negatives["is_peak_hour"] = negatives["hour"].between(18, 23).astype(int)
    negatives["dow_sin"] = np.sin(2 * np.pi * negatives["day_of_week"] / 7)
    negatives["dow_cos"] = np.cos(2 * np.pi * negatives["day_of_week"] / 7)
    cell_density_map = df.groupby("grid_cell_id")["category"].count().to_dict()
    negatives["cell_historical_density"] = negatives["grid_cell_id"].map(cell_density_map).fillna(0)

    keep_cols = [
        "grid_cell_id", "date", "hour_bucket", "hour", "day_of_week", "is_weekend",
        "is_peak_hour", "hour_sin", "hour_cos", "dow_sin", "dow_cos",
        "cell_historical_density", "label",
    ]
    combined = pd.concat([positives[keep_cols], negatives[keep_cols]], ignore_index=True)
    return combined.sample(frac=1, random_state=seed).reset_index(drop=True)
