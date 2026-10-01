import React, { useState, useEffect } from 'react';
import { Eye, ShieldAlert } from 'lucide-react';

const STORAGE_KEY = 'sankalp.x.access_events';

// Middleware to record an access event
export const recordAccessEvent = (personnelId, role, actionType, purpose = "Viewed Summary") => {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    existing.unshift({
      id: Date.now().toString(),
      personnelId,
      timestamp: new Date().toISOString(),
      role: role || 'UNKNOWN',
      actionType,
      purpose,
    });
    // Keep only last 100
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 100)));
  } catch (e) {
    console.error("Failed to record access event", e);
  }
};

export function DataAccessMirror({ activeSoldier }) {
  const [events, setEvents] = useState([]);
  const [isFlagOn, setIsFlagOn] = useState(true); // Always on for this phase

  useEffect(() => {
    if (!activeSoldier || !isFlagOn) return;
    
    try {
      const allEvents = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      setEvents(allEvents.filter(e => e.personnelId === activeSoldier.id));
    } catch (e) {
      console.error(e);
    }
    
    // Listen for storage changes in same window (custom event)
    const handleStorage = () => {
      try {
        const allEvents = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        setEvents(allEvents.filter(e => e.personnelId === activeSoldier.id));
      } catch(e) {}
    };
    window.addEventListener('sankalp.x.access_update', handleStorage);
    return () => window.removeEventListener('sankalp.x.access_update', handleStorage);
  }, [activeSoldier, isFlagOn]);

  if (!isFlagOn || !activeSoldier) return null;

  const revealCount = events.filter(e => e.actionType === 'REVEAL_GRIEVANCE').length;

  const handleReport = () => {
    // Write to concerns table
    try {
      const concerns = JSON.parse(localStorage.getItem('sankalp.x.concerns') || '[]');
      concerns.push({ id: Date.now(), personnelId: activeSoldier.id, timestamp: new Date().toISOString() });
      localStorage.setItem('sankalp.x.concerns', JSON.stringify(concerns));
      alert("A concern has been securely logged for Admin review.");
    } catch (e) {}
  };

  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 mt-4">
      <div className="flex justify-between items-center">
        <h4 className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
          <Eye className="h-4 w-4 text-emerald-400" />
          Who Viewed My Data
        </h4>
        <button onClick={handleReport} className="text-[10px] bg-slate-900 border border-slate-700 hover:bg-rose-950/40 hover:text-rose-400 hover:border-rose-900/50 text-slate-400 px-2 py-1 rounded transition flex items-center gap-1">
          <ShieldAlert className="h-3 w-3" /> Report Concern
        </button>
      </div>
      
      <p className="text-[10px] text-slate-500">
        Transparent audit log of command/medical access to your profile. 
        <span className="block mt-0.5">Reveals of my text: {revealCount}</span>
      </p>

      <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 italic text-center py-2">No recent access events.</p>
        ) : (
          events.map(ev => (
            <div key={ev.id} className="bg-slate-900 p-2 rounded border border-slate-800/50 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-semibold text-slate-300 uppercase">{ev.role}</p>
                <p className="text-[9px] text-slate-400">{ev.purpose}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] text-slate-500">{new Date(ev.timestamp).toLocaleString()}</p>
                <p className="text-[8px] text-slate-600 font-mono">ID: {ev.id.slice(-4)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
