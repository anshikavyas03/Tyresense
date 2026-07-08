"""
train.py
Trains two Random Forest classifiers and saves them.
  python train.py
"""
import os, pickle
import pandas as pd
import numpy as np
from sklearn.ensemble        import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics         import classification_report, accuracy_score
from imblearn.over_sampling  import SMOTE

FEATURES = ['tread_depth','pressure','temperature','age_years',
            'wear_pattern','vibration','km_driven']

CONDITION_LABELS = {0:'Safe', 1:'Warning', 2:'Replace'}
FAILURE_LABELS   = {0:'None', 1:'Tyre Wear', 2:'Pressure Issue',
                    3:'Overheating', 4:'Age Degradation'}

def train():
    csv = os.path.join(os.path.dirname(__file__), '..', 'dataset', 'tyre_data.csv')
    if not os.path.exists(csv):
        print("Dataset not found. Run: python generate_dataset.py")
        return

    df = pd.read_csv(csv)
    X  = df[FEATURES].values
    model_dir = os.path.join(os.path.dirname(__file__), 'model')
    os.makedirs(model_dir, exist_ok=True)

    # ── Condition classifier ─────────────────────────
    print("\n── Condition classifier (Safe / Warning / Replace) ──")
    y = df['condition'].values
    Xr, yr = SMOTE(random_state=42).fit_resample(X, y)
    Xtr, Xte, ytr, yte = train_test_split(Xr, yr, test_size=0.2, random_state=42)
    clf1 = RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1)
    clf1.fit(Xtr, ytr)
    ypred = clf1.predict(Xte)
    print(f"Accuracy: {accuracy_score(yte, ypred)*100:.1f}%")
    print(classification_report(yte, ypred,
          target_names=[CONDITION_LABELS[i] for i in range(3)]))

    # ── Failure type classifier ──────────────────────
    print("\n── Failure type classifier ──")
    y2 = df['failure_type'].values
    Xr2, yr2 = SMOTE(random_state=42).fit_resample(X, y2)
    Xtr2, Xte2, ytr2, yte2 = train_test_split(Xr2, yr2, test_size=0.2, random_state=42)
    clf2 = RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1)
    clf2.fit(Xtr2, ytr2)
    ypred2 = clf2.predict(Xte2)
    print(f"Accuracy: {accuracy_score(yte2, ypred2)*100:.1f}%")
    print(classification_report(yte2, ypred2,
          target_names=[FAILURE_LABELS[i] for i in range(5)]))

    # ── Save ─────────────────────────────────────────
    with open(os.path.join(model_dir,'condition_model.pkl'),'wb') as f: pickle.dump(clf1,f)
    with open(os.path.join(model_dir,'failure_model.pkl'),'wb')   as f: pickle.dump(clf2,f)
    with open(os.path.join(model_dir,'meta.pkl'),'wb') as f:
        pickle.dump({'features':FEATURES,
                     'condition_labels':CONDITION_LABELS,
                     'failure_labels':FAILURE_LABELS}, f)
    print("\n✓ Models saved to backend/model/")

if __name__ == '__main__':
    train()
