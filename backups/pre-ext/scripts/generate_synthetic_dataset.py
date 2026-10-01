import pandas as pd
import numpy as np
import os
import random

# Set random seed for reproducibility
np.random.seed(42)
random.seed(42)

NUM_RECORDS = 5000

def generate_synthetic_data(num_records):
    # IDs
    personnel_ids = [f"PX-{1000 + i}" for i in range(num_records)]
    
    # 1. Physiological Stream
    sleep_hours = np.random.uniform(2.0, 10.0, num_records)
    hrv_sdnn_ms = np.random.uniform(10, 100, num_records)
    resting_hr_bpm = np.random.uniform(45, 110, num_records)
    
    # 2. Operational Stream
    consecutive_shifts = np.random.randint(1, 22, num_records)
    night_patrols = np.random.randint(0, 14, num_records)
    days_since_leave = np.random.randint(0, 365, num_records)
    post_leave_window = (days_since_leave <= 14).astype(int)
    altitude_m = np.random.choice([0, 1000, 3000, 5000], num_records, p=[0.5, 0.3, 0.15, 0.05])
    temperature_c = np.random.uniform(-20, 45, num_records)
    workload_index = np.random.uniform(0, 10, num_records)
    units = ['104 Bn CRPF', '78 Bn BSF', '42 Bn CISF', '12 Bn State Special Task Force']
    unit = np.random.choice(units, num_records)
    
    # 3. Welfare/Grievance Stream
    checkin_scores = np.random.randint(0, 40, num_records) # PSS-10 style score
    peer_support_index = np.random.uniform(0, 10, num_records) # 0 = isolated, 10 = supported
    family_contact_gap_days = np.random.randint(0, 60, num_records)
    
    df = pd.DataFrame({
        'personnel_id': personnel_ids,
        'unit': unit,
        'sleep_hours': sleep_hours,
        'hrv_sdnn_ms': hrv_sdnn_ms,
        'resting_hr_bpm': resting_hr_bpm,
        'consecutive_shifts': consecutive_shifts,
        'night_patrols': night_patrols,
        'days_since_leave': days_since_leave,
        'post_leave_window': post_leave_window,
        'altitude_m': altitude_m,
        'temperature_c': temperature_c,
        'workload_index': workload_index,
        'checkin_scores': checkin_scores,
        'peer_support_index': peer_support_index,
        'family_contact_gap_days': family_contact_gap_days
    })

    # Normalized features for calculating the target (Stress Score)
    sleep_norm = (10.0 - sleep_hours) / 8.0 
    hrv_norm = (100 - hrv_sdnn_ms) / 90.0 
    
    oper_norm = (consecutive_shifts / 21.0) * 0.4 + (night_patrols / 14.0) * 0.3 + (workload_index / 10.0) * 0.3
    leave_strain = np.where(days_since_leave > 180, (days_since_leave - 180)/185.0, 0)
    
    welfare_norm = (checkin_scores / 40.0) * 0.6 + ((10 - peer_support_index) / 10.0) * 0.2 + (np.clip(family_contact_gap_days, 0, 30) / 30.0) * 0.2

    # Three-stream fusion
    physio_score = (sleep_norm * 0.5 + hrv_norm * 0.5) * 100
    oper_score = (oper_norm * 0.7 + leave_strain * 0.3) * 100
    welfare_score = welfare_norm * 100
    
    # Add noise for realism
    base_stress = (physio_score * 0.4 + oper_score * 0.3 + welfare_score * 0.3) + np.random.normal(0, 5, num_records)
    stress_score = np.clip(base_stress, 0, 100)
    
    df['stress_score'] = stress_score
    df['physio_score'] = np.clip(physio_score, 0, 100)
    df['oper_score'] = np.clip(oper_score, 0, 100)
    df['welfare_score'] = np.clip(welfare_score, 0, 100)

    # Risk Levels (Low, Moderate, High, Critical)
    # Using thresholds to ensure realistic distribution: ~5% Critical, ~10% High, ~35% Mod, ~50% Low
    # We will use quantiles to strictly enforce this in the synthetic data to match instructions.
    quantiles = np.quantile(stress_score, [0.50, 0.85, 0.95])
    
    conditions = [
        (df['stress_score'] < quantiles[0]),
        (df['stress_score'] >= quantiles[0]) & (df['stress_score'] < quantiles[1]),
        (df['stress_score'] >= quantiles[1]) & (df['stress_score'] < quantiles[2]),
        (df['stress_score'] >= quantiles[2])
    ]
    choices = ['Low', 'Moderate', 'High', 'Critical']
    df['risk_level'] = np.select(conditions, choices, default='Low')
    
    # Calculate burnout_prob
    burnout_prob = (stress_score * 0.6 + oper_score * 0.4) + np.random.normal(0, 5, num_records)
    df['burnout_prob'] = np.clip(burnout_prob, 0, 100)

    return df

if __name__ == "__main__":
    print(f"Generating {NUM_RECORDS} synthetic records...")
    dataset = generate_synthetic_data(NUM_RECORDS)
    
    os.makedirs('data', exist_ok=True)
    dataset.to_csv('data/personnel_welfare_dataset.csv', index=False)
    print("Dataset successfully saved to data/personnel_welfare_dataset.csv")
    print(dataset['risk_level'].value_counts(normalize=True))
