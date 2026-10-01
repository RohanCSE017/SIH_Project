import React, { useState, useEffect } from 'react';
import { QrCode, PhoneForwarded, Users, Award, EyeOff, MessageSquare, Map, GitBranch, MapPin, Search, TrendingUp, CheckSquare } from 'lucide-react';
import { logAuditEvent } from '../../lib/permissions';
export { Baseline14Day } from './Baseline14Day.jsx';
export { WearableSyncPanel } from './WearableSyncPanel.jsx';

// --- F11 & F12: Roster Tags ---
export function RosterTags({ person }) {
  const isPostLeave = person.daysSinceLeave !== undefined && person.daysSinceLeave < 14;
  const isPostMission = person.nightPatrols !== undefined && person.nightPatrols > 3;

  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {isPostLeave && (
        <span className="bg-blue-900/50 text-blue-300 border border-blue-800 text-[8px] px-1.5 py-0.5 rounded-sm uppercase tracking-wider font-semibold">
          D1-14 Watch
        </span>
      )}
      {isPostMission && (
        <span className="bg-indigo-900/50 text-indigo-300 border border-indigo-800 text-[8px] px-1.5 py-0.5 rounded-sm uppercase tracking-wider font-semibold">
          Decompression
        </span>
      )}
    </div>
  );
}

// --- F8, F10, F15, F16, F18: Personnel Extras ---
export function PersonnelExtras({ activeSoldier }) {
  const [showQR, setShowQR] = useState(false);
  const [showBuddy, setShowBuddy] = useState(false);
  const [buddyName, setBuddyName] = useState('');

  const handleBuddySubmit = (e) => {
    e.preventDefault();
    const existing = JSON.parse(localStorage.getItem('sankalp.x.peer_nominations') || '[]');
    existing.push({ id: Date.now(), nominator: activeSoldier.id, nominee: buddyName, timestamp: new Date().toISOString() });
    localStorage.setItem('sankalp.x.peer_nominations', JSON.stringify(existing));
    setShowBuddy(false);
    alert('Peer nomination submitted. A Welfare Officer will review.');
  };

  return (
    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4 mt-4 animate-fade-in">
      {/* F15: Gamified Streaks */}
      <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-800">
        <div className="flex items-center gap-2">
          <div className="bg-amber-500/20 p-1.5 rounded-full">
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Check-in Streak</p>
            <p className="text-sm font-bold text-slate-200">14 Days</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[9px] text-slate-500 uppercase tracking-wider">Next Milestone</p>
          <p className="text-[10px] text-emerald-400 font-bold">21 Days (Gold Badge)</p>
        </div>
      </div>

      <div className="bg-slate-900 p-3 rounded-lg border border-slate-800">
        <div className="flex justify-between items-center mb-1">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Response Fatigue Confidence</p>
          <span className="text-[10px] text-amber-400 font-bold">Adjusting...</span>
        </div>
        <p className="text-[9px] text-slate-500 italic mb-2">
          AI detected pattern repetition in surveys. Automatically shifting weight to passive telemetry (Wearables) for next 72h.
        </p>
        <div className="flex h-1.5 w-full rounded-full overflow-hidden">
          <div className="bg-indigo-500 h-full" style={{width: '75%'}} title="Passive Telemetry Weight"></div>
          <div className="bg-amber-500 h-full" style={{width: '25%'}} title="Survey Weight"></div>
        </div>
        <div className="flex justify-between text-[8px] text-slate-500 mt-1 uppercase">
          <span>75% Passive (Biometrics)</span>
          <span>25% Active (Survey)</span>
        </div>
      </div>

      {/* F16: Privacy Mode Toggle (Mock) */}
      <div className="flex justify-between items-center">
        <p className="text-xs text-slate-400 flex items-center gap-1.5"><EyeOff className="h-3.5 w-3.5" /> Data Minimization Mode</p>
        <button className="bg-slate-800 border border-slate-700 text-[10px] px-2 py-1 rounded text-slate-300 hover:bg-slate-700 transition">Enable</button>
      </div>

      {/* Grid of Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button 
          onClick={() => setShowQR(!showQR)}
          className="bg-indigo-950/40 border border-indigo-900/50 hover:bg-indigo-900/60 text-indigo-400 text-[11px] py-2 rounded-lg transition flex items-center justify-center gap-1.5 font-semibold"
        >
          <QrCode className="h-3.5 w-3.5" /> {showQR ? 'Hide Sync QR' : 'Mesh Sync QR'}
        </button>
        <button 
          onClick={() => setShowBuddy(!showBuddy)}
          className="bg-purple-950/40 border border-purple-900/50 hover:bg-purple-900/60 text-purple-400 text-[11px] py-2 rounded-lg transition flex items-center justify-center gap-1.5 font-semibold"
        >
          <Users className="h-3.5 w-3.5" /> Nominate Buddy
        </button>
      </div>

      {showQR && (
        <div className="bg-white p-4 rounded-xl flex flex-col items-center justify-center space-y-2 animate-fade-in">
          {/* Mock QR code using CSS blocks */}
          <div className="w-24 h-24 grid grid-cols-4 grid-rows-4 gap-1">
            {Array.from({length: 16}).map((_, i) => (
              <div key={i} className={`rounded-sm ${Math.random() > 0.4 ? 'bg-slate-900' : 'bg-slate-200'}`} />
            ))}
          </div>
          <p className="text-[10px] text-slate-600 font-bold text-center">Scan to relay encrypted telemetry <br/>(Simulated Mesh Offline Sync)</p>
        </div>
      )}

      {showBuddy && (
        <form onSubmit={handleBuddySubmit} className="bg-slate-900 p-3 rounded-lg border border-slate-700 animate-fade-in space-y-2">
          <p className="text-[10px] text-slate-400">Nominate a fellow soldier who might be struggling or deserves recognition.</p>
          <input 
            type="text" 
            placeholder="Enter Buddy Name / ID" 
            value={buddyName}
            onChange={(e) => setBuddyName(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200"
            required
          />
          <button type="submit" className="w-full bg-purple-600 hover:bg-purple-500 text-white text-[11px] py-1.5 rounded transition font-bold">Submit Nomination</button>
        </form>
      )}

      {/* F18: Integrated Grievance Status tracker */}
      <div className="pt-2 border-t border-slate-800">
        <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5 text-blue-400" /> Active Grievance Status</h4>
        <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex justify-between items-center">
          <div>
            <p className="text-[10px] text-slate-300 font-bold">Leave Request Denial Review</p>
            <p className="text-[9px] text-slate-500">Filed 3 days ago</p>
          </div>
          <span className="bg-blue-900/40 text-blue-400 border border-blue-800 px-2 py-0.5 rounded text-[9px] uppercase tracking-wider font-bold">Under Review</span>
        </div>
      </div>
    </div>
  );
}

// --- F9: Tele-MANAS Referral Desk (Medical) ---
export function ReferralDesk({ personnelList }) {
  const highRisk = personnelList.filter(p => p.riskLevel === 'Critical' || p.riskLevel === 'High');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2 mb-4">
        <PhoneForwarded className="h-5 w-5 text-rose-500" /> External Referral Desk (Tele-MANAS)
      </h3>
      <p className="text-xs text-slate-400 mb-4">
        The following personnel have sustained High/Critical risk states and may require escalation to Base Hospital or Tele-MANAS (14416).
      </p>
      
      <div className="space-y-3">
        {highRisk.length === 0 ? (
          <p className="text-xs text-emerald-400 italic">No critical referrals pending.</p>
        ) : (
          highRisk.map(p => (
            <div key={p.id} className="flex justify-between items-center bg-slate-950 p-3 rounded-lg border border-slate-800 hover:border-rose-900/50 transition">
              <div>
                <p className="text-sm font-bold text-slate-200">{p.name} <span className="text-[10px] text-slate-500 font-normal">({p.id})</span></p>
                <p className="text-[10px] text-rose-400 mt-0.5">Risk Level: {p.riskLevel} | Stress Score: {p.stressScore}/100</p>
              </div>
              <button 
                onClick={() => alert(`Standardized Referral PDF generated for ${p.name}`)}
                className="bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs px-3 py-1.5 rounded transition font-semibold flex items-center gap-1.5"
              >
                Generate Referral <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

import { ChevronRight } from 'lucide-react';

// --- F13: Unit Readiness Heatmap (Command) ---
export function UnitReadinessHeatmap() {
  // Static mock data for the heatmap
  const units = ['Alpha Co.', 'Bravo Co.', 'Charlie Co.', 'Delta Platoon', 'Echo Sq.'];
  const risks = ['Low Risk', 'Moderate', 'High', 'Critical'];
  
  const generateColor = (riskIdx, val) => {
    if (val === 0) return 'bg-slate-900';
    if (riskIdx === 0) return 'bg-emerald-900/40 text-emerald-400';
    if (riskIdx === 1) return 'bg-amber-900/40 text-amber-400';
    if (riskIdx === 2) return 'bg-orange-900/60 text-orange-400';
    return 'bg-rose-900/80 text-rose-300 font-bold';
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
        <Map className="h-5 w-5 text-indigo-400" /> Unit Readiness & Deployment Heatmap
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-center border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-left text-slate-500 border-b border-slate-800">Unit Name</th>
              {risks.map(r => <th key={r} className="p-2 text-slate-400 border-b border-slate-800">{r}</th>)}
            </tr>
          </thead>
          <tbody>
            {units.map((u, i) => (
              <tr key={u}>
                <td className="p-2 text-left font-semibold text-slate-300 border-b border-slate-800/50">{u}</td>
                {risks.map((r, j) => {
                  // Mock distribution
                  const val = j === 0 ? 40 + i*5 : j === 1 ? 10 + i*2 : j === 2 ? Math.max(0, 5 - i) : Math.max(0, 2 - i);
                  return (
                    <td key={r} className="p-1 border-b border-slate-800/50">
                      <div className={`w-full py-1.5 rounded ${generateColor(j, val)}`}>
                        {val}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- F14: Decision Tree Fallback Toggle (Admin) ---
export function DecisionTreeToggle({ personnelList }) {
  const [showTree, setShowTree] = useState(false);

  // Mock divergence
  const divergentCases = personnelList.filter(p => p.id === 'P003' || p.id === 'P007');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-emerald-500" /> Fallback Decision-Tree Engine
        </h3>
        <button 
          onClick={() => setShowTree(!showTree)}
          className={`px-3 py-1.5 rounded text-xs font-bold transition ${showTree ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
        >
          {showTree ? 'Disable Fallback View' : 'Enable Fallback View'}
        </button>
      </div>

      <p className="text-xs text-slate-400 mb-4">
        SANKALP maintains a purely rules-based fallback engine (no ML) to guarantee offline functionality on low-power edge nodes. 
        When enabled, see where the ML model diverged from the rigid decision tree.
      </p>

      {showTree && (
        <div className="space-y-3 animate-fade-in">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Detected Divergences (ML vs Rules)</h4>
          {divergentCases.map(p => (
            <div key={p.id} className="grid grid-cols-3 gap-4 bg-slate-950 p-3 rounded-lg border border-emerald-900/30">
              <div className="col-span-1 border-r border-slate-800">
                <p className="text-sm font-bold text-slate-200">{p.name}</p>
                <p className="text-[10px] text-slate-500">{p.id}</p>
              </div>
              <div className="col-span-1 border-r border-slate-800 px-2">
                <p className="text-[10px] text-purple-400 font-bold uppercase tracking-wider mb-1">Fused ML Prediction</p>
                <p className="text-xs text-slate-300">{p.riskLevel}</p>
                <p className="text-[9px] text-slate-500 mt-1">Found subtle correlation in HRV + sleep debt</p>
              </div>
              <div className="col-span-1 px-2">
                <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-1">Decision Tree Fallback</p>
                <p className="text-xs text-slate-300">Moderate</p>
                <p className="text-[9px] text-slate-500 mt-1">Rule: Sleep &gt; 4h AND No SOS = Moderate</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// --- F17: Command-level trend predictor (Command) ---
export function CommandTrendPredictor() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
        <TrendingUp className="h-5 w-5 text-indigo-400" /> 30-Day Predictive Unit Trend
      </h3>
      <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 text-center">
        <p className="text-xs text-slate-400 mb-2">Predicted Critical Exhuastion Risk in 30 days based on current workload velocity:</p>
        <div className="flex items-center justify-center gap-4">
          <div className="text-right">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Current</p>
            <p className="text-2xl font-bold text-emerald-400">4.2%</p>
          </div>
          <div className="h-px w-12 bg-slate-800" />
          <div className="text-left">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider">Forecast</p>
            <p className="text-2xl font-bold text-amber-500">8.7%</p>
          </div>
        </div>
        <p className="text-[10px] text-amber-400/80 mt-3 italic text-center">Intervention recommended for Bravo Co. to flatten the curve.</p>
      </div>
    </div>
  );
}

// --- F19: Pre-Deployment Screening Checklist (Medical) ---
export function PreDeploymentChecklist() {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
        <CheckSquare className="h-5 w-5 text-emerald-500" /> Pre-Deployment Clearing
      </h3>
      <p className="text-xs text-slate-400 mb-4">
        Generate batch screening certificates for upcoming tactical deployments. Only clears personnel currently at Low risk.
      </p>
      <button 
        onClick={() => alert("Batch screening initiated. 82% of Alpha Co. cleared. 18% flagged for secondary review.")}
        className="w-full bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/50 text-emerald-400 text-xs py-2 rounded transition font-bold"
      >
        Run Batch Screening
      </button>
    </div>
  );
}
