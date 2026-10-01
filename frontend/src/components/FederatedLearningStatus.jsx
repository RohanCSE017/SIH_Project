import React, { useState, useEffect } from 'react';
import { Network, Cpu, Server, UploadCloud, CheckCircle2 } from 'lucide-react';

export function FederatedLearningStatus() {
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('Idle');

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          setStatus('Synced');
          return 100;
        }
        if (p === 0) setStatus('Computing local gradients...');
        if (p === 40) setStatus('Encrypting weights (Differential Privacy)...');
        if (p === 70) setStatus('Awaiting Mesh uplink to Command Server...');
        return p + 5;
      });
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 relative overflow-hidden mt-6">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
      
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-blue-500/20 p-2 rounded-lg">
          <Network className="h-5 w-5 text-blue-400" />
        </div>
        <div>
          <h3 className="font-bold text-slate-100">Federated Learning Sync</h3>
          <p className="text-xs text-slate-400 font-mono">Edge-Node Decentralized Training Protocol</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex flex-col items-center gap-2">
            <Cpu className="h-5 w-5 text-emerald-400" />
            <span>Local Edge</span>
          </div>
          <div className="flex-1 px-4">
            <div className="h-1 bg-slate-800 w-full rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 transition-all duration-500" style={{width: `${progress}%`}}></div>
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Server className="h-5 w-5 text-purple-400" />
            <span>Central Node</span>
          </div>
        </div>
        
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center text-xs">
          <span className="text-slate-400">Status: <strong className="text-slate-200">{status}</strong></span>
          {progress === 100 ? (
            <span className="flex items-center gap-1 text-emerald-400"><CheckCircle2 className="h-3.5 w-3.5" /> Aggregated</span>
          ) : (
            <span className="flex items-center gap-1 text-blue-400"><UploadCloud className="h-3.5 w-3.5 animate-pulse" /> Syncing</span>
          )}
        </div>
        <p className="text-[10px] text-slate-500 italic">
          Raw biometric data never leaves this device. Only encrypted model weight updates (gradients) are synced to the central command server to improve the global model.
        </p>
      </div>
    </div>
  );
}
