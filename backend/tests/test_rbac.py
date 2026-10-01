import pytest
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_soldier_cannot_access_command_readiness():
    response = client.get("/api/command/readiness", headers={"x-role": "personnel"})
    assert response.status_code == 403

def test_commander_can_access_command_readiness():
    response = client.get("/api/command/readiness", headers={"x-role": "commander"})
    assert response.status_code == 200

def test_soldier_sees_stripped_personnel_data():
    response = client.get("/api/personnel", headers={"x-role": "personnel", "x-user-id": "P001"})
    assert response.status_code == 200
    data = response.json()["personnel"]
    for p in data:
        if p["id"] != "P001":
            assert "risk_score" not in p
            assert "risk_level" not in p
        
def test_commander_sees_stripped_personnel_data():
    response = client.get("/api/personnel", headers={"x-role": "commander"})
    assert response.status_code == 200
    data = response.json()["personnel"]
    for p in data:
        # Commander shouldn't see names or individual exact risk scores?
        # Actually the prompt says "anonymized unit aggregates. Never names, IDs, individual scores".
        assert "name" not in p
        assert "id" not in p
        assert "risk_score" not in p

def test_medical_sees_pseudonymous_data():
    response = client.get("/api/personnel", headers={"x-role": "medical"})
    assert response.status_code == 200
    data = response.json()["personnel"]
    for p in data:
        # Medical shouldn't see names, but sees IDs and scores
        assert "name" not in p
        assert "risk_score" in p

def test_welfare_cannot_access_medical_biometrics():
    response = client.get("/api/personnel/P001/risk", headers={"x-role": "welfare"})
    assert response.status_code == 403

def test_admin_cannot_access_personnel_level_data():
    response = client.get("/api/personnel", headers={"x-role": "admin"})
    assert response.status_code == 403
