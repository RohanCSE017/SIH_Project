# Extension Audit Report (EXT_AUDIT)

## 1. File Tree Summary
- `backend/`: Contains `main.py` (FastAPI backend), requirements, and `artifacts/` (model/metrics).
- `data/`: Contains dataset files.
- `frontend/`: Contains the React/Vite PWA application.
- `ml_pipeline/`: Contains Python scripts for training (`train_model.py`).
- `scripts/`: Contains Python data generation scripts.

## 2. Authentication & RBAC
- Auth is entirely client-side simulated in `App.jsx` (and `permissions.js` via `currentUser.role` / `activePortal` state variables). No persistent DB auth backend exists; mock users and PINs (e.g. 70017) are used to unlock UI states.
- Roles defined: Commander, Medical, Soldier, Welfare, Admin.

## 3. Risk Score Computation
- Risk score inference is done on the client side using a lightweight decision-tree equivalent or logic embedded in `App.jsx` (or `inference.js`). A synthetic dataset was processed using `ml_pipeline/train_model.py` that generated `model_weights.json`.

## 4. Audit Ledger
- Currently, the audit ledger exists strictly in memory/local state on the Admin Dashboard within `App.jsx`, generated synchronously without external API storage.

## 5. Offline Queue
- The offline queue uses `localStorage` (`sankalp_personnel`, `sankalp_simulate_offline`) to hold data before syncing when the device is back online.

## 6. Theme and Colours
- Controlled through Tailwind CSS utility classes and `index.css` inside `frontend/src`. The core palettes used are emerald, rose, amber, purple, slate. 

## 7. Features Location
- Consent Screen, Alerts/SLA Timer, Check-in, Roster optimizer: All hardcoded / dynamically generated in `frontend/src/App.jsx`.

## 8. Test Commands
- There are no automated CI or local Python/JavaScript test commands (`pytest`, `jest`) readily identified in the project root. The backend directory contains `requirements.txt` but no `tests/` dir. 
