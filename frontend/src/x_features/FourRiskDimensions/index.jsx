import React, { useState } from 'react';
import { Activity, Battery, Heart, UserMinus } from 'lucide-react';

const deriveDimensions = (person) => {
  // Acute stress
  let acute = 'Low';
  if (person.rhr > 85 || person.stressScore > 80) acute = 'High';
  else if (person.rhr > 75 || person.stressScore > 60) acute = 'Moderate';

  // Burnout
  let burnout = 'Low';
  if (person.sleepHours < 5 || person.consecutiveShifts > 7) burnout = 'High';
  else if (person.sleepHours < 6.5 || person.consecutiveShifts > 4) burnout = 'Moderate';

  // Emotional fatigue (we use some proxy values from their riskLevel/stress)
  let emotional = 'Low';
  if (person.riskLevel === 'Critical') emotional = 'High';
  else if (person.riskLevel === 'High') emotional = 'Moderate';

  // Welfare concern
  let welfare = 'Low';
  if (person.status === 'Restricted') welfare = 'High';
  else if (person.riskLevel === 'Moderate') welfare = 'Moderate';

  return { acute, burnout, emotional, welfare };
};

const DimensionCard = ({ title, level, icon: Icon, drivers }) => {
  const colors = {
    'Low': 'text-emerald-400 bg-emerald-950/20 border-emerald-900/40',
    'Moderate': 'text-amber-400 bg-amber-950/20 border-amber-900/40',
    'High': 'text-rose-400 bg-rose-950/20 border-rose-900/40'
  };

  return (
    <div className={`p-3 rounded-xl border ${colors[level]} flex flex-col justify-between`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4" />
        <span className="text-[10px] font-bold uppercase tracking-wider">{title}</span>
      </div>
      <div>
        <div className="text-lg font-bold mb-1">{level}</div>
        <div className="text-[9px] opacity-80 leading-tight">
          {drivers.map((d, i) => <div key={i}>• {d}</div>)}
        </div>
      </div>
    </div>
  );
};

export function OfficerRiskDimensions({ officer, currentUser }) {
  const [isFlagOn] = useState(true);

  if (!isFlagOn || !officer || (currentUser.role !== 'medical' && currentUser.role !== 'welfare')) {
    return null;
  }

  const dims = deriveDimensions(officer);

  return (
    <div className="mt-6">
      <h4 className="text-xs font-semibold text-slate-300 mb-3 uppercase tracking-wider flex items-center gap-2">
        <Activity className="h-4 w-4 text-purple-400" />
        Four Risk Dimensions
      </h4>
      <div className="grid grid-cols-2 gap-3">
        <DimensionCard title="Acute Stress" level={dims.acute} icon={Activity} drivers={['Physiological dev', 'Recent self-report']} />
        <DimensionCard title="Burnout" level={dims.burnout} icon={Battery} drivers={['Duty burden', 'Sleep debt']} />
        <DimensionCard title="Emotional Fatigue" level={dims.emotional} icon={Heart} drivers={['Engagement trend']} />
        <DimensionCard title="Welfare Concern" level={dims.welfare} icon={UserMinus} drivers={['Leave flags', 'Family gap']} />
      </div>
    </div>
  );
}

export function CommanderRiskAggregate({ personnelList, currentUser }) {
  const [isFlagOn] = useState(true);

  if (!isFlagOn || currentUser.role !== 'command') {
    return null;
  }

  // Count High/Moderate per dimension
  let counts = { acute: 0, burnout: 0, emotional: 0, welfare: 0 };
  personnelList.forEach(p => {
    const dims = deriveDimensions(p);
    if (dims.acute === 'High' || dims.acute === 'Moderate') counts.acute++;
    if (dims.burnout === 'High' || dims.burnout === 'Moderate') counts.burnout++;
    if (dims.emotional === 'High' || dims.emotional === 'Moderate') counts.emotional++;
    if (dims.welfare === 'High' || dims.welfare === 'Moderate') counts.welfare++;
  });

  // k-anonymity
  const formatCount = (c) => (c > 0 && c < 5) ? '<5' : c;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-lg animate-fade-in mt-6">
      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2 mb-4">
        <Activity className="h-4 w-4 text-purple-500" /> Unit Risk Dimensions Aggregate
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Acute Stress</p>
          <p className="text-xl font-bold text-amber-500">{formatCount(counts.acute)}</p>
        </div>
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Burnout</p>
          <p className="text-xl font-bold text-rose-500">{formatCount(counts.burnout)}</p>
        </div>
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Emotional</p>
          <p className="text-xl font-bold text-purple-400">{formatCount(counts.emotional)}</p>
        </div>
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Welfare</p>
          <p className="text-xl font-bold text-blue-400">{formatCount(counts.welfare)}</p>
        </div>
      </div>
      <p className="text-[9px] text-slate-500 mt-3 text-center italic">Aggregate only. Groups &lt;5 are suppressed. Not for disciplinary use.</p>
    </div>
  );
}
