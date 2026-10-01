import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import OfflineManager from './components/OfflineManager.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register the service worker for True Offline Mode PWA
const updateSW = registerSW({
  onNeedRefresh() {
    console.log("New content available, please refresh.");
  },
  onOfflineReady() {
    console.log("SANKALP is ready to run offline.");
  },
});

// FORCED CACHE WIPE TO FIX CRASHES:
localStorage.removeItem("sankalp_personnel");
localStorage.removeItem("sankalp_audit_ledger");

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <OfflineManager />
    </ErrorBoundary>
  </StrictMode>,
);
