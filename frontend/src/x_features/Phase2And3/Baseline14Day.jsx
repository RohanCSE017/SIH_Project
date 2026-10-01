import React, { useState, useEffect } from 'react';
import { Activity, TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';

export function Baseline14Day({ officerId, currentUser }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!officerId) return;
    
    setLoading(true);
    fetch(`/api/personnel/${officerId}/risk`, {
      headers: {
        'x-role': currentUser.role,
        'x-user-id': currentUser.id
      }
    })
    .then(res => res.json())
    .then(resData => {
      setData(resData);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [officerId, currentUser]);

  if (loading) {
    return <div className="text-xs text-slate-500 animate-pulse mt-4">Loading historical telemetry...</div>;
  }

  if (!data || data.error) {
    return null; // Not authorized or error
  }

  const { baselines, deviations, trend_7d, data_confidence } = data;
  if (!baselines) return null;

  const getTrendIcon = (trend) => {
    if (trend === 'Rising') return <TrendingUp className="h-3 w-3 text-rose-400" />;
    if (trend === 'Falling') return <TrendingDown className="h-3 w-3 text-emerald-400" />;
    return <Minus className="h-3 w-3 text-slate-400" />;
  };

  const getDevColor = (val, inv) => {
    if (val === 0) return 'text-slate-400';
    const isBad = inv ? val < 0 : val > 0;
    return isBad ? 'text-rose-400 font-bold' : 'text-emerald-400';
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mt-6 animate-fade-in shadow-xl relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-indigo-500"></div>
      
      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="h-4 w-4 text-purple-400" /> 14-Day Personal Baseline
          </h4>
          <p className="text-[10px] text-slate-400 mt-0.5">Deviation from their OWN historical normal</p>
        </div>
        
        {data_confidence === "Low confidence" ? (
          <div className="flex items-center gap-1 bg-amber-950/40 border border-amber-900/50 text-amber-400 text-[9px] px-2 py-1 rounded">
            <AlertCircle className="h-3 w-3" /> &lt;3 Days Data (Low Confidence)
          </div>
        ) : (
          <div className="flex items-center gap-1 bg-emerald-950/40 border border-emerald-900/50 text-emerald-400 text-[9px] px-2 py-1 rounded">
            High Confidence
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/50">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Resting HR</p>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-slate-200">{baselines.rhr}</span>
            <span className={`text-xs flex items-center gap-0.5 ${getDevColor(deviations.rhr, false)}`}>
              {deviations.rhr > 0 ? '+' : ''}{deviations.rhr}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[9px] text-slate-500 mt-2 border-t border-slate-800 pt-1">
            7d Trend: {getTrendIcon(trend_7d)} <span className="text-slate-300">{trend_7d}</span>
          </div>
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/50">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">HRV Proxy</p>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-slate-200">{baselines.hrv}</span>
            <span className={`text-xs flex items-center gap-0.5 ${getDevColor(deviations.hrv, true)}`}>
              {deviations.hrv > 0 ? '+' : ''}{deviations.hrv}
            </span>
          </div>
        </div>

        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/50">
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Avg Sleep</p>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold text-slate-200">{baselines.sleep}h</span>
            <span className={`text-xs flex items-center gap-0.5 ${getDevColor(deviations.sleep, true)}`}>
              {deviations.sleep > 0 ? '+' : ''}{deviations.sleep}h
            </span>
          </div>
        </div>
      </div>
      
      <p className="text-[9px] text-slate-500 mt-3 italic text-center">
        Metric: True concern arises when an individual significantly deviates from their own baseline, regardless of population average.
      </p>
    </div>
  );
}
