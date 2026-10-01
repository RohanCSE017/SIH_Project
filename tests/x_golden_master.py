import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))
from fastapi.testclient import TestClient
from main import app, personnel

client = TestClient(app)

GOLDEN_DIR = os.path.join(os.path.dirname(__file__), 'x_golden')
os.makedirs(GOLDEN_DIR, exist_ok=True)

def remove_timestamps(data):
    if isinstance(data, dict):
        return {k: remove_timestamps(v) for k, v in data.items() if k != 'timestamp'}
    elif isinstance(data, list):
        return [remove_timestamps(i) for i in data]
    else:
        return data

def run_tests(generate=False):
    endpoints = [
        "/api/health",
        "/api/personnel",
        "/api/command/readiness",
        "/api/command/missions"
    ]
    
    # Generate calls for each personnel
    for p in personnel:
        endpoints.append(f"/api/personnel/{p['id']}")
        endpoints.append(f"/api/personnel/{p['id']}/risk")

    for idx, endpoint in enumerate(endpoints):
        response = client.get(endpoint)
        assert response.status_code == 200, f"Failed to get {endpoint}"
        
        data = response.json()
        data = remove_timestamps(data)
        
        file_path = os.path.join(GOLDEN_DIR, f"req_{idx}.json")
        
        if generate:
            with open(file_path, "w") as f:
                json.dump(data, f, indent=2, sort_keys=True)
            print(f"Generated golden master for {endpoint}")
        else:
            with open(file_path, "r") as f:
                expected = json.load(f)
            assert data == expected, f"Data mismatch for {endpoint}: {data} != {expected}"
            print(f"Passed {endpoint}")

if __name__ == "__main__":
    if not os.path.exists(os.path.join(GOLDEN_DIR, "req_0.json")):
        print("Generating golden master...")
        run_tests(generate=True)
    else:
        print("Verifying against golden master...")
        run_tests(generate=False)
