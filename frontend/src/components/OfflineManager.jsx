import React, { useState, useEffect } from "react";
import { getOfflineQueueCount, syncOfflineQueue } from "../lib/OfflineEngine";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";

export default function OfflineManager() {
  const [isOffline, setIsOffline] = useState(
    localStorage.getItem("sankalp_simulate_offline") === "true"
  );
  const [queueCount, setQueueCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const updateQueueCount = async () => {
    const count = await getOfflineQueueCount("default-pin");
    setQueueCount(count);
  };

  useEffect(() => {
    updateQueueCount();
    window.addEventListener("offline_queue_updated", updateQueueCount);
    
    // Auto-sync when coming back online
    const handleOnline = async () => {
      if (localStorage.getItem("sankalp_simulate_offline") !== "true") {
        await handleSync();
      }
    };
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline_queue_updated", updateQueueCount);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  const toggleOffline = () => {
    const newValue = !isOffline;
    setIsOffline(newValue);
    localStorage.setItem("sankalp_simulate_offline", newValue ? "true" : "false");
    
    if (!newValue && navigator.onLine) {
      handleSync(); // Auto sync when turning off simulate mode
    }
  };

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    const result = await syncOfflineQueue("default-pin", "http://127.0.0.1:8000/api");
    await updateQueueCount();
    setIsSyncing(false);
    if (result.success > 0) {
      alert(`Successfully synced ${result.success} offline records.`);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {queueCount > 0 && (
        <div className="bg-amber-500/90 backdrop-blur text-white px-4 py-2 rounded-full shadow-lg flex items-center justify-between gap-3 text-xs font-semibold border border-amber-400">
          <span>Offline: {queueCount} records queued</span>
          <button 
            onClick={handleSync}
            disabled={isOffline || isSyncing}
            className="p-1 hover:bg-amber-600 rounded disabled:opacity-50 transition"
            title="Sync Now"
          >
            <RefreshCw size={14} className={isSyncing ? "animate-spin" : ""} />
          </button>
        </div>
      )}
      
      <button
        onClick={toggleOffline}
        className={`px-4 py-2 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold transition-all border ${
          isOffline
            ? "bg-rose-600 hover:bg-rose-700 text-white border-rose-500"
            : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600"
        }`}
      >
        {isOffline ? <WifiOff size={16} /> : <Wifi size={16} />}
        {isOffline ? "Simulate Offline Mode: ON" : "Simulate Offline Mode: OFF"}
      </button>
    </div>
  );
}
