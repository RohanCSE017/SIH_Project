import pandas as pd
import numpy as np
import os
import joblib
import json
from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.preprocessing import RobustScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import root_mean_squared_error, mean_absolute_error, r2_score, f1_score, roc_auc_score, confusion_matrix, classification_report
import xgboost as xgb
import lightgbm as lgb
import warnings

warnings.filterwarnings('ignore')

def load_and_preprocess_data(filepath):
    df = pd.read_csv(filepath)
    df['sleep_to_duty_ratio'] = df['sleep_hours'] / (df['weekly_duty_hours'] / 7)
    df['hrv_to_rhr_ratio'] = df['hrv_sdnn_ms'] / df['resting_hr_bpm']
    df['is_burnout'] = (df['burnout_prob'] >= 50).astype(int)
    return df

def create_preprocessor():
    numeric_features = [
        'sleep_hours', 'hrv_sdnn_ms', 'resting_hr_bpm', 'blood_pressure_systolic',
        'consecutive_shifts', 'weekly_duty_hours', 'phq9_score', 'gad7_score', 
        'pulse_check_tiredness', 'sleep_to_duty_ratio', 'hrv_to_rhr_ratio'
    ]
    categorical_features = ['shift_type', 'unit']
    
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', RobustScaler(), numeric_features),
            ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
        ])
    return preprocessor, numeric_features, categorical_features

def train_stress_model(X, y, preprocessor):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    base_model = xgb.XGBRegressor(random_state=42)
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('regressor', base_model)])
    param_grid = {
        'regressor__n_estimators': [100, 200],
        'regressor__learning_rate': [0.05, 0.1],
        'regressor__max_depth': [4, 6]
    }
    grid_search = GridSearchCV(pipeline, param_grid, cv=5, scoring='neg_root_mean_squared_error', n_jobs=-1)
    grid_search.fit(X_train, y_train)
    return grid_search.best_estimator_

def train_risk_model(X, y, preprocessor, num_feats, cat_feats):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    base_model = lgb.LGBMClassifier(random_state=42, n_jobs=-1)
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('classifier', base_model)])
    
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    param_grid = {
        'classifier__n_estimators': [100],
        'classifier__learning_rate': [0.1],
        'classifier__num_leaves': [31]
    }
    grid_search = GridSearchCV(pipeline, param_grid, cv=cv, scoring='f1_macro', n_jobs=-1)
    grid_search.fit(X_train, y_train)
    
    best_pipeline = grid_search.best_estimator_
    y_pred = best_pipeline.predict(X_test)
    
    # Generate Metrics
    report = classification_report(y_test, y_pred, output_dict=True)
    labels = np.unique(y_test)
    cm = confusion_matrix(y_test, y_pred, labels=labels)
    
    # Calculate High+Critical Sensitivity
    # Identify indices for High and Critical
    hc_indices = [i for i, label in enumerate(labels) if label in ['High', 'Critical']]
    not_hc_indices = [i for i, label in enumerate(labels) if label not in ['High', 'Critical']]
    
    true_hc = 0
    true_hc_pred_hc = 0
    for i, true_label in enumerate(y_test):
        if true_label in ['High', 'Critical']:
            true_hc += 1
            if y_pred[i] in ['High', 'Critical']:
                true_hc_pred_hc += 1
                
    high_critical_recall = true_hc_pred_hc / true_hc if true_hc > 0 else 0
    false_negative_rate = 1 - high_critical_recall
    
    # Feature Importances
    classifier = best_pipeline.named_steps['classifier']
    importances = classifier.feature_importances_
    
    # Get feature names from preprocessor
    fitted_preprocessor = best_pipeline.named_steps['preprocessor']
    cat_encoder = fitted_preprocessor.named_transformers_['cat']
    cat_feature_names = cat_encoder.get_feature_names_out(cat_feats).tolist()
    feature_names = num_feats + cat_feature_names
    
    feat_importances = [{"feature": fn, "importance": float(imp)} for fn, imp in zip(feature_names, importances)]
    feat_importances.sort(key=lambda x: x['importance'], reverse=True)
    
    metrics = {
        "timestamp": pd.Timestamp.now().isoformat(),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "high_critical_sensitivity": float(high_critical_recall),
        "false_negative_rate": float(false_negative_rate),
        "target_sensitivity": ">=90%",
        "classification_report": report,
        "confusion_matrix": cm.tolist(),
        "cm_labels": labels.tolist(),
        "feature_importances": feat_importances[:10]
    }
    
    os.makedirs('backend/artifacts', exist_ok=True)
    with open('backend/artifacts/model_metrics.json', 'w') as f:
        json.dump(metrics, f, indent=4)
        
    return best_pipeline

def train_burnout_model(X, y, preprocessor):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    base_model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('classifier', base_model)])
    calibrated_pipeline = CalibratedClassifierCV(estimator=pipeline, method='isotonic', cv=3)
    calibrated_pipeline.fit(X_train, y_train)
    return calibrated_pipeline

if __name__ == "__main__":
    df = load_and_preprocess_data('data/personnel_welfare_dataset.csv')
    X = df.drop(columns=['stress_score', 'risk_level', 'burnout_prob', 'is_burnout'])
    preprocessor, num_feats, cat_feats = create_preprocessor()
    
    stress_pipeline = train_stress_model(X, df['stress_score'], preprocessor)
    risk_pipeline = train_risk_model(X, df['risk_level'], preprocessor, num_feats, cat_feats)
    burnout_pipeline = train_burnout_model(X, df['is_burnout'], preprocessor)
    
    joblib.dump(stress_pipeline, 'backend/artifacts/model_stress_regressor.joblib')
    joblib.dump(risk_pipeline, 'backend/artifacts/model_risk_classifier.joblib')
    joblib.dump(burnout_pipeline, 'backend/artifacts/model_burnout_classifier.joblib')
    joblib.dump(preprocessor, 'backend/artifacts/preprocessor.joblib')
