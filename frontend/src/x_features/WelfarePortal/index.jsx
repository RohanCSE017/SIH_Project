import React, { useState } from 'react';
import { Clock, ShieldAlert, FileText, Lock, Unlock, CheckCircle } from 'lucide-react';
import { logAuditEvent } from '../../lib/permissions';

const MOCK_GRIEVANCES = [
  { id: 'G-104', type: 'Leave Friction', masked: 'Concerns regarding consecutive denied leave requests...', raw: 'My commander denied my leave 3 times. My mother is in the hospital.', sla: 12, status: 'Open' },
  { id: 'G-105', type: 'Peer Conflict', masked: 'Interpersonal friction reported within platoon...', raw: 'I am having serious issues with Sgt. Kumar, he is constantly aggressive.', sla: 4, status: 'Critical' }
];

export function WelfareDashboard() {
  const [unmasked, setUnmasked] = useState({});
  const [reason, setReason] = useState('');
  const [targetGrievance, setTargetGrievance] = useState(null);

  const handleUnlock = (e) => {
    e.preventDefault();
    if (reason.length < 10) return alert('Please provide a valid justification (min 10 chars).');
    
    logAuditEvent('unmask_grievance', targetGrievance.id, 'welfare', { reason });
    setUnmasked({ ...unmasked, [targetGrievance.id]: true });
    setTargetGrievance(null);
    setReason('');
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2 mb-2">
          <ShieldAlert className="text-purple-500 h-6 w-6" /> Welfare Case Queue
        </h2>
        <p className="text-sm text-slate-400 mb-6">
          Grievances are masked by default to protect identity. Unmasking requires a justification and creates an immutable audit trail.
        </p>

        <div className="space-y-4">
          {MOCK_GRIEVANCES.map(g => (
            <div key={g.id} className="bg-slate-950 p-4 rounded-lg border border-slate-800 flex flex-col md:flex-row justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-bold text-slate-300">{g.id}</span>
                  <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]">{g.type}</span>
                  {g.status === 'Critical' && <span className="bg-rose-900/40 text-rose-400 px-2 py-0.5 rounded text-[10px]">SLA breached</span>}
                </div>
                
                {unmasked[g.id] ? (
                  <div className="bg-red-950/20 border border-red-900/30 p-3 rounded">
                    <p className="text-sm text-slate-200 italic">"{g.raw}"</p>
                    <p className="text-[10px] text-red-400 mt-2 flex items-center gap-1"><Unlock className="h-3 w-3" /> Unmasked (Audit Logged)</p>
                  </div>
                ) : (
                  <div className="bg-slate-900 p-3 rounded">
                    <p className="text-sm text-slate-400 blur-[1px]">"{g.masked}"</p>
                    <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1"><Lock className="h-3 w-3" /> Masked</p>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col justify-center gap-2 min-w-[120px]">
                <div className="flex items-center gap-1.5 text-xs text-amber-400">
                  <Clock className="h-4 w-4" /> {g.sla}h SLA remaining
                </div>
                {!unmasked[g.id] && (
                  <button 
                    onClick={() => setTargetGrievance(g)}
                    className="bg-purple-900/40 hover:bg-purple-800/60 text-purple-300 border border-purple-800/50 py-1.5 px-3 rounded text-xs transition"
                  >
                    Request Unmask
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {targetGrievance && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-2">Unmasking Justification Required</h3>
            <p className="text-xs text-slate-400 mb-4">You are about to unmask grievance {targetGrievance.id}. This action will be permanently recorded in the audit log.</p>
            <form onSubmit={handleUnlock}>
              <textarea 
                className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-sm text-slate-200 focus:border-purple-500 outline-none mb-4"
                rows="3"
                placeholder="Reason for unmasking..."
                value={reason}
                onChange={e => setReason(e.target.value)}
                required
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setTargetGrievance(null)} className="px-4 py-2 rounded text-slate-400 hover:text-slate-200 transition text-sm">Cancel</button>
                <button type="submit" className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded font-bold transition text-sm flex items-center gap-2"><Unlock className="h-4 w-4"/> Unmask</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
