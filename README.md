# TyreSense — AI Tyre Health Monitor

Predictive tyre maintenance system with ML + local LLM.

## Folder structure

```
tyresense/
├── backend/
│   ├── app.py                  ← Flask API server
│   ├── model.py                ← ML prediction logic
│   ├── report.py               ← Ollama LLM report generation
│   ├── train.py                ← Train ML models
│   ├── generate_dataset.py     ← Generate synthetic dataset
│   ├── requirements.txt
│   └── model/                  ← Saved .pkl files (after training)
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── state.js            ← Global app state
│       ├── api.js              ← Backend API calls
│       ├── monitor.js          ← Live monitor page
│       ├── diagnose.js         ← Questionnaire diagnosis
│       ├── chat.js             ← AI chat
│       ├── history.js          ← Service log
│       ├── settings.js         ← Settings page
│       └── app.js              ← Navigation & bootstrap
└── dataset/
    └── tyre_data.csv           ← Generated dataset
```

---

## Setup (do this once)

### 1. Install Python dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Generate dataset
```bash
python generate_dataset.py
```

### 3. Train ML models
```bash
python train.py
```
You should see ~95%+ accuracy for both classifiers.

### 4. Install and start Ollama
Download from https://ollama.com/download, then:
```bash
ollama pull llama3.2:1b
ollama serve
```

### 5. Start Flask backend
```bash
python app.py
```
Backend runs at http://localhost:5000

### 6. Open the frontend
In a new terminal:
```bash
cd frontend
python3 -m http.server 8080
```
Open http://localhost:8080

---

## How it works

```
User inputs sensor values (sliders / manual entry)
        ↓
Flask /api/predict  →  Random Forest predicts condition + failure type
        ↓
Flask /api/report   →  Ollama LLM generates plain-English diagnostic report
        ↓
Flask /api/chat     →  TyreAI answers freeform questions using live tyre data
```

## Pages

| Page | What it does |
|---|---|
| Live Monitor | Health scores for all 4 tyres, sensor sliders, AI report modal |
| Diagnose | 6-question quiz → instant diagnosis + recommended actions |
| AI Assistant | Freeform chat with TyreAI, reads all 4 tyre readings |
| Service History | Past maintenance log, add new entries |
| Settings | Vehicle profile, tyre specs, backend/Ollama config |

## Tech stack

| Layer | Technology |
|---|---|
| ML model | Random Forest (scikit-learn) + SMOTE (imbalanced-learn) |
| LLM | Ollama + Llama 3.2 1B (local, free) |
| Backend | Flask (Python) |
| Frontend | HTML + CSS + Vanilla JS |
| Cost | ₹0 — no API key, no internet needed |
