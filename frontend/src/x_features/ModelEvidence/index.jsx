import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AlertTriangle, TrendingUp } from 'lucide-react';

export function ModelEvidencePanel() {
  const [data, setData] = useState([]);
  const [isFlagOn] = useState(true);

  useEffect(() => {
    if (!isFlagOn) return;
    fetch('/x_model_evidence.json')
      .then(r => r.json())
      .then(json => setData(json))
      .catch(e => console.error(e));
  }, [isFlagOn]);

  if (!isFlagOn || data.length === 0) return null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl animate-fade-in mt-6">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="h-6 w-6 text-purple-500" />
        <h3 className="text-lg font-bold text-slate-100">Model Evidence & Baseline Comparison</h3>
      </div>
      
      <div className="bg-amber-950/30 border border-amber-900/50 p-3 rounded-lg mb-6 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/80 leading-relaxed">
          <strong className="text-amber-400">Synthetic data.</strong> These numbers show the pipeline works and that fusing signals helps; they are not real-world accuracy. Validation requires a governed pilot.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-3">Model Baseline</th>
                <th className="p-3 text-right">Sensitivity</th>
                <th className="p-3 text-right">Specificity</th>
                <th className="p-3 text-right">PR-AUC</th>
                <th className="p-3 text-right">AUROC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              {data.map((row, i) => (
                <tr key={i} className={row.model.includes('Fused') ? 'bg-purple-900/10' : ''}>
                  <td className="p-3 font-semibold text-slate-200 flex items-center gap-2">
                    {row.model}
                    {row.model.includes('Fused') && <span className="bg-purple-600 text-white text-[8px] px-1.5 rounded-full">PRODUCTION</span>}
                  </td>
                  <td className="p-3 text-right text-emerald-400">{row.sensitivity}%</td>
                  <td className="p-3 text-right text-emerald-400">{row.specificity}%</td>
                  <td className="p-3 text-right text-blue-400">{row.pr_auc}</td>
                  <td className="p-3 text-right text-blue-400">{row.auroc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="h-64 bg-slate-950 rounded-xl border border-slate-800 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="model" stroke="#64748b" fontSize={10} tick={{fill: '#94a3b8'}} />
              <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
              <Tooltip cursor={{fill: '#1e293b'}} contentStyle={{backgroundColor: '#0f172a', borderColor: '#1e293b', fontSize: '11px'}} />
              <Legend wrapperStyle={{fontSize: '10px'}} />
              <Bar dataKey="sensitivity" name="Sensitivity (%)" fill="#34d399" radius={[2, 2, 0, 0]} />
              <Bar dataKey="specificity" name="Specificity (%)" fill="#60a5fa" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
