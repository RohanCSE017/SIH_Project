# SANKALP Diagnostic Methodology & Validation Plan

## 1. Underlying Frameworks & Literature
The SANKALP Predictive Personnel Stress and Welfare Monitoring System builds upon established military and clinical frameworks for fatigue and risk scoring:

1. **PHQ-9 (Patient Health Questionnaire-9)**: Used for baselining mental welfare and detecting severe psychological exhaustion.
2. **Caldwell et al. (Military Aviation Fatigue)**: Establishes the relationship between consecutive duty hours, circadian rhythm disruptions (night shifts), and acute cognitive fatigue.
3. **Heart Rate Variability (HRV - SDNN)**: A well-documented biometric marker for physiological stress. The system relies on the ratio of HRV to Resting Heart Rate (RHR) as a leading indicator of burnout probability.

## 2. Model Training Protocol
- **Data Source**: The model is currently trained on a purely **synthetic dataset** generated to mimic real-world distribution of uniformed forces telemetry.
- **Classification Engine**: A LightGBM Classifier ensemble utilizing stratified k-fold cross-validation.
- **Random Seed**: Fixed to `seed=42` to ensure deterministic, reproducible training pipelines across edge nodes.

## 3. Strict Scope & Usage Guidelines (Commanding Officers)
**THIS IS A NON-DIAGNOSTIC WELFARE DECISION-SUPPORT TOOL.**
- Predictions (Low, Moderate, High, Critical) are solely meant to trigger proactive welfare interventions (e.g., Mandatory Rest, Shift Adjustment, Clinical Referrals).
- Output from SANKALP **MUST NEVER** be used for disciplinary actions or career progression decisions.
- SANKALP operates independently of official HR and medical service records.

## 4. Future Validation Plan
Before active deployment on live personnel:
1. **Pilot Phase**: Validate predictions against real biometric telemetry with a small, informed volunteer battalion (N=100) under the supervision of a licensed Unit Medical Officer.
2. **Calibration**: Adjust the model thresholds to reduce False Negative Rates below 2.0% to ensure no critical personnel slip through the net.
