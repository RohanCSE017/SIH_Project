import pandas as pd
import numpy as np
import os
import joblib
from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.preprocessing import RobustScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import root_mean_squared_error, mean_absolute_error, r2_score, f1_score, roc_auc_score, confusion_matrix
import xgboost as xgb
import lightgbm as lgb
import warnings

warnings.filterwarnings('ignore')

def load_and_preprocess_data(filepath):
    df = pd.read_csv(filepath)
    
    # Feature Engineering (Interaction Features)
    # Using weekly_duty_hours to avoid division by zero
    df['sleep_to_duty_ratio'] = df['sleep_hours'] / (df['weekly_duty_hours'] / 7)
    df['hrv_to_rhr_ratio'] = df['hrv_sdnn_ms'] / df['resting_hr_bpm']
    
    # Define binary target for burnout classifier
    df['is_burnout'] = (df['burnout_prob'] >= 50).astype(int)
    
    return df

def create_preprocessor():
    numeric_features = [
        'sleep_hours', 'hrv_sdnn_ms', 'resting_hr_bpm', 'blood_pressure_systolic',
        'consecutive_shifts', 'weekly_duty_hours', 'phq9_score', 'gad7_score', 
        'pulse_check_tiredness', 'sleep_to_duty_ratio', 'hrv_to_rhr_ratio'
    ]
    categorical_features = ['shift_type', 'unit']
    
    # Use RobustScaler for biometrics which can have outliers
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', RobustScaler(), numeric_features),
            ('cat', OneHotEncoder(handle_unknown='ignore'), categorical_features)
        ])
    return preprocessor, numeric_features, categorical_features

def train_stress_model(X, y, preprocessor):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    print("Training XGBRegressor for stress_score with 5-Fold CV...")
    base_model = xgb.XGBRegressor(random_state=42)
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('regressor', base_model)])
    
    # Parameter grid for XGBRegressor
    param_grid = {
        'regressor__n_estimators': [100, 200],
        'regressor__learning_rate': [0.05, 0.1],
        'regressor__max_depth': [4, 6]
    }
    
    grid_search = GridSearchCV(pipeline, param_grid, cv=5, scoring='neg_root_mean_squared_error', n_jobs=-1)
    grid_search.fit(X_train, y_train)
    
    best_pipeline = grid_search.best_estimator_
    y_pred = best_pipeline.predict(X_test)
    
    rmse = root_mean_squared_error(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"Best Params for Stress Score: {grid_search.best_params_}")
    print(f"Stress Score Model - Test RMSE: {rmse:.2f}, MAE: {mae:.2f}, R2: {r2:.2f}")
    
    return best_pipeline

def train_risk_model(X, y, preprocessor):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print("Training LightGBMClassifier for risk_level with 5-Fold Stratified CV...")
    base_model = lgb.LGBMClassifier(random_state=42, n_jobs=-1)
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('classifier', base_model)])
    
    # Stratified K-Fold
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    
    # Parameter grid
    param_grid = {
        'classifier__n_estimators': [100, 200],
        'classifier__learning_rate': [0.05, 0.1],
        'classifier__num_leaves': [31, 50]
    }
    
    grid_search = GridSearchCV(pipeline, param_grid, cv=cv, scoring='f1_macro', n_jobs=-1)
    grid_search.fit(X_train, y_train)
    
    best_pipeline = grid_search.best_estimator_
    y_pred = best_pipeline.predict(X_test)
    y_pred_proba = best_pipeline.predict_proba(X_test)
    
    macro_f1 = f1_score(y_test, y_pred, average='macro')
    roc_auc = roc_auc_score(y_test, y_pred_proba, multi_class='ovr')
    cm = confusion_matrix(y_test, y_pred)
    
    print(f"Best Params for Risk Level: {grid_search.best_params_}")
    print(f"Risk Level Model - Test Macro F1: {macro_f1:.2f}, ROC-AUC: {roc_auc:.2f}")
    print("Confusion Matrix:\n", cm)
    
    return best_pipeline

def train_burnout_model(X, y, preprocessor):
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    print("Training Calibrated RandomForestClassifier for burnout_prob...")
    base_model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    
    # Wrap in Pipeline before calibrating if using Pipeline directly, 
    # but CalibratedClassifierCV expects the estimator. So we fit pipeline first or wrap it.
    pipeline = Pipeline(steps=[('preprocessor', preprocessor),
                               ('classifier', base_model)])
    
    calibrated_pipeline = CalibratedClassifierCV(estimator=pipeline, method='isotonic', cv=3)
    calibrated_pipeline.fit(X_train, y_train)
    
    y_pred_proba = calibrated_pipeline.predict_proba(X_test)[:, 1]
    roc_auc = roc_auc_score(y_test, y_pred_proba)
    print(f"Burnout Model - Test ROC-AUC: {roc_auc:.2f}")
    
    return calibrated_pipeline


if __name__ == "__main__":
    print("Loading data...")
    df = load_and_preprocess_data('data/personnel_welfare_dataset.csv')
    
    X = df.drop(columns=['stress_score', 'risk_level', 'burnout_prob', 'is_burnout'])
    preprocessor, num_feats, cat_feats = create_preprocessor()
    
    print("\n--- Training Stress Regressor ---")
    stress_pipeline = train_stress_model(X, df['stress_score'], preprocessor)
    
    print("\n--- Training Risk Classifier ---")
    risk_pipeline = train_risk_model(X, df['risk_level'], preprocessor)
    
    print("\n--- Training Burnout Calibrated Classifier ---")
    burnout_pipeline = train_burnout_model(X, df['is_burnout'], preprocessor)
    
    print("\n--- Exporting Artifacts ---")
    os.makedirs('backend/artifacts', exist_ok=True)
    joblib.dump(stress_pipeline, 'backend/artifacts/model_stress_regressor.joblib')
    joblib.dump(risk_pipeline, 'backend/artifacts/model_risk_classifier.joblib')
    joblib.dump(burnout_pipeline, 'backend/artifacts/model_burnout_classifier.joblib')
    joblib.dump(preprocessor, 'backend/artifacts/preprocessor.joblib')
    
    print("Models exported to backend/artifacts successfully.")
