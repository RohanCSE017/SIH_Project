import React, { useState, useEffect } from 'react';
import { AlertCircle, Clock, CheckCircle2, AlertTriangle, Shield } from 'lucide-react';
import { logAuditEvent } from '../../lib/permissions';

const ALERTS_KEY = 'sankalp.x.tiered_alerts';

// Seed some initial alerts for demo purposes if empty
const seedAlerts = () => {
  const existing = localStorage.getItem(ALERTS_KEY);
  if (existing) return;
  const initial = [
    {
      id: 'ALT-1',
      personnelId: 'P001',
      tier: 'T3',
      drivers: ['High Fatigue', 'Recent SOS Alert'],
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString(), // 2 hours left
      status: 'open',
      assignedTo: 'medical',
    },
    {
      id: 'ALT-2',
      personnelId: 'P002',
      tier: 'T2',
      drivers: ['Sustained Moderate Stress', 'Low Sleep'],
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString(), // 12 hours left
      status: 'open',
      assignedTo: 'medical',
    },
    {
      id: 'ALT-3',
      personnelId: 'P005',
      tier: 'T1',
      drivers: ['Consecutive Shifts', 'Reduced HRV'],
      deadline: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(), // Overdue
      status: 'open',
      assignedTo: 'welfare',
    }
  ];
  localStorage.setItem(ALERTS_KEY, JSON.stringify(initial));
};

export function TieredAlertsInbox({ currentUser }) {
  const [alerts, setAlerts] = useState([]);
  const [isFlagOn] = useState(true);

  useEffect(() => {
    if (!isFlagOn) return;
    seedAlerts();
    
    const loadAlerts = () => {
      try {
        const data = JSON.parse(localStorage.getItem(ALERTS_KEY) || '[]');
        // Auto-escalation logic
        const now = new Date();
        let changed = false;
        const escalated = data.map(alert => {
          if (alert.status === 'open' && new Date(alert.deadline) < now) {
            // Escalate if overdue
            if (alert.assignedTo === 'welfare') {
              alert.assignedTo = 'medical';
              changed = true;
              logAuditEvent(`Alert ${alert.id} auto-escalated to medical due to SLA breach.`);
            } else if (alert.assignedTo === 'medical') {
              alert.assignedTo = 'admin';
              changed = true;
              logAuditEvent(`Alert ${alert.id} auto-escalated to admin due to SLA breach.`);
            }
          }
          return alert;
        });
        if (changed) localStorage.setItem(ALERTS_KEY, JSON.stringify(escalated));
        
        // Filter for current user role
        setAlerts(escalated.filter(a => a.assignedTo === currentUser.role && a.status === 'open'));
      } catch (e) {}
    };

    loadAlerts();
    const interval = setInterval(loadAlerts, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, [currentUser, isFlagOn]);

  if (!isFlagOn || (currentUser.role !== 'medical' && currentUser.role !== 'welfare' && currentUser.role !== 'admin')) {
    return null;
  }

  const handleResolve = (id) => {
    try {
      const data = JSON.parse(localStorage.getItem(ALERTS_KEY) || '[]');
      const updated = data.map(a => a.id === id ? { ...a, status: 'resolved' } : a);
      localStorage.setItem(ALERTS_KEY, JSON.stringify(updated));
      setAlerts(updated.filter(a => a.assignedTo === currentUser.role && a.status === 'open'));
      logAuditEvent(`Alert ${id} resolved by ${currentUser.role}`);
    } catch(e) {}
  };

  if (alerts.length === 0) return null;

  return (
    <div className="mb-6 bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg animate-fade-in">
      <h3 className="text-sm font-bold flex items-center gap-2 mb-4 text-slate-100">
        <Bell className="h-4 w-4 text-rose-500" /> Action Required: Tiered Alerts Inbox ({alerts.length})
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {alerts.map(alert => {
          const isOverdue = new Date(alert.deadline) < new Date();
          const tierColors = {
            'T1': 'bg-amber-950/40 border-amber-900/50 text-amber-400',
            'T2': 'bg-orange-950/40 border-orange-900/50 text-orange-400',
            'T3': 'bg-rose-950/40 border-rose-900/50 text-rose-400'
          };
          const tierLabels = { 'T1': 'Advisory', 'T2': 'Priority', 'T3': 'Urgent' };
          
          return (
            <div key={alert.id} className={`p-3 rounded-lg border ${tierColors[alert.tier]}`}>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="font-bold text-xs bg-slate-950/50 px-2 py-0.5 rounded">{alert.tier} - {tierLabels[alert.tier]}</span>
                  <p className="text-[10px] text-slate-300 mt-1 font-mono">{alert.personnelId}</p>
                </div>
                {isOverdue ? (
                  <span className="text-[9px] font-bold text-rose-500 flex items-center gap-1"><AlertTriangle className="h-3 w-3"/> OVERDUE</span>
                ) : (
                  <span className="text-[9px] text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3"/> Pending</span>
                )}
              </div>
              <div className="text-[10px] text-slate-300 mb-3 space-y-0.5">
                {alert.drivers.map((d, i) => <p key={i}>• {d}</p>)}
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleResolve(alert.id)} className="flex-1 bg-slate-900 hover:bg-slate-800 text-[10px] py-1.5 rounded flex items-center justify-center gap-1 transition">
                  <CheckCircle2 className="h-3 w-3" /> Resolve
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Separate import so we don't break lucide-react destructuring above
import { Bell } from 'lucide-react';

export function CommanderAlertAggregate({ currentUser }) {
  const [counts, setCounts] = useState({ open: 0, overdue: 0 });
  const [isFlagOn] = useState(true);

  useEffect(() => {
    if (!isFlagOn || currentUser.role !== 'command') return;
    try {
      const data = JSON.parse(localStorage.getItem(ALERTS_KEY) || '[]');
      const now = new Date();
      let openCount = 0;
      let overdueCount = 0;
      data.forEach(a => {
        if (a.status === 'open') {
          openCount++;
          if (new Date(a.deadline) < now) overdueCount++;
        }
      });
      // k-anonymity for commanders (group < 5 shown as "<5")
      setCounts({
        open: openCount > 0 && openCount < 5 ? '<5' : openCount,
        overdue: overdueCount > 0 && overdueCount < 5 ? '<5' : overdueCount
      });
    } catch(e) {}
  }, [currentUser, isFlagOn]);

  if (!isFlagOn || currentUser.role !== 'command') return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex justify-between items-center animate-fade-in shadow-md mb-6">
      <div className="flex items-center gap-3">
        <Shield className="h-5 w-5 text-indigo-400" />
        <div>
          <h4 className="text-xs font-bold text-slate-200">Unit Alert Aggregate</h4>
          <p className="text-[10px] text-slate-500">Tiered health & welfare signals</p>
        </div>
      </div>
      <div className="flex gap-4 text-center">
        <div>
          <p className="text-xl font-bold text-slate-300">{counts.open}</p>
          <p className="text-[9px] uppercase text-slate-500 font-semibold tracking-wider">Active</p>
        </div>
        <div>
          <p className="text-xl font-bold text-rose-500">{counts.overdue}</p>
          <p className="text-[9px] uppercase text-rose-500/70 font-semibold tracking-wider">Overdue</p>
        </div>
      </div>
    </div>
  );
}
