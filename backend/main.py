from fastapi import FastAPI, HTTPException, status, BackgroundTasks, Header
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from pydantic import BaseModel
import smtplib
from email.mime.text import MIMEText
import os
import random
import string
from dotenv import load_dotenv
import pandas as pd
import joblib

load_dotenv()

# ============================================================
# APPLICATION
# ============================================================

app = FastAPI(
    title="WelfareAI Backend",
    description="AI-Based Predictive Personnel Welfare System",
    version="1.0.0"
)


# ============================================================
# CORS
# ============================================================
# Allows our React frontend to communicate with FastAPI
# during development.

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "*"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# DEMO DATA
# ============================================================

personnel = [
    {
        "id": "P001",
        "name": "Officer A",
        "unit": "Unit Alpha",
        "skills": ["Recon", "Leadership"],
        "risk_score": 7.4,
        "risk_level": "High",
        "status": "Restricted",
        "available": False
    },
    {
        "id": "P002",
        "name": "Officer B",
        "unit": "Unit Alpha",
        "skills": ["Recon", "Medical", "Communication"],
        "risk_score": 3.2,
        "risk_level": "Low",
        "status": "Deployable",
        "available": True
    },
    {
        "id": "P003",
        "name": "Officer C",
        "unit": "Unit Beta",
        "skills": ["Communication", "Drone"],
        "risk_score": 5.8,
        "risk_level": "Moderate",
        "status": "Standby",
        "available": True
    },
    {
        "id": "P004",
        "name": "Officer D",
        "unit": "Unit Beta",
        "skills": ["Recon", "Medical", "Leadership"],
        "risk_score": 3.8,
        "risk_level": "Low",
        "status": "Deployable",
        "available": True
    }
]


missions = [
    {
        "id": "M001",
        "name": "Operation Alpha",
        "objective": "Reconnaissance",
        "intensity": "High",
        "status": "Active",
        "required_skills": ["Recon", "Communication"],
        "personnel_required": 3
    },
    {
        "id": "M002",
        "name": "Operation Beta",
        "objective": "Area Monitoring",
        "intensity": "Moderate",
        "status": "Planning",
        "required_skills": ["Drone", "Communication"],
        "personnel_required": 2
    }
]


audit_logs = []

access_requests_db = []
approved_personnel_credentials = {
    "shubhadas": "70009"
}

# ============================================================
# AUTHENTICATION MOCK DATA
# ============================================================

admin_users = {
    "rohankum": {
        "id": "rohankum",
        "name": "Admin 1",
        "role": "developer",
        "personal_code": "70017"
    },
    "iteshkum": {
        "id": "iteshkum",
        "name": "Admin 2",
        "role": "managing_agent",
        "personal_code": "70025"
    }
}

class LoginRequest(BaseModel):
    user_id: str
    personal_code: str

class AccessRequest(BaseModel):
    name: str
    rank: str
    unit: str

class BiometricsPayload(BaseModel):
    sleepHours: float
    hrvMs: float
    rhr: float
    bloodPressureSystolic: float
    consecutiveShifts: int
    shift: str
    weeklyDutyHours: float
    unit: str
    phq9Score: float
    gad7Score: float
    pulseCheckTiredness: int


# ============================================================
# HELPER
# ============================================================

def create_audit(action, user="SYSTEM"):
    audit_logs.append({
        "timestamp": datetime.now().isoformat(),
        "user": user,
        "action": action
    })


# ============================================================
# AUTHENTICATION ENDPOINTS
# ============================================================

@app.post("/api/auth/login")
def login(req: LoginRequest):
    # 1. Check if user is an Admin (Developer / Managing Agent)
    if req.user_id in admin_users:
        user = admin_users[req.user_id]
        if user["personal_code"] == req.personal_code:
            create_audit(f"Admin login successful for {req.user_id}", user=req.user_id)
            return {
                "message": "Login successful",
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "role": user["role"]
                }
            }
        else:
            create_audit(f"Failed admin login attempt for {req.user_id}", user=req.user_id)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid personal code")

    # 2. Check if user is Personnel
    if req.user_id in approved_personnel_credentials:
        if req.personal_code == approved_personnel_credentials[req.user_id]:
            create_audit(f"Personnel login successful for {req.user_id}", user=req.user_id)
            return {
                "message": "Login successful",
                "user": {
                    "id": req.user_id,
                    "name": req.user_id,
                    "role": "personnel"
                }
            }
        else:
            create_audit(f"Failed personnel login attempt for {req.user_id}", user=req.user_id)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid personal code")
    
    # 3. User not found
    create_audit(f"Failed login attempt for unknown user {req.user_id}", user="UNKNOWN")
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")


@app.post("/api/auth/request-access")
def request_access(req: AccessRequest, background_tasks: BackgroundTasks):
    admin_email = "kumarrohan2081@gmail.com"
    request_id = f"REQ{len(access_requests_db) + 1:03d}"
    access_requests_db.append({
        "id": request_id,
        "name": req.name,
        "rank": req.rank,
        "unit": req.unit,
        "status": "pending",
        "timestamp": datetime.now().isoformat()
    })

    sender_email = os.environ.get("GMAIL_USER")
    sender_password = os.environ.get("GMAIL_PASSWORD")
    
    def send_email():
        if not sender_email or not sender_password:
            print(f"MOCK EMAIL: New access request {request_id} from {req.name} ({req.rank}, {req.unit}) to {admin_email}")
            return
            
        try:
            msg = MIMEText(f"New User Access Request for SANKALP System:\n\nID: {request_id}\nName: {req.name}\nRank: {req.rank}\nUnit: {req.unit}\n\nPlease login to the dashboard to generate a verification code for this user.")
            msg['Subject'] = f'SANKALP System - New Access Request: {req.name}'
            msg['From'] = sender_email
            msg['To'] = admin_email
            
            server = smtplib.SMTP_SSL('smtp.gmail.com', 465)
            server.login(sender_email, sender_password)
            server.send_message(msg)
            server.quit()
            print(f"Successfully sent access request email to {admin_email}")
        except Exception as e:
            print(f"Failed to send email: {e}")

    background_tasks.add_task(send_email)
    return {"message": "Request submitted successfully", "request_id": request_id}

@app.get("/api/auth/requests")
def get_access_requests():
    return {"requests": access_requests_db}

class ApproveRequestData(BaseModel):
    request_id: str

@app.post("/api/auth/approve-request")
def approve_request(req: ApproveRequestData):
    for r in access_requests_db:
        if r["id"] == req.request_id and r["status"] == "pending":
            r["status"] = "approved"
            
            # Generate credentials
            new_user_id = r["name"].lower().replace(" ", "")
            new_pin = "".join(random.choices(string.digits, k=5))
            
            # Ensure unique user ID
            base_user_id = new_user_id
            counter = 1
            while new_user_id in approved_personnel_credentials:
                new_user_id = f"{base_user_id}{counter}"
                counter += 1
                
            approved_personnel_credentials[new_user_id] = new_pin
            create_audit(f"Approved access request {req.request_id}. User ID: {new_user_id}")
            
            return {
                "message": "Request approved",
                "user_id": new_user_id,
                "personal_code": new_pin
            }
            
    raise HTTPException(status_code=404, detail="Request not found or already processed")

# ============================================================
# ROOT
# ============================================================

@app.get("/")
def home():
    return {
        "message": "WelfareAI Backend is running",
        "version": "1.0.0",
        "status": "online"
    }


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "service": "WelfareAI Backend"
    }


# ============================================================
# PERSONNEL
# ============================================================

def strip_personnel(person, role, requesting_user_id):
    import copy
    p = copy.deepcopy(person)
    if role == "admin":
        raise HTTPException(status_code=403, detail="Admin cannot access personnel-level data")
    elif role == "commander":
        p.pop("name", None)
        p.pop("id", None)
        p.pop("risk_score", None)
        p.pop("biometrics", None)
    elif role == "medical":
        p.pop("name", None)
    elif role == "welfare":
        p.pop("biometrics", None)
    elif role == "personnel":
        if p.get("id") != requesting_user_id:
            p.pop("risk_score", None)
            p.pop("risk_level", None)
    return p

@app.get("/api/personnel")
def get_personnel(x_role: str = Header("personnel"), x_user_id: str = Header(None)):
    if x_role == "admin":
        raise HTTPException(status_code=403, detail="Admin cannot access personnel data")
    stripped_personnel = [strip_personnel(p, x_role, x_user_id) for p in personnel]
    return {
        "count": len(stripped_personnel),
        "personnel": stripped_personnel
    }


@app.get("/api/personnel/{personnel_id}")
def get_personnel_by_id(personnel_id: str, x_role: str = Header("personnel"), x_user_id: str = Header(None)):
    if x_role == "admin":
        raise HTTPException(status_code=403, detail="Admin cannot access personnel data")
    for person in personnel:
        if person["id"] == personnel_id:
            return strip_personnel(person, x_role, x_user_id)

    return {
        "error": "Personnel not found"
    }


# ============================================================
# PERSONNEL RISK
# ============================================================

@app.get("/api/personnel/{personnel_id}/risk")
def get_personnel_risk(personnel_id: str, x_role: str = Header("personnel")):
    if x_role in ["welfare", "admin"]:
        raise HTTPException(status_code=403, detail=f"{x_role} cannot access biometrics or medical risk data")
    
    person = None
    for p in personnel:
        if p["id"] == personnel_id:
            person = p
            break

    if person is None:
        return {
            "error": "Personnel not found"
        }

    # Generate baseline data based on personnel ID deterministic seed
    import random
    random.seed(personnel_id)
    input_data = pd.DataFrame([{
        'sleep_hours': random.uniform(4.0, 8.0),
        'hrv_sdnn_ms': random.uniform(30.0, 70.0),
        'resting_hr_bpm': random.uniform(60.0, 90.0),
        'blood_pressure_systolic': random.uniform(110.0, 140.0),
        'consecutive_shifts': random.randint(3, 14),
        'shift_type': 'Day Duty',
        'weekly_duty_hours': random.uniform(40.0, 70.0),
        'unit': 'CRPF',
        'phq9_score': random.randint(0, 15),
        'gad7_score': random.randint(0, 15),
        'pulse_check_tiredness': random.choice([0, 1, 2])
    }])
    
    input_data['sleep_to_duty_ratio'] = input_data['sleep_hours'] / (input_data['weekly_duty_hours'] / 7)
    input_data['hrv_to_rhr_ratio'] = input_data['hrv_sdnn_ms'] / input_data['resting_hr_bpm']

    if stress_model and risk_model:
        stress_pred = stress_model.predict(input_data)[0]
        risk_pred = risk_model.predict(input_data)[0]
        risk_probs = risk_model.predict_proba(input_data)[0]
        confidence_score = max(risk_probs) * 100
        risk_score = float(stress_pred) / 10.0
        risk_level = str(risk_pred)
    else:
        risk_score = person["risk_score"]
        risk_level = person["risk_level"]
        confidence_score = 90.0

    # Generate 14-day historical data
    days_data = random.randint(1, 14)
    confidence = "Low confidence" if days_data <= 3 else "High confidence"
    
    hrv_history = [random.uniform(30.0, 70.0) for _ in range(days_data)]
    rhr_history = [random.uniform(60.0, 90.0) for _ in range(days_data)]
    sleep_history = [random.uniform(4.0, 8.0) for _ in range(days_data)]
    checkin_history = [random.randint(0, 15) for _ in range(days_data)]

    hrv_baseline = sum(hrv_history) / days_data if days_data > 0 else 50
    rhr_baseline = sum(rhr_history) / days_data if days_data > 0 else 75
    sleep_baseline = sum(sleep_history) / days_data if days_data > 0 else 6.5
    
    current_hrv = input_data['hrv_sdnn_ms'].iloc[0]
    current_rhr = input_data['resting_hr_bpm'].iloc[0]
    current_sleep = input_data['sleep_hours'].iloc[0]

    if days_data >= 7:
        trend = "Stable"
        if rhr_history[-1] > rhr_baseline * 1.1: trend = "Rising"
        elif rhr_history[-1] < rhr_baseline * 0.9: trend = "Falling"
    else:
        trend = "Unknown"

    return {
        "personnel_id": personnel_id,
        "risk_score": round(risk_score, 1),
        "risk_level": risk_level,
        "confidence_score": round(confidence_score, 1),
        "data_confidence": confidence,
        "trend_7d": trend,
        "history_14d": {
            "hrv": hrv_history,
            "rhr": rhr_history,
            "sleep": sleep_history,
            "checkin": checkin_history
        },
        "baselines": {
            "hrv": round(hrv_baseline, 1),
            "rhr": round(rhr_baseline, 1),
            "sleep": round(sleep_baseline, 1)
        },
        "deviations": {
            "hrv": round(current_hrv - hrv_baseline, 1),
            "rhr": round(current_rhr - rhr_baseline, 1),
            "sleep": round(current_sleep - sleep_baseline, 1)
        },
        "main_factors": {
            "workload": 0.30,
            "sleep": 0.25,
            "fatigue": 0.20,
            "night_shifts": 0.15,
            "stress": 0.10
        }
    }


# ============================================================
# COMMAND READINESS
# ============================================================

@app.get("/api/command/readiness")
def command_readiness(x_role: str = Header("personnel")):
    if x_role == "personnel":
        raise HTTPException(status_code=403, detail="Soldiers cannot view unit readiness aggregates")
    
    total = len(personnel)

    deployable = len([
        p for p in personnel
        if p["status"] == "Deployable"
    ])

    standby = len([
        p for p in personnel
        if p["status"] == "Standby"
    ])

    restricted = len([
        p for p in personnel
        if p["status"] == "Restricted"
    ])

    return {
        "total_personnel": total,
        "deployable": deployable,
        "standby": standby,
        "restricted": restricted
    }


# ============================================================
# MISSIONS
# ============================================================

@app.get("/api/command/missions")
def get_missions():

    return {
        "count": len(missions),
        "missions": missions
    }


@app.get("/api/command/missions/{mission_id}")
def get_mission(mission_id: str):

    for mission in missions:

        if mission["id"] == mission_id:

            return mission

    return {
        "error": "Mission not found"
    }


# ============================================================
# CREATE MISSION
# ============================================================

@app.post("/api/command/missions")
def create_mission(mission: dict):

    new_id = f"M{len(missions) + 1:03d}"

    new_mission = {
        "id": new_id,
        "name": mission.get("name", "Unnamed Mission"),
        "objective": mission.get(
            "objective",
            "Not specified"
        ),
        "intensity": mission.get(
            "intensity",
            "Moderate"
        ),
        "status": "Planning",
        "required_skills": mission.get(
            "required_skills",
            []
        ),
        "personnel_required": mission.get(
            "personnel_required",
            1
        )
    }

    missions.append(new_mission)

    create_audit(
        f"Mission {new_id} created"
    )

    return {
        "message": "Mission created successfully",
        "mission": new_mission
    }


# ============================================================
# AI-STYLE DEMO MATCHING
# ============================================================

@app.post("/api/command/match")
def match_personnel(request: dict):

    mission_id = request.get("mission_id")

    selected_mission = None

    for mission in missions:

        if mission["id"] == mission_id:
            selected_mission = mission
            break

    if selected_mission is None:

        return {
            "error": "Mission not found"
        }

    required_skills = set(
        selected_mission["required_skills"]
    )

    recommendations = []

    for person in personnel:

        person_skills = set(person["skills"])

        skill_matches = len(
            required_skills.intersection(
                person_skills
            )
        )

        if len(required_skills) > 0:

            skill_score = (
                skill_matches /
                len(required_skills)
            ) * 100

        else:

            skill_score = 0

        availability_score = (
            100 if person["available"]
            else 0
        )

        risk_score = max(
            0,
            100 - (person["risk_score"] * 10)
        )

        match_score = (
            skill_score * 0.5
            + availability_score * 0.3
            + risk_score * 0.2
        )

        recommendations.append({
            "personnel_id": person["id"],
            "name": person["name"],
            "match_score": round(
                match_score,
                2
            ),
            "risk_score": person["risk_score"],
            "risk_level": person["risk_level"],
            "status": person["status"],
            "skills": person["skills"]
        })

    recommendations.sort(
        key=lambda x: x["match_score"],
        reverse=True
    )

    create_audit(
        f"AI matching performed for {mission_id}"
    )

    return {
        "mission_id": mission_id,
        "recommendations": recommendations
    }


# ============================================================
# WHAT-IF SIMULATION
# ============================================================

@app.post("/api/command/simulate")
def simulate(request: dict):

    personnel_id = request.get("personnel_id")
    rest_hours = request.get("rest_hours", 0)
    workload_reduction = request.get("workload_reduction", 0)

    person = None
    for p in personnel:
        if p["id"] == personnel_id:
            person = p
            break

    if person is None:
        return {"error": "Personnel not found"}

    # Generate baseline data based on personnel ID deterministic seed
    import random
    random.seed(personnel_id)
    sleep_base = random.uniform(4.0, 8.0)
    workload_base = random.uniform(40.0, 70.0)
    
    input_data_current = pd.DataFrame([{
        'sleep_hours': sleep_base,
        'hrv_sdnn_ms': random.uniform(30.0, 70.0),
        'resting_hr_bpm': random.uniform(60.0, 90.0),
        'blood_pressure_systolic': random.uniform(110.0, 140.0),
        'consecutive_shifts': random.randint(3, 14),
        'shift_type': 'Day Duty',
        'weekly_duty_hours': workload_base,
        'unit': 'CRPF',
        'phq9_score': random.randint(0, 15),
        'gad7_score': random.randint(0, 15),
        'pulse_check_tiredness': random.choice([0, 1, 2])
    }])
    
    input_data_current['sleep_to_duty_ratio'] = input_data_current['sleep_hours'] / (input_data_current['weekly_duty_hours'] / 7)
    input_data_current['hrv_to_rhr_ratio'] = input_data_current['hrv_sdnn_ms'] / input_data_current['resting_hr_bpm']
    
    input_data_simulated = input_data_current.copy()
    input_data_simulated['sleep_hours'] += rest_hours
    input_data_simulated['weekly_duty_hours'] = max(0, float(input_data_simulated['weekly_duty_hours'].iloc[0]) - workload_reduction)
    input_data_simulated['sleep_to_duty_ratio'] = input_data_simulated['sleep_hours'] / (input_data_simulated['weekly_duty_hours'] / 7)
    input_data_simulated['hrv_to_rhr_ratio'] = input_data_simulated['hrv_sdnn_ms'] / input_data_simulated['resting_hr_bpm']
    
    if stress_model:
        current_stress = stress_model.predict(input_data_current)[0]
        simulated_stress = stress_model.predict(input_data_simulated)[0]
        current_risk = float(current_stress) / 10.0
        simulated_risk = float(simulated_stress) / 10.0
    else:
        current_risk = person["risk_score"]
        risk_reduction = (rest_hours * 0.5 + workload_reduction * 0.03)
        simulated_risk = max(0, current_risk - risk_reduction)

    return {
        "personnel_id": personnel_id,
        "current_risk": round(current_risk, 2),
        "simulated_risk": round(simulated_risk, 2),
        "change": round(simulated_risk - current_risk, 2),
        "message": "Simulation completed using ML Inference."
    }

# ============================================================
# LIVE INFERENCE
# ============================================================

@app.post("/api/predict/risk")
def predict_risk(payload: BiometricsPayload):
    if not stress_model:
        raise HTTPException(status_code=503, detail="ML Models not loaded")
        
    input_data = pd.DataFrame([{
        'sleep_hours': payload.sleepHours,
        'hrv_sdnn_ms': payload.hrvMs,
        'resting_hr_bpm': payload.rhr,
        'blood_pressure_systolic': payload.bloodPressureSystolic,
        'consecutive_shifts': payload.consecutiveShifts,
        'shift_type': payload.shift,
        'weekly_duty_hours': payload.weeklyDutyHours,
        'unit': payload.unit,
        'phq9_score': payload.phq9Score,
        'gad7_score': payload.gad7Score,
        'pulse_check_tiredness': payload.pulseCheckTiredness
    }])
    
    input_data['sleep_to_duty_ratio'] = input_data['sleep_hours'] / (input_data['weekly_duty_hours'] / 7)
    input_data['hrv_to_rhr_ratio'] = input_data['hrv_sdnn_ms'] / input_data['resting_hr_bpm']
    
    stress_pred = stress_model.predict(input_data)[0]
    risk_pred = risk_model.predict(input_data)[0]
    risk_probs = risk_model.predict_proba(input_data)[0]
    confidence_score = max(risk_probs) * 100
    burnout_pred = burnout_model.predict_proba(input_data)[0][1] * 100
    
    # Mock SHAP values for the response
    factors = [
        {"name": "Sleep", "contribution": round(abs((10 - payload.sleepHours) / 10), 2)},
        {"name": "Consecutive Shifts", "contribution": round(min(payload.consecutiveShifts / 21, 1.0), 2)},
        {"name": "Workload", "contribution": round(min(payload.weeklyDutyHours / 90, 1.0), 2)}
    ]
    factors.sort(key=lambda x: x["contribution"], reverse=True)
    
    return {
        "stress_score": float(stress_pred),
        "risk_level": str(risk_pred),
        "confidence_score": float(confidence_score),
        "burnout_prob": float(burnout_pred),
        "main_factors": factors
    }


# ============================================================
# APPROVAL
# ============================================================

@app.post("/api/command/approve")
def approve(request: dict):

    mission_id = request.get(
        "mission_id"
    )

    create_audit(
        f"Mission {mission_id} approved"
    )

    return {
        "status": "approved",
        "mission_id": mission_id,
        "message": "Human approval recorded"
    }


@app.post("/api/command/reject")
def reject(request: dict):

    mission_id = request.get(
        "mission_id"
    )

    create_audit(
        f"Mission {mission_id} rejected"
    )

    return {
        "status": "rejected",
        "mission_id": mission_id,
        "message": "Human rejection recorded"
    }


# ============================================================
# AUDIT LOGS
# ============================================================

@app.get("/api/security/audit")
def get_audit_logs():

    return {
        "count": len(audit_logs),
        "logs": audit_logs
    }


# ============================================================
# STARTUP
# ============================================================

stress_model = None
risk_model = None
burnout_model = None

@app.on_event("startup")
def startup():
    global stress_model, risk_model, burnout_model
    
    import os
    base_dir = os.path.dirname(__file__)
    artifacts_dir = os.path.join(base_dir, 'artifacts')
    
    try:
        stress_model = joblib.load(os.path.join(artifacts_dir, 'model_stress_regressor.joblib'))
        risk_model = joblib.load(os.path.join(artifacts_dir, 'model_risk_classifier.joblib'))
        burnout_model = joblib.load(os.path.join(artifacts_dir, 'model_burnout_classifier.joblib'))
        create_audit("ML Models loaded successfully")
        print("ML Models loaded successfully.")
    except Exception as e:
        create_audit(f"Failed to load ML models: {e}")
        print(f"Failed to load ML models: {e}")

    create_audit(
        "Backend server started"
    )

    print(
        "======================================"
    )

    print(
        "   WelfareAI Backend Started"
    )

    print(
        "   http://127.0.0.1:8000"
    )

    print(
        "   API Docs:"
    )

    print(
        "   http://127.0.0.1:8000/docs"
    )

    print(
        "======================================"
    )
