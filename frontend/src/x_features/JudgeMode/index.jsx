import React, { useState } from 'react';
import { Presentation, X, ChevronRight, Check } from 'lucide-react';

export function JudgeModeOverlay() {
  const [isActive, setIsActive] = useState(false);
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "Welcome to SANKALP Judge Mode",
      desc: "This guided tour highlights 4 unique features that differentiate SANKALP from generic dashboards."
    },
    {
      title: "Scenario 1: Post-Leave Return Window",
      desc: "Notice how the system flags personnel returning from >14 days of leave with a 'D1-14 Watch' tag to monitor readaptation stress."
    },
    {
      title: "Scenario 2: Offline Edge to Mesh Sync",
      desc: "Simulate an offline field patrol. A soldier submits a distress check-in, which stays in encrypted local queue until 'Mesh Sync' relays it peer-to-peer."
    },
    {
      title: "Scenario 3: Low Confidence Micro-Check",
      desc: "When AI confidence drops below 90% due to missing data, the system automatically triggers a 60-second micro-check to re-calibrate."
    },
    {
      title: "Scenario 4: Silent SOS to Crisis Ladder",
      desc: "Triggering a Silent SOS routes immediately to Tele-MANAS (14416) while alerting the nearest Medical Officer without breaking cover."
    },
    {
      title: "Judge Mode Complete",
      desc: "You can now exit this mode. All demo personas (PX-D00*) have been sandboxed."
    }
  ];

  if (!isActive) {
    return (
      <button 
        onClick={() => setIsActive(true)}
        className="fixed bottom-6 left-6 z-50 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(124,58,237,0.4)] px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 transition animate-bounce"
      >
        <Presentation className="h-4 w-4" /> Start Judge Mode
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 left-6 z-50 w-80 bg-slate-900 border border-purple-500/50 shadow-2xl shadow-purple-900/20 rounded-xl overflow-hidden animate-fade-in">
      <div className="bg-purple-950/50 p-3 border-b border-purple-900/50 flex justify-between items-center">
        <h3 className="text-xs font-bold text-purple-300 flex items-center gap-2">
          <Presentation className="h-4 w-4" /> Judge Mode (Sandbox)
        </h3>
        <button onClick={() => setIsActive(false)} className="text-slate-400 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
      
      <div className="p-4">
        <div className="flex gap-1 mb-4">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-purple-500' : 'bg-slate-800'}`} />
          ))}
        </div>
        
        <h4 className="text-sm font-bold text-white mb-2">{steps[step].title}</h4>
        <p className="text-xs text-slate-400 leading-relaxed min-h-[60px]">
          {steps[step].desc}
        </p>
        
        <div className="mt-4 flex justify-between items-center">
          <span className="text-[10px] text-slate-500">Step {step + 1} of {steps.length}</span>
          {step < steps.length - 1 ? (
            <button 
              onClick={() => setStep(s => s + 1)}
              className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-3 py-1.5 rounded flex items-center gap-1 transition"
            >
              Next <ChevronRight className="h-3 w-3" />
            </button>
          ) : (
            <button 
              onClick={() => { setIsActive(false); setStep(0); }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded flex items-center gap-1 transition"
            >
              <Check className="h-3 w-3" /> Finish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
