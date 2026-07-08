"""
model.py  —  Load models and expose predict()
"""
import os, pickle
import numpy as np

_dir = os.path.join(os.path.dirname(__file__), 'model')

def _load():
    try:
        with open(os.path.join(_dir,'condition_model.pkl'),'rb') as f: c = pickle.load(f)
        with open(os.path.join(_dir,'failure_model.pkl'),'rb')   as f: fl = pickle.load(f)
        with open(os.path.join(_dir,'meta.pkl'),'rb')            as f: m = pickle.load(f)
        return c, fl, m
    except FileNotFoundError:
        return None, None, None

_cond, _fail, _meta = _load()

def predict(tread_depth, pressure, temperature, age_years,
            wear_pattern, vibration, km_driven):
    if _cond is None:
        raise RuntimeError("Models not loaded. Run: python train.py")

    X = [[float(tread_depth), float(pressure), float(temperature),
          float(age_years), int(wear_pattern), float(vibration), float(km_driven)]]

    cond_code  = int(_cond.predict(X)[0])
    fail_code  = int(_fail.predict(X)[0])
    confidence = float(_cond.predict_proba(X)[0].max())

    # Health score — weighted sensor formula
    tread_s    = max(0, min(100, ((float(tread_depth)-1.6)/(8-1.6))*100))
    pressure_s = max(0, min(100, 100 - abs(float(pressure)-32)*4))
    temp_s     = max(0, min(100, 100 - max(0, float(temperature)-50)*2))
    age_s      = max(0, min(100, 100 - float(age_years)*12))
    health     = int(tread_s*0.40 + pressure_s*0.25 + temp_s*0.20 + age_s*0.15)

    return {
        'condition':      _meta['condition_labels'][cond_code],
        'condition_code': cond_code,
        'failure_type':   _meta['failure_labels'][fail_code],
        'failure_code':   fail_code,
        'confidence':     round(confidence*100, 1),
        'health_score':   health,
    }
