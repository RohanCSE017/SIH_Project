import pandas as pd
import numpy as np
import os
import json
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import classification_report, confusion_matrix

def train_and_export():
    df = pd.read_csv('data/personnel_welfare_dataset.csv')
    
    # Features
    features = [
        'sleep_hours', 'hrv_sdnn_ms', 'resting_hr_bpm', 
        'consecutive_shifts', 'night_patrols', 'days_since_leave',
        'altitude_m', 'temperature_c', 'workload_index',
        'checkin_scores', 'peer_support_index', 'family_contact_gap_days'
    ]
    
    X = df[features]
    y_class = df['risk_level']
    y_stress = df['stress_score']
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    X_train, X_test, y_train, y_test = train_test_split(X_scaled, y_class, test_size=0.2, random_state=42, stratify=y_class)
    
    # Train Logistic Regression
    clf = LogisticRegression(max_iter=1000, multi_class='multinomial')
    clf.fit(X_train, y_train)
    
    y_pred = clf.predict(X_test)
    report = classification_report(y_test, y_pred, output_dict=True)
    labels = np.unique(y_test)
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    
    # High + Critical Sensitivity
    true_hc = sum((y_test == 'High') | (y_test == 'Critical'))
    true_hc_pred_hc = sum(((y_test == 'High') | (y_test == 'Critical')) & ((y_pred == 'High') | (y_pred == 'Critical')))
    hc_sensitivity = true_hc_pred_hc / true_hc if true_hc > 0 else 0
    
    # Feature Importances (sum of absolute weights across classes)
    importances = np.mean(np.abs(clf.coef_), axis=0)
    feat_importances = [{"feature": fn, "importance": float(imp)} for fn, imp in zip(features, importances)]
    feat_importances.sort(key=lambda x: x['importance'], reverse=True)
    
    metrics = {
        "timestamp": pd.Timestamp.now().isoformat(),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "high_critical_sensitivity": float(hc_sensitivity),
        "false_negative_rate": 1.0 - float(hc_sensitivity),
        "target_sensitivity": ">=90%",
        "classification_report": report,
        "confusion_matrix": cm.tolist(),
        "cm_labels": labels.tolist(),
        "feature_importances": feat_importances[:10]
    }
    
    os.makedirs('backend/artifacts', exist_ok=True)
    with open('backend/artifacts/model_metrics.json', 'w') as f:
        json.dump(metrics, f, indent=4)
        
    # Export for Frontend Inference
    # For logistic regression: z = X * coef.T + intercept
    frontend_model = {
        "features": features,
        "classes": clf.classes_.tolist(),
        "coef": clf.coef_.tolist(),
        "intercept": clf.intercept_.tolist(),
        "scaler_mean": scaler.mean_.tolist(),
        "scaler_scale": scaler.scale_.tolist()
    }
    
    # Also train a simple Ridge for stress score regression
    reg = Ridge()
    reg.fit(X_train, y_stress.iloc[y_train.index]) # Actually use original indices
    
    frontend_model["reg_coef"] = reg.coef_.tolist()
    frontend_model["reg_intercept"] = reg.intercept_.tolist()
    
    os.makedirs('frontend/public', exist_ok=True)
    with open('frontend/public/model_weights.json', 'w') as f:
        json.dump(frontend_model, f, indent=4)
    print("Exported models for frontend.")

if __name__ == "__main__":
    train_and_export()
