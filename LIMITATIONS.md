# Prototype Limitations & Ethics Note

This system is a proof-of-concept prototype built for SIH 2026.

## 1. Simulated Data & Features
- **All Data is Synthetic:** The personnel data, biometric streams (HR/HRV), sleep metrics, and grievance records are 100% synthetically generated for demonstration. No real human data is used.
- **Simulated Hardware Integration:** The offline mesh sync via QR and federated learning mechanisms are visually simulated. In a real deployment, these would connect to actual secure wearable bridges and offline peer-to-peer mesh networks.
- **Edge Deployment:** Currently, offline mode is simulated in the browser using IndexedDB. A production PWA would use Service Workers for true offline caching.

## 2. Policy and Security Enforcement
- **Client-Side Enforcement:** In this prototype, role-based access control (RBAC), data stripping, and route guards are enforced within the React frontend's policy layer (`lib/permissions.js`).
- **Production Requirement:** In a production deployment, all permissions and data filtering MUST be enforced server-side. APIs should never transmit fields that a role is not permitted to see, even if they are hidden in the UI.

## 3. Human-In-The-Loop AI
- **Decision Support Only:** This system is explicitly designed for welfare support and decision-augmentation. It is **never** diagnostic and must **never** be used for disciplinary action.
- **Human Approval Required:** Every automated action, such as mandatory rest or shift adjustments, is presented purely as a recommendation that an authorized officer must approve.
