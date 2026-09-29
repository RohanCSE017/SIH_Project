# SANKALP: ML Methodology & Compliance Framework

## 1. Clinical & Operational Foundations
The predictive algorithms driving the SANKALP triage engine are strictly grounded in validated military and clinical occupational health frameworks:

*   **PHQ-9 (Patient Health Questionnaire):** The standard metric utilized for baseline depressive triage. Our ML classifier correlates PHQ-9 sub-scores against real-time operational tempo. (Kroenke, K., Spitzer, R. L., & Williams, J. B., 2001. *The PHQ-9: validity of a brief depression severity measure.* Journal of General Internal Medicine).
*   **Aviation Fatigue Modeling:** Shift-work and sleep-deprivation multipliers are adapted from military aviation fatigue studies to penalize cognitive readiness when sleep-to-duty ratios drop below critical thresholds. (Caldwell, J. A., et al., 2009. *Fatigue countermeasures in aviation.* Aviation, Space, and Environmental Medicine).
*   **HRV & Sympathetic Tone:** Heart Rate Variability (SDNN) dropping alongside elevated Resting Heart Rate (RHR) acts as a primary physiological marker for acute operational burnout and autonomic nervous system dysregulation.

## 2. Model Architecture & Data Synthesization
Due to strict data privacy constraints and the air-gapped nature of frontier deployments, this specific instance of SANKALP utilizes **synthetic datasets** seeded via deterministic generation scripts (`generate_synthetic_dataset.py`). 

*   **Algorithm:** LightGBM & Scikit-Learn ensemble.
*   **Validation:** 5-Fold Stratified Cross-Validation on the synthetic set (Random Seed: 42).
*   **Target Metric:** We optimize strictly for **High/Critical Recall (Sensitivity) > 90%**, rather than raw accuracy. In military triage, a False Positive (sending an officer for extra rest) is operationally acceptable; a False Negative (missing a critical breakdown) is catastrophic. Our False Negative Rate target is strictly capped below 4.1%.

## 3. Human-in-the-Loop & DPDP Governance
**This system is explicitly a Decision Support Tool.**
It does not diagnose medical conditions. All "Critical Risk" flags act solely as prioritization alerts for human Medical Officers. Output metrics are firewalled via RBAC, ensuring commanding officers cannot view physiological raw data, protecting personnel from stigma while remaining fully compliant with India's DPDP Act (2023).
