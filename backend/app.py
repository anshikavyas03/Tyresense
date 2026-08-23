"""
app.py  —  TyreSense Flask backend
Endpoints:
  GET  /api/health
  GET  /api/ollama-status
  POST /api/predict
  POST /api/report
  POST /api/chat
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from pathlib import Path
import os
from model  import predict
from report import generate_report, SYSTEM

PROJECT_ROOT = Path(__file__).resolve().parent.parent
app = Flask(__name__, static_folder=str(PROJECT_ROOT / 'frontend'), static_url_path='')
CORS(app)

WEAR_MAP = {0:'Even', 1:'Centre wear', 2:'Edge wear', 3:'Patchy wear'}
POS_MAP  = {'FL':'Front Left','FR':'Front Right','RL':'Rear Left','RR':'Rear Right'}

def parse_sensor(d):
    return {
        'tread_depth':  float(d.get('tread_depth',  5.0)),
        'pressure':     float(d.get('pressure',     32.0)),
        'temperature':  float(d.get('temperature',  38.0)),
        'age_years':    float(d.get('age_years',    2.0)),
        'wear_pattern': int(d.get('wear_pattern',   0)),
        'vibration':    float(d.get('vibration',    0.0)),
        'km_driven':    float(d.get('km_driven',    10000)),
    }

# ── Frontend and health check ───────────────────────────
@app.route('/')
def serve_frontend():
    return app.send_static_file('index.html')

@app.route('/api/health')
def health():
    return jsonify({'status':'ok','message':'TyreSense backend running'})

# ── Ollama status ────────────────────────────────
@app.route('/api/ollama-status')
def ollama_status():
    url   = request.args.get('url','http://localhost:11434')
    model = request.args.get('model','llama3.2:1b')
    try:
        r = requests.get(f"{url}/api/tags", timeout=4)
        if r.ok:
            models = [m['name'] for m in r.json().get('models',[])]
            return jsonify({'online':True,'models':models,
                            'model_available': model in models})
    except Exception: pass
    return jsonify({'online':False,'models':[],'model_available':False})

# ── ML prediction only ───────────────────────────
@app.route('/api/predict', methods=['POST'])
def api_predict():
    try:
        sensor = parse_sensor(request.json or {})
        result = predict(**sensor)
        return jsonify({'success':True,'prediction':result,'sensor':sensor})
    except RuntimeError as e:
        return jsonify({'success':False,'error':str(e)}), 500
    except Exception as e:
        return jsonify({'success':False,'error':str(e)}), 400

# ── ML prediction + LLM report ───────────────────
@app.route('/api/report', methods=['POST'])
def api_report():
    try:
        data         = request.json or {}
        sensor       = parse_sensor(data)
        ollama_url   = data.get('ollama_url',   'http://localhost:11434')
        ollama_model = data.get('ollama_model', 'llama3.2:1b')

        pred   = predict(**sensor)
        report = generate_report(sensor, pred, ollama_url, ollama_model)

        return jsonify({'success':True,'prediction':pred,
                        'sensor':sensor,'report':report})
    except RuntimeError as e:
        return jsonify({'success':False,'error':str(e)}), 500
    except Exception as e:
        return jsonify({'success':False,'error':str(e)}), 400

# ── Freeform AI chat ─────────────────────────────
@app.route('/api/chat', methods=['POST'])
def api_chat():
    try:
        data         = request.json or {}
        message      = data.get('message','')
        history      = data.get('history',[])
        tyres        = data.get('tyres',{})
        vehicle      = data.get('vehicle',{})
        ollama_url   = data.get('ollama_url',   'http://localhost:11434')
        ollama_model = data.get('ollama_model', 'llama3.2:1b')

        # Build tyre context from all 4 tyres + ML predictions
        ctx = ""
        for pos, label in POS_MAP.items():
            t = tyres.get(pos,{})
            if not t: continue
            try:
                p = predict(
                    float(t.get('tread_depth',5)),  float(t.get('pressure',32)),
                    float(t.get('temperature',38)),  float(t.get('age_years',2)),
                    int(t.get('wear_pattern',0)),    float(t.get('vibration',0)),
                    float(t.get('km_driven',10000))
                )
                ctx += (f"\n{label} ({pos}): "
                        f"Tread {t.get('tread_depth')}mm | {t.get('pressure')} PSI | "
                        f"{t.get('temperature')}°C | Age {t.get('age_years')}yr | "
                        f"{WEAR_MAP.get(int(t.get('wear_pattern',0)),'Even')} wear\n"
                        f"  → {p['condition']} | {p['failure_type']} | Health {p['health_score']}%\n")
            except Exception: pass

        system = (f"You are TyreAI, an expert tyre assistant in the TyreSense dashboard.\n"
                  f"Vehicle: {vehicle.get('model','Unknown')} {vehicle.get('year','')} "
                  f"| {vehicle.get('km','')} km\n\nCurrent tyre data:\n{ctx}\n"
                  f"Reply in 2–4 sentences. Be specific. Give one clear action. "
                  f"Use Indian context (km, ₹). Flag safety risks directly.")

        messages = [{'role':'system','content':system}]
        for m in history: messages.append({'role':m['role'],'content':m['content']})
        messages.append({'role':'user','content':message})

        r = requests.post(f"{ollama_url.rstrip('/')}/api/chat",
                          json={'model':ollama_model,'stream':False,'messages':messages},
                          timeout=60)
        r.raise_for_status()
        reply = r.json()['message']['content'].strip()
        return jsonify({'success':True,'reply':reply})

    except requests.exceptions.ConnectionError:
        return jsonify({'success':False,
                        'error':'Cannot reach Ollama. Run: ollama serve'}), 503
    except Exception as e:
        return jsonify({'success':False,'error':str(e)}), 400

if __name__ == '__main__':
    print("TyreSense backend → http://localhost:5000")
    print("Make sure you ran: python generate_dataset.py && python train.py")
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', debug=False, port=port)
