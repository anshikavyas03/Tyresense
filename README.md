# TyreSense - AI Tyre Health Monitor

TyreSense is an offline-first predictive-maintenance application that combines machine learning and a local large language model to turn tyre sensor readings into actionable diagnostic reports.

## Highlights

- Predicts tyre condition (`Safe`, `Warning`, or `Replace`) and likely failure type from sensor data.
- Uses two Random Forest classifiers with SMOTE to address class imbalance during training.
- Generates plain-English diagnostic reports with locally hosted Ollama and Llama 3.2 - no cloud API key required.
- Provides an interactive Flask-powered dashboard with live monitoring, a symptom questionnaire, an AI assistant, and service-history tracking.
- Runs locally with Python, Flask, and vanilla JavaScript.

## Architecture

```text
Sensor readings / questionnaire
            |
            v
Flask REST API
  |-- Random Forest classifiers -> tyre condition and failure type
  |-- Ollama + Llama 3.2 -> natural-language diagnostic report
            |
            v
Interactive web dashboard
```

## Tech Stack

| Area | Technology |
| --- | --- |
| Machine learning | scikit-learn, Random Forest, SMOTE, Pandas, NumPy |
| Local LLM | Ollama, Llama 3.2 |
| Backend | Python, Flask, Flask-CORS |
| Frontend | HTML, CSS, vanilla JavaScript |
| Data | Generated sensor dataset (CSV) |

## Project Structure

```text
Tyresense/
├── backend/
│   ├── app.py                  # Flask API server
│   ├── model.py                # ML prediction logic
│   ├── report.py               # Ollama diagnostic-report generation
│   ├── train.py                # Model training and evaluation
│   ├── generate_dataset.py     # Synthetic dataset generator
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/                     # UI state, API, monitor, diagnosis, chat, history
├── dataset/
│   └── tyre_data.csv
└── README.md
```

## Run Locally

### 1. Install dependencies

```bash
cd backend
python -m pip install -r requirements.txt
```

### 2. Generate the dataset and train the models

```bash
python generate_dataset.py
python train.py
```

The training script prints classification accuracy and a classification report for both models, then saves the generated model files locally under `backend/model/`.

### 3. Install and start Ollama

Install [Ollama](https://ollama.com/download), then run:

```bash
ollama pull llama3.2:1b
ollama serve
```

### 4. Start the application

In one terminal:

```bash
cd backend
python app.py
```

In a second terminal:

```bash
cd frontend
python3 -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080).

## Core Workflows

- **Live Monitor:** Adjust tyre readings and view predicted health information.
- **Diagnosis:** Answer a six-question symptom check for a recommended action.
- **AI Assistant:** Ask questions using live tyre data as context.
- **Service History:** Record and review maintenance activity.
- **Settings:** Configure vehicle, tyre, backend, and Ollama preferences.

## Notes

The included dataset is synthetically generated for demonstration and model-development purposes. Model files, local environment settings, caches, and API secrets are intentionally excluded from version control.

## Author

[Anshika Vyas](https://github.com/anshikavyas03)


---

## Deploy on Render

TyreSense can be deployed as a single Render web service. The deployment serves the Flask API and frontend together, trains the demo models during the build, and uses the rule-based report fallback when a hosted Ollama instance is unavailable.

1. In Render, select **New +** → **Blueprint** and connect this repository.
2. Render will detect `render.yaml`; approve the service configuration and deploy.
3. Open the generated Render URL. ML predictions and diagnostic reports will work online.

> The free deployment does not include a local Ollama server. The AI chat and full Ollama-generated reports remain available when running TyreSense locally with `ollama serve`.
