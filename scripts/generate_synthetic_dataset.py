import pandas as pd
import numpy as np
import os

# Set random seed for reproducibility
np.random.seed(42)

NUM_RECORDS = 20000

def generate_synthetic_data(num_records):
    # Physiological
    sleep_hours = np.random.uniform(2.0, 10.0, num_records)
    hrv_sdnn_ms = np.random.uniform(10, 100, num_records)
    resting_hr_bpm = np.random.uniform(45, 110, num_records)
    blood_pressure_systolic = np.random.uniform(100, 160, num_records)

    # Operational & Shift
    consecutive_shifts = np.random.randint(1, 22, num_records)
    shift_types = ['Day Duty', 'Night Duty', 'Frontier Patrol']
    shift_type = np.random.choice(shift_types, num_records)
    weekly_duty_hours = np.random.uniform(35, 90, num_records)
    units = ['CRPF', 'BSF', 'CISF', 'State Task Force']
    unit = np.random.choice(units, num_records)

    # Psychological
    phq9_score = np.random.randint(0, 28, num_records)
    gad7_score = np.random.randint(0, 22, num_records)
    pulse_check_tiredness = np.random.choice([0, 1, 2], num_records)

    df = pd.DataFrame({
        'sleep_hours': sleep_hours,
        'hrv_sdnn_ms': hrv_sdnn_ms,
        'resting_hr_bpm': resting_hr_bpm,
        'blood_pressure_systolic': blood_pressure_systolic,
        'consecutive_shifts': consecutive_shifts,
        'shift_type': shift_type,
        'weekly_duty_hours': weekly_duty_hours,
        'unit': unit,
        'phq9_score': phq9_score,
        'gad7_score': gad7_score,
        'pulse_check_tiredness': pulse_check_tiredness
    })

    # Non-linear target generation
    # Normalize some features for calculation
    sleep_norm = (10.0 - sleep_hours) / 8.0 # High sleep debt = closer to 1
    hrv_norm = (100 - hrv_sdnn_ms) / 90.0 # Low HRV = closer to 1
    shift_penalty = np.where(df['shift_type'] == 'Frontier Patrol', 1.2, 
                             np.where(df['shift_type'] == 'Night Duty', 1.1, 1.0))
    consecutive_penalty = (consecutive_shifts / 21.0)
    duty_norm = (weekly_duty_hours - 35) / 55.0
    psych_norm = ((phq9_score / 27.0) + (gad7_score / 21.0) + (pulse_check_tiredness / 2.0)) / 3.0

    # Base stress formula (non-linear combinations)
    base_stress = (
        (sleep_norm ** 1.5) * 30 +
        (hrv_norm ** 1.2) * 20 +
        (psych_norm ** 2) * 25 +
        (duty_norm * consecutive_penalty * shift_penalty) * 25
    )
    
    # Add noise
    stress_score = base_stress + np.random.normal(0, 5, num_records)
    stress_score = np.clip(stress_score, 0, 100)
    df['stress_score'] = stress_score

    # Determine risk_level
    conditions = [
        (df['stress_score'] < 30),
        (df['stress_score'] >= 30) & (df['stress_score'] < 60),
        (df['stress_score'] >= 60) & (df['stress_score'] < 80),
        (df['stress_score'] >= 80)
    ]
    choices = ['Low', 'Moderate', 'High', 'Critical']
    df['risk_level'] = np.select(conditions, choices, default='Moderate')

    # Burnout prob calculation (more heavily influenced by chronic factors: consecutive shifts, sleep debt over time, psych)
    burnout_base = (
        (sleep_norm ** 2) * 40 +
        (consecutive_penalty ** 1.5) * 30 +
        (psych_norm ** 1.5) * 30
    )
    burnout_prob = burnout_base + np.random.normal(0, 8, num_records)
    burnout_prob = np.clip(burnout_prob, 0, 100)
    df['burnout_prob'] = burnout_prob

    return df

if __name__ == "__main__":
    print(f"Generating {NUM_RECORDS} synthetic records...")
    dataset = generate_synthetic_data(NUM_RECORDS)
    
    os.makedirs('data', exist_ok=True)
    dataset.to_csv('data/personnel_welfare_dataset.csv', index=False)
    print("Dataset successfully saved to data/personnel_welfare_dataset.csv")
    print(dataset.head())
    print(dataset.describe())
