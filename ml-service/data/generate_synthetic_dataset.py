"""
Generates a CLEARLY LABELED synthetic crime dataset for demonstration and
model-training purposes when a real public dataset is unavailable.

THIS IS NOT REAL-WORLD CRIME DATA. Do not present it as such in the
report or viva. See docs/README.md > Dataset section.

Usage:
    python generate_synthetic_dataset.py --n 20000 --out synthetic_crime_data.csv
"""
import argparse
import numpy as np
import pandas as pd

CATEGORIES = ["Theft", "Robbery", "Assault", "Burglary", "Fraud",
              "Cyber Crime", "Vandalism", "Harassment", "Missing Person", "Other"]

# A handful of synthetic "hot zones" so the data has realistic spatial
# clustering for the model to actually learn from.
HOT_ZONES = [
    (28.6139, 77.2090, 0.35),  # zone A - high density
    (28.6339, 77.2295, 0.25),  # zone B - medium density
    (28.5980, 77.1900, 0.15),  # zone C - lower density
    (28.6500, 77.2400, 0.10),
]


def sample_location(rng):
    zone_weights = [z[2] for z in HOT_ZONES] + [0.15]  # + uniform background noise
    zone_weights = np.array(zone_weights) / sum(zone_weights)
    idx = rng.choice(len(zone_weights), p=zone_weights)
    if idx < len(HOT_ZONES):
        lat0, lng0, _ = HOT_ZONES[idx]
        lat = lat0 + rng.normal(0, 0.01)
        lng = lng0 + rng.normal(0, 0.01)
    else:
        lat = 28.61 + rng.uniform(-0.08, 0.08)
        lng = 77.20 + rng.uniform(-0.08, 0.08)
    return lat, lng


def sample_hour(rng):
    # Bimodal: evening peak (19-23) and a smaller afternoon bump, matching
    # commonly reported real-world crime-time patterns used for teaching.
    if rng.random() < 0.45:
        return int(np.clip(rng.normal(21, 1.5), 0, 23))
    return int(rng.uniform(0, 24))


def generate(n, seed=42):
    rng = np.random.default_rng(seed)
    rows = []
    start = pd.Timestamp("2024-01-01")
    for _ in range(n):
        lat, lng = sample_location(rng)
        day_offset = int(rng.uniform(0, 700))
        hour = sample_hour(rng)
        minute = int(rng.uniform(0, 60))
        ts = start + pd.Timedelta(days=day_offset, hours=hour, minutes=minute)

        category = rng.choice(CATEGORIES, p=_category_weights())
        severity = rng.choice(["low", "medium", "high", "critical"], p=[0.4, 0.35, 0.2, 0.05])

        rows.append({
            "incident_id": f"SYN-{_:07d}",
            "category": category,
            "severity": severity,
            "timestamp": ts.isoformat(),
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "is_synthetic": True,
        })
    return pd.DataFrame(rows)


def _category_weights():
    w = np.array([0.22, 0.08, 0.12, 0.15, 0.10, 0.08, 0.10, 0.08, 0.03, 0.04])
    return w / w.sum()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--n", type=int, default=20000)
    parser.add_argument("--out", type=str, default="synthetic_crime_data.csv")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    df = generate(args.n, args.seed)
    df.to_csv(args.out, index=False)
    print(f"Wrote {len(df)} SYNTHETIC rows to {args.out}")
    print("Reminder: this is demo data only, not real crime records.")
