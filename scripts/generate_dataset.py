import pandas as pd
import numpy as np
import os

def generate_dataset(num_records=20000, output_path='data/personnel_welfare_dataset.csv'):
    np.random.seed(42)
    
    # Independent Features
    sleep_hours = np.random.normal(6.5, 1.5, num_records).clip(2.0, 10.0)
    hrv_sdnn_ms = np.random.normal(50, 15, num_records).clip(10, 100)
    resting_hr_bpm = np.random.normal(70, 10, num_records).clip(45, 110)
    blood_pressure_systolic = np.random.normal(120, 10, num_records).clip(100, 160)
    consecutive_shifts = np.random.randint(1, 22, num_records)
    
    shift_types = ['Day Duty', 'Night Duty', 'Frontier Patrol']
    shift_probs = [0.5, 0.3, 0.2]
    shift_type = np.random.choice(shift_types, num_records, p=shift_probs)
    
    weekly_duty_hours = np.random.normal(55, 10, num_records).clip(35, 90)
    
    units = ['CRPF', 'BSF', 'CISF', 'State Task Force']
    unit = np.random.choice(units, num_records)
    
    phq9_score = np.random.randint(0, 28, num_records)
    gad7_score = np.random.randint(0, 22, num_records)
    pulse_check_tiredness = np.random.randint(0, 3, num_records)
    
    # Introduce correlations to make it realistic
    # People with high consecutive shifts tend to have less sleep and higher tiredness
    sleep_hours -= (consecutive_shifts / 21) * 2.0
    sleep_hours = sleep_hours.clip(2.0, 10.0)
    
    pulse_check_tiredness = np.where(sleep_hours < 5, 2, pulse_check_tiredness)
    hrv_sdnn_ms = np.where(phq9_score > 15, hrv_sdnn_ms - 15, hrv_sdnn_ms).clip(10, 100)
    
    # Generate Target: stress_score
    # Base stress
    stress = np.random.normal(20, 5, num_records)
    
    # Additive components
    stress += (10.0 - sleep_hours) * 1.5  
    stress += (100 - hrv_sdnn_ms) * 0.15 
    stress += (resting_hr_bpm - 45) * 0.1 
    stress += (consecutive_shifts) * 0.5 
    stress += (phq9_score) * 0.5 
    stress += (gad7_score) * 0.4
    stress += (pulse_check_tiredness) * 2
    
    # Shift type modifiers
    stress += np.where(shift_type == 'Night Duty', 10, 0)
    stress += np.where(shift_type == 'Frontier Patrol', 15, 0)
    
    # Normalize to 0-100 range
    stress = stress.clip(0, 100)
    
    # Create Risk Level based on stress score
    def get_risk_level(s):
        if s <= 45: return 'Low'
        elif s <= 65: return 'Moderate'
        elif s <= 80: return 'High'
        else: return 'Critical'
        
    risk_level = [get_risk_level(s) for s in stress]
    
    # Generate Burnout Probability (Sigmoid-like curve based on stress)
    burnout_prob = 100 / (1 + np.exp(-0.15 * (stress - 65)))
    burnout_prob = burnout_prob + np.random.normal(0, 3, num_records) # Add noise
    burnout_prob = burnout_prob.clip(0, 100)
    
    df = pd.DataFrame({
        'sleep_hours': np.round(sleep_hours, 1),
        'hrv_sdnn_ms': np.round(hrv_sdnn_ms, 1),
        'resting_hr_bpm': np.round(resting_hr_bpm, 1),
        'blood_pressure_systolic': np.round(blood_pressure_systolic, 1),
        'consecutive_shifts': consecutive_shifts,
        'shift_type': shift_type,
        'weekly_duty_hours': np.round(weekly_duty_hours, 1),
        'unit': unit,
        'phq9_score': phq9_score,
        'gad7_score': gad7_score,
        'pulse_check_tiredness': pulse_check_tiredness,
        'stress_score': np.round(stress, 1),
        'risk_level': risk_level,
        'burnout_prob': np.round(burnout_prob, 1)
    })
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"Dataset with {num_records} records generated at {output_path}")

if __name__ == "__main__":
    generate_dataset()
