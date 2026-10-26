# CrimeIntel

**An Integrated Multi-Modal Framework for Proactive Crime Analytics via
Anonymous Crowdsourcing and Spatio-Temporal Machine Learning**

Final-year B.Tech CSE/Data Science major project.

## Overview

CrimeIntel lets citizens report crimes anonymously (no account, no PII)
and gives police officers/admins a role-based dashboard for case
management, GIS-based hotspot visualization, and spatio-temporal
machine-learning risk predictions — framed explicitly as a
**decision-support tool**, never an authority on individual behavior.

See `docs/ETHICS.md` and `docs/PRIVACY.md` for the required academic
discussion of bias, privacy, and explainability.

## Problem Statement & Objectives

See the project brief — summarized: reduce barriers to crime reporting
(fear of retaliation, identity exposure), centralize fragmented crime
data, and give law enforcement spatio-temporal visibility and
proactive, human-reviewed risk signals instead of purely reactive
resourcing.

## Architecture

```
React (Vite/Tailwind) → Node.js/Express API → MongoDB
                              │
                              └──► Python FastAPI ML service
```

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, React Router, Recharts, Leaflet
- **Backend**: Node.js, Express, Mongoose, JWT, bcrypt, zod
- **Database**: MongoDB
- **ML Service**: Python, FastAPI, scikit-learn, (optional) TensorFlow, SHAP-ready

## Project Structure

```
crimeintel/
├── frontend/       React SPA
├── backend/        Express API (auth, RBAC, case mgmt, anonymous reporting)
├── ml-service/     FastAPI ML serving + training pipeline
├── docs/           Privacy & ethics documentation
├── dataset/        (place real/generated CSVs here)
└── docker-compose.yml
```

## Installation

### Prerequisites
- Node.js 20+, Python 3.11+, MongoDB 7 (or Docker)

### Quick start with Docker
```bash
cp backend/.env.example backend/.env   # then edit secrets
docker compose up --build
```

### Manual setup

**Backend**
```bash
cd backend
npm install
cp .env.example .env   # edit JWT_SECRET, TOKEN_SALT, Mongo URI
npm run seed            # seeds demo admin/officer + synthetic reports
npm run dev              # http://localhost:5000
```

**ML service**
```bash
cd ml-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python data/generate_synthetic_dataset.py --n 20000 --out data/synthetic_crime_data.csv
python training/train.py --data data/synthetic_crime_data.csv
uvicorn api.main:app --reload --port 8000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev   # http://localhost:5173
```

## Environment Variables
See `backend/.env.example` for the full list (JWT secret, token salt,
Mongo URI, ML service URL, rate-limit config, demo account credentials).

## Dataset

The ML pipeline expects a CSV with `category, timestamp, lat, lng`
(see `ml-service/data/generate_synthetic_dataset.py` for the exact
schema). If a real public crime dataset is used instead, run it through
the same column names or adjust `preprocessing/pipeline.py` accordingly.
**Synthetic data is clearly flagged (`is_synthetic`/`isDemoData`) and
must never be presented as real-world crime data in the report.**

## ML Training & Evaluation
```bash
cd ml-service
python training/train.py --data data/synthetic_crime_data.csv [--smote]
```
Outputs actual Accuracy/Precision/Recall/F1/ROC-AUC/confusion-matrix
results to `evaluation/results.json` — these are real experimental
results on the dataset used, not paper-reference values. Use a
time-aware split (already implemented) to avoid leakage.

## API Documentation
See section 22 of the original spec / `backend/routes/*.js` — all
anonymous, auth, officer, admin, analytics, and prediction endpoints
are implemented with per-route validation and RBAC middleware.

## Demo Mode
`npm run seed` (in `backend/`) populates MongoDB with 500 synthetic,
clearly flagged demo crime reports plus a demo admin and demo officer
account (credentials from `.env`). This is for classroom/viva
presentation only.

## Model Evaluation, Limitations, Ethical Considerations
See `docs/ETHICS.md`.

## Future Scope
- CCTV metadata, IoT sensor, and social-media-signal ingestion (future/optional modules, not implemented)
- SHAP-based explainability wired into the officer/admin UI
- LSTM/CNN-LSTM hybrid temporal model once a larger time-series dataset is available
- Cross-city model generalization study
