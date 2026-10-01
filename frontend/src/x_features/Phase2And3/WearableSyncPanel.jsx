import React, { useState, useEffect } from 'react';
import { Watch, Bluetooth, RefreshCw, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';

export function WearableSyncPanel({ officer }) {
  const [syncState, setSyncState] = useState('idle'); // idle, scanning, connecting, syncing, done, error
  const [signalQuality, setSignalQuality] = useState(100);
  const [logs, setLogs] = useState([]);

  const addLog = (msg) => setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const handleSync = () => {
    setSyncState('scanning');
    setLogs([]);
    addLog('Initializing BLE scan for authorized wearables...');
    
    setTimeout(() => {
      setSyncState('connecting');
      addLog('Found Garmin Instinct 2 Tactical (RSSI: -68dBm)');
      
      setTimeout(() => {
        setSyncState('syncing');
        addLog('Negotiating secure handshake...');
        addLog('Extracting HRV, Sleep stages, and RHR arrays...');
        
        // Simulate dirty data drop
        let q = 100;
        const interval = setInterval(() => {
          q -= Math.random() * 15;
          setSignalQuality(Math.max(40, q));
          if (q < 60) addLog('WARNING: Data packet loss detected. Interpolating missing epochs.');
        }, 800);

        setTimeout(() => {
          clearInterval(interval);
          setSyncState('done');
          setSignalQuality(100);
          addLog('Sync complete. 14-day telemetry updated locally.');
        }, 4000);

      }, 1500);
    }, 1500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl animate-fade-in mt-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <Watch className="h-4 w-4 text-blue-400" /> Wearable Telemetry Sync
        </h3>
        {syncState === 'done' && <span className="bg-emerald-950/40 text-emerald-400 border border-emerald-900/50 px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1"><CheckCircle2 className="h-3 w-3"/> Up to date</span>}
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 space-y-3">
          <button 
            onClick={handleSync}
            disabled={syncState !== 'idle' && syncState !== 'done'}
            className={`w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition border ${
              syncState === 'idle' || syncState === 'done' 
                ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500' 
                : 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
            }`}
          >
            {syncState === 'idle' || syncState === 'done' ? (
              <><Bluetooth className="h-4 w-4" /> Sync Tactical Wearable</>
            ) : syncState === 'scanning' ? (
              <><RefreshCw className="h-4 w-4 animate-spin" /> Scanning BLE...</>
            ) : syncState === 'connecting' ? (
              <><Bluetooth className="h-4 w-4 animate-pulse text-blue-400" /> Connecting...</>
            ) : syncState === 'syncing' ? (
              <><Activity className="h-4 w-4 animate-pulse text-emerald-400" /> Transferring Telemetry...</>
            ) : null}
          </button>

          {syncState === 'syncing' && (
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Signal Quality (Dirty Data Tolerance)</span>
                <span className={signalQuality < 70 ? 'text-amber-400' : 'text-emerald-400'}>{signalQuality.toFixed(0)}%</span>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full ${signalQuality < 70 ? 'bg-amber-500' : 'bg-emerald-500'} transition-all duration-300`} style={{width: `${signalQuality}%`}}></div>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 bg-black/40 border border-slate-800 rounded-lg p-2 h-32 overflow-y-auto font-mono text-[9px] text-slate-400 flex flex-col justify-end">
          {logs.length === 0 ? (
            <span className="text-slate-600 italic">No recent sync logs.</span>
          ) : (
            logs.map((log, i) => (
              <div key={i} className={log.includes('WARNING') ? 'text-amber-400 font-bold' : 'text-emerald-400'}>{log}</div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
