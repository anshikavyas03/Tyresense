"""
generate_dataset.py
Run once to create the training dataset.
  python generate_dataset.py
"""
import pandas as pd
import numpy as np
import os

np.random.seed(42)
N = 2000

def generate():
    tread        = np.random.uniform(1.0, 8.0, N)
    pressure     = np.random.uniform(20, 45, N)
    temperature  = np.random.uniform(20, 90, N)
    age_years    = np.random.uniform(0, 10, N)
    wear_pattern = np.random.randint(0, 4, N)   # 0=even 1=centre 2=edge 3=patchy
    vibration    = np.random.uniform(0, 10, N)
    km_driven    = np.random.uniform(0, 80000, N)

    failure_type = np.zeros(N, dtype=int)
    condition    = np.zeros(N, dtype=int)        # 0=safe 1=warning 2=replace

    for i in range(N):
        issues = []
        if tread[i] < 3.0:
            issues.append(1)
        if pressure[i] < 26 or pressure[i] > 40:
            issues.append(2)
        if temperature[i] > 75:
            issues.append(3)
        if age_years[i] > 5:
            issues.append(4)

        if len(issues) == 0:
            condition[i] = 0; failure_type[i] = 0
        elif tread[i] < 1.6 or (age_years[i] > 7 and tread[i] < 3):
            condition[i] = 2; failure_type[i] = issues[0]
        else:
            condition[i] = 1; failure_type[i] = issues[0]

    df = pd.DataFrame({
        'tread_depth':  np.round(tread, 2),
        'pressure':     np.round(pressure, 1),
        'temperature':  np.round(temperature, 1),
        'age_years':    np.round(age_years, 1),
        'wear_pattern': wear_pattern,
        'vibration':    np.round(vibration, 2),
        'km_driven':    np.round(km_driven, 0).astype(int),
        'failure_type': failure_type,
        'condition':    condition,
    })

    out = os.path.join(os.path.dirname(__file__), '..', 'dataset', 'tyre_data.csv')
    df.to_csv(out, index=False)
    print(f"✓ Dataset saved → {out}  ({N} rows)")
    print(f"  Condition distribution:\n{df['condition'].value_counts().to_string()}")

if __name__ == '__main__':
    generate()
