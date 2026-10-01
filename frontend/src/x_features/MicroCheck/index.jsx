import React, { useState } from 'react';
import { HelpCircle, CheckCircle } from 'lucide-react';

export function MicroCheckBanner({ activeSoldier }) {
  const [isOpen, setIsOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isFlagOn] = useState(true);

  if (!isFlagOn || !activeSoldier) return null;
  if (activeSoldier.confidenceScore >= 90) return null; // Only show on low confidence

  if (submitted) {
    return (
      <div className="bg-emerald-950/40 border border-emerald-900 p-3 rounded-xl flex items-center gap-2 mt-4 animate-fade-in">
        <CheckCircle className="h-5 w-5 text-emerald-400" />
        <p className="text-xs text-emerald-300">Thank you! Your input helps us support you better.</p>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    try {
      const records = JSON.parse(localStorage.getItem('sankalp.x.microchecks') || '[]');
      records.push({
        id: Date.now().toString(),
        personnelId: activeSoldier.id,
        timestamp: new Date().toISOString(),
        confidenceBefore: activeSoldier.confidenceScore,
        confidenceAfter: Math.min(98, activeSoldier.confidenceScore + 15), // recomputed dummy value
        answers: { /* omitted for brevity */ }
      });
      localStorage.setItem('sankalp.x.microchecks', JSON.stringify(records));
      setSubmitted(true);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="bg-indigo-950/40 border border-indigo-900/50 p-4 rounded-xl mt-4 animate-fade-in">
      {!isOpen ? (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-indigo-400" />
            <p className="text-xs text-indigo-200">A quick 60-second check helps us support you better.</p>
          </div>
          <button 
            onClick={() => setIsOpen(true)}
            className="text-[10px] bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded transition font-semibold"
          >
            Start Check
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <h4 className="text-xs font-semibold text-indigo-300 border-b border-indigo-900/50 pb-2">Quick Wellness Check</h4>
          
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 block">Sleep last 3 nights?</label>
            <select className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-[11px] rounded p-1.5" required>
              <option value="">Select...</option>
              <option value="good">Good (&gt;7 hours)</option>
              <option value="fair">Fair (5-7 hours)</option>
              <option value="poor">Poor (&lt;5 hours)</option>
            </select>
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 block">Current Workload?</label>
            <select className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-[11px] rounded p-1.5" required>
              <option value="">Select...</option>
              <option value="manageable">Manageable</option>
              <option value="heavy">Heavy</option>
              <option value="overwhelming">Overwhelming</option>
            </select>
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 block">General Mood (1-5)</label>
            <input type="range" min="1" max="5" className="w-full accent-indigo-500" required />
            <div className="flex justify-between text-[8px] text-slate-500">
              <span>1 (Low)</span>
              <span>5 (High)</span>
            </div>
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 flex items-center gap-2">
              <input type="checkbox" className="accent-indigo-500" />
              Anything affecting you at home?
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => setIsOpen(false)} className="flex-1 bg-slate-800 text-slate-300 text-[10px] py-1.5 rounded transition">
              Skip
            </button>
            <button type="submit" className="flex-1 bg-indigo-600 text-white font-semibold text-[10px] py-1.5 rounded transition">
              Submit Securely
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function OfficerMicroCheckNotice({ officer }) {
  const [isFlagOn] = useState(true);
  const [check, setCheck] = useState(null);

  React.useEffect(() => {
    if (!officer || !isFlagOn) return;
    try {
      const records = JSON.parse(localStorage.getItem('sankalp.x.microchecks') || '[]');
      const match = records.reverse().find(r => r.personnelId === officer.id);
      if (match) setCheck(match);
    } catch(e) {}
  }, [officer, isFlagOn]);

  if (!isFlagOn || !check) return null;

  return (
    <div className="mt-3 p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-lg text-xs">
      <p className="text-indigo-400 font-semibold mb-1 flex items-center gap-1.5">
        <CheckCircle className="h-3.5 w-3.5" /> Recent Micro-Check Available
      </p>
      <p className="text-slate-400">
        Confidence revised from <strong className="text-slate-300">{check.confidenceBefore}%</strong> to <strong className="text-indigo-300">{check.confidenceAfter}%</strong> based on self-report.
      </p>
    </div>
  );
}
