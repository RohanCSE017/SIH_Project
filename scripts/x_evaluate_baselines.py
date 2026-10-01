import pandas as pd
import numpy as np
import json
import os
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import recall_score, precision_recall_curve, auc, roc_auc_score, confusion_matrix

def compute_metrics(X_train, X_test, y_train, y_test):
    clf = LogisticRegression(max_iter=1000, multi_class='multinomial')
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)
    y_prob = clf.predict_proba(X_test)
    
    # We treat 'Critical' and 'High' as the positive class for these binary metrics
    # y_test and y_pred need to be binarized
    y_test_bin = np.isin(y_test, ['High', 'Critical']).astype(int)
    y_pred_bin = np.isin(y_pred, ['High', 'Critical']).astype(int)
    
    # Probability of being in High or Critical (sum of their probas)
    classes = clf.classes_.tolist()
    high_crit_indices = [i for i, c in enumerate(classes) if c in ['High', 'Critical']]
    y_prob_bin = y_prob[:, high_crit_indices].sum(axis=1) if len(high_crit_indices) > 0 else np.zeros(len(y_test))
    
    tn, fp, fn, tp = confusion_matrix(y_test_bin, y_pred_bin).ravel() if len(np.unique(y_test_bin)) == 2 else (0,0,0,0)
    
    sensitivity = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0.0
    
    precision, recall, _ = precision_recall_curve(y_test_bin, y_prob_bin)
    pr_auc = auc(recall, precision) if len(np.unique(y_test_bin)) == 2 else 0.0
    
    roc_auc = roc_auc_score(y_test_bin, y_prob_bin) if len(np.unique(y_test_bin)) == 2 else 0.0
    
    return {
        "sensitivity": round(sensitivity * 100, 1),
        "specificity": round(specificity * 100, 1),
        "pr_auc": round(pr_auc, 3),
        "auroc": round(roc_auc, 3)
    }

def main():
    print("Evaluating baselines...")
    df = pd.read_csv('data/personnel_welfare_dataset.csv')
    
    feature_sets = {
        "duty_only": ['consecutive_shifts', 'night_patrols', 'days_since_leave', 'altitude_m', 'temperature_c', 'workload_index'],
        "self_report_only": ['checkin_scores', 'peer_support_index', 'family_contact_gap_days'],
        "physiology_only": ['sleep_hours', 'hrv_sdnn_ms', 'resting_hr_bpm'],
        "fused_model": [
            'sleep_hours', 'hrv_sdnn_ms', 'resting_hr_bpm', 
            'consecutive_shifts', 'night_patrols', 'days_since_leave',
            'altitude_m', 'temperature_c', 'workload_index',
            'checkin_scores', 'peer_support_index', 'family_contact_gap_days'
        ]
    }
    
    y = df['risk_level']
    
    results = []
    
    for name, features in feature_sets.items():
        X = df[features]
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        
        X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42, stratify=y)
        metrics = compute_metrics(X_train, X_test, y_train, y_test)
        
        results.append({
            "model": name.replace('_', ' ').title(),
            **metrics
        })
        
    out_path = 'frontend/public/x_model_evidence.json'
    with open(out_path, 'w') as f:
        json.dump(results, f, indent=4)
        
    print(f"Results written to {out_path}")

if __name__ == "__main__":
    main()
