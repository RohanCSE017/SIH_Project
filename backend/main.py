from fastapi import FastAPI, HTTPException, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from pydantic import BaseModel
import smtplib
from email.mime.text import MIMEText
import os
import random
import string
from dotenv import load_dotenv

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
    allow_credentials=True,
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

@app.get("/api/personnel")
def get_personnel():
    return {
        "count": len(personnel),
        "personnel": personnel
    }


@app.get("/api/personnel/{personnel_id}")
def get_personnel_by_id(personnel_id: str):

    for person in personnel:

        if person["id"] == personnel_id:

            return person

    return {
        "error": "Personnel not found"
    }


# ============================================================
# PERSONNEL RISK
# ============================================================

@app.get("/api/personnel/{personnel_id}/risk")
def get_personnel_risk(personnel_id: str):

    for person in personnel:

        if person["id"] == personnel_id:

            return {
                "personnel_id": personnel_id,
                "risk_score": person["risk_score"],
                "risk_level": person["risk_level"],
                "trend": "Increasing",
                "main_factors": {
                    "workload": 0.30,
                    "sleep": 0.25,
                    "fatigue": 0.20,
                    "night_shifts": 0.15,
                    "stress": 0.10
                }
            }

    return {
        "error": "Personnel not found"
    }


# ============================================================
# COMMAND READINESS
# ============================================================

@app.get("/api/command/readiness")
def command_readiness():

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

    personnel_id = request.get(
        "personnel_id"
    )

    rest_hours = request.get(
        "rest_hours",
        0
    )

    workload_reduction = request.get(
        "workload_reduction",
        0
    )

    person = None

    for p in personnel:

        if p["id"] == personnel_id:

            person = p
            break

    if person is None:

        return {
            "error": "Personnel not found"
        }

    current_risk = person["risk_score"]

    # Demo simulation logic.
    # This will later be replaced by the
    # trained ML model.

    risk_reduction = (
        rest_hours * 0.5
        + workload_reduction * 0.03
    )

    simulated_risk = max(
        0,
        current_risk - risk_reduction
    )

    return {
        "personnel_id": personnel_id,
        "current_risk": round(
            current_risk,
            2
        ),
        "simulated_risk": round(
            simulated_risk,
            2
        ),
        "change": round(
            simulated_risk - current_risk,
            2
        ),
        "message": (
            "Simulation completed. "
            "This is a prototype result."
        )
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

@app.on_event("startup")
def startup():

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
