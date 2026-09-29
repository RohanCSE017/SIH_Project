import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import OfflineManager from './components/OfflineManager.jsx';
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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <OfflineManager />
  </StrictMode>,
);
