import sys
import os
import pandas as pd
import numpy as np
import pytest

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
from preprocessing.pipeline import (  # noqa: E402
    clean_raw, add_grid_cell, add_temporal_features,
    add_spatial_density_features, run_pipeline, build_training_table,
)


def make_raw_df(n=50, with_dupes=False, with_nulls=False):
    rng = np.random.default_rng(0)
    rows = []
    for i in range(n):
        rows.append({
            "incident_id": f"T-{i}",
            "category": rng.choice(["Theft", "Assault", "Fraud"]),
            "timestamp": pd.Timestamp("2024-01-01") + pd.Timedelta(hours=int(rng.uniform(0, 5000))),
            "lat": 28.6 + rng.normal(0, 0.01),
            "lng": 77.2 + rng.normal(0, 0.01),
        })
    df = pd.DataFrame(rows)
    if with_dupes:
        df = pd.concat([df, df.iloc[:5]], ignore_index=True)
    if with_nulls:
        df.loc[0, "category"] = None
        df.loc[1, "lat"] = None
    return df


def test_clean_raw_removes_duplicates():
    df = make_raw_df(with_dupes=True)
    cleaned = clean_raw(df)
    assert cleaned["incident_id"].is_unique


def test_clean_raw_drops_missing_required_fields():
    df = make_raw_df(with_nulls=True)
    cleaned = clean_raw(df)
    assert cleaned["category"].isna().sum() == 0
    assert cleaned["lat"].isna().sum() == 0


def test_clean_raw_rejects_out_of_range_coordinates():
    df = make_raw_df()
    df.loc[0, "lat"] = 999  # invalid
    cleaned = clean_raw(df)
    assert (cleaned["lat"].between(-90, 90)).all()


def test_grid_cell_assignment_is_deterministic():
    df = clean_raw(make_raw_df())
    gridded1 = add_grid_cell(df)
    gridded2 = add_grid_cell(df)
    assert (gridded1["grid_cell_id"] == gridded2["grid_cell_id"]).all()


def test_cyclical_hour_encoding_wraps_correctly():
    df = clean_raw(make_raw_df())
    df = add_temporal_features(df)
    # hour 0 and hour 24 (i.e. next day hour 0) should have identical sin/cos
    hour0 = df[df["hour"] == 0][["hour_sin", "hour_cos"]]
    if len(hour0) > 0:
        assert np.allclose(hour0["hour_sin"].iloc[0], np.sin(0))
        assert np.allclose(hour0["hour_cos"].iloc[0], np.cos(0))


def test_weekend_flag_matches_day_of_week():
    df = clean_raw(make_raw_df())
    df = add_temporal_features(df)
    assert set(df["is_weekend"].unique()).issubset({0, 1})
    assert (df.loc[df["day_of_week"] >= 5, "is_weekend"] == 1).all()


def test_spatial_density_feature_counts_correctly():
    df = clean_raw(make_raw_df())
    df = add_grid_cell(df)
    df = add_spatial_density_features(df)
    manual_counts = df.groupby("grid_cell_id")["category"].transform("count")
    assert (df["cell_historical_density"] == manual_counts).all()


def test_run_pipeline_end_to_end_produces_expected_columns():
    raw = make_raw_df(n=200)
    processed = run_pipeline(raw)
    expected_cols = {"grid_cell_id", "hour_sin", "hour_cos", "dow_sin", "dow_cos", "cell_historical_density"}
    assert expected_cols.issubset(set(processed.columns))
    assert len(processed) > 0


def test_build_training_table_has_balanced_ish_labels():
    raw = make_raw_df(n=500)
    processed = run_pipeline(raw)
    table = build_training_table(processed, negative_ratio=1.0)
    assert set(table["label"].unique()).issubset({0, 1})
    positive_rate = table["label"].mean()
    # with negative_ratio=1.0 we expect roughly balanced classes
    assert 0.3 < positive_rate < 0.7


def test_build_training_table_no_duplicate_positive_keys():
    raw = make_raw_df(n=300)
    processed = run_pipeline(raw)
    table = build_training_table(processed)
    positives = table[table["label"] == 1]
    dupes = positives.duplicated(subset=["grid_cell_id", "date", "hour_bucket"]).sum()
    assert dupes == 0
