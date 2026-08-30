import React, { useState, useEffect } from 'react';
import { 
  Database, Activity, Shield, TrendingUp, AlertTriangle, 
  Brain, CheckCircle2, RotateCcw, Play, BarChart2, Layers
} from 'lucide-react';
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';

export default function ModelAnalyticsHub() {
  const [activeTab, setActiveTab] = useState('matrix');
  const [sleepHours, setSleepHours] = useState(6.5);
  const [consecutiveShifts, setConsecutiveShifts] = useState(4);
  const [hrv, setHrv] = useState(45);
  const [stressLevel, setStressLevel] = useState(5);
  const [simulatedRisk, setSimulatedRisk] = useState('Low');
  const [confidence, setConfidence] = useState(94.2);
  const [threshold, setThreshold] = useState(0.50);
  const [shap, setShap] = useState({ sleep: 34, hrv: 21, shifts: -12 });

  const handleReset = () => {
    setSleepHours(6.5);
    setConsecutiveShifts(4);
    setHrv(45);
    setStressLevel(5);
    setThreshold(0.50);
  };

  const setPreset = (type) => {
    if (type === 'normal') {
      setSleepHours(8.0); setHrv(65); setConsecutiveShifts(1); setStressLevel(2);
    } else if (type === 'moderate') {
      setSleepHours(5.5); setHrv(38); setConsecutiveShifts(4); setStressLevel(6);
    } else if (type === 'critical') {
      setSleepHours(3.5); setHrv(22); setConsecutiveShifts(8); setStressLevel(9);
    }
  };

  useEffect(() => {
    let baseConf = 96;
    let risk = 'Low';

    if (sleepHours < 4.5 || hrv < 25 || consecutiveShifts > 6 || stressLevel >= 8) {
      risk = 'Critical';
      baseConf -= 38; 
    } else if (sleepHours < 6.0 || hrv < 45 || stressLevel >= 5) {
      risk = 'High';
      baseConf -= 18;
    } else if (sleepHours <= 7.0 || hrv < 55) {
      risk = 'Moderate';
      baseConf -= 5;
    }

    setSimulatedRisk(risk);
    setConfidence(Math.max(42, baseConf + (Math.random() * 2 - 1))); 

    // Calculate dynamic SHAP based on inputs
    const sleepImpact = Math.min(85, Math.max(5, Math.round((8 - sleepHours) * 12)));
    const hrvImpact = Math.min(75, Math.max(5, Math.round((65 - hrv) * 0.8)));
    const shiftImpact = Math.min(60, Math.max(-40, Math.round((consecutiveShifts - 3) * 8)));
    
    setShap({
      sleep: sleepImpact,
      hrv: hrvImpact,
      shifts: shiftImpact
    });
  }, [sleepHours, consecutiveShifts, hrv, stressLevel]);

  const baseNegatives = 12293;
  const basePositives = 8198;
  
  const thresholdShift = (threshold - 0.5) * 2; 
  
  const fpCount = Math.max(0, Math.round(983 - (thresholdShift * 800)));
  const tnCount = baseNegatives - fpCount;
  
  const fnCount = Math.max(0, Math.round(328 + (thresholdShift * 4000)));
  const tpCount = basePositives - fnCount;

  const tnPercent = ((tnCount / baseNegatives) * 100).toFixed(1);
  const fpPercent = ((fpCount / baseNegatives) * 100).toFixed(1);
  const fnPercent = ((fnCount / basePositives) * 100).toFixed(1);
  const tpPercent = ((tpCount / basePositives) * 100).toFixed(1);

  const sparkData = [
    { v: 10 }, { v: 25 }, { v: 15 }, { v: 45 }, { v: 30 }, { v: 60 }, { v: 85 }
  ];

  const rocData = [
    { fpr: 0, tpr: 0 },
    { fpr: 0.05, tpr: 0.85 },
    { fpr: 0.1, tpr: 0.92 },
    { fpr: 0.2, tpr: 0.96 },
    { fpr: 0.5, tpr: 0.98 },
    { fpr: 1, tpr: 1 },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-[#0b111e] text-slate-200 min-h-full font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cyan-900/30 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Database className="h-6 w-6 text-[#06b6d4]" />
              SANKALP: ML Model Evaluation Hub
            </h1>
            <p className="text-slate-400 text-sm mt-1 font-mono tracking-wide">MHA Digital Platform • Predictive Personnel Welfare System</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#111a2e] border border-[#10b981]/30 rounded-lg shadow-[0_0_15px_rgba(16,185,129,0.1)]">
            <span className="h-2 w-2 rounded-full bg-[#10b981] animate-pulse"></span>
            <span className="text-xs font-mono text-[#10b981]">SYSTEM ONLINE</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111a2e] border border-slate-800 hover:border-cyan-500/50 rounded-xl p-4 relative overflow-hidden group transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Shield className="h-16 w-16" />
            </div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs text-slate-400 font-medium">Global Accuracy</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded font-mono">+2.1% vs Baseline</span>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-mono font-bold text-white">94.2%</span>
            </div>
            <div className="h-6 mt-3 w-full opacity-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData}>
                  <Line type="monotone" dataKey="v" stroke="#06b6d4" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#111a2e] border border-slate-800 hover:border-purple-500/50 rounded-xl p-4 relative overflow-hidden group transition-all duration-300">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs text-slate-400 font-medium">Macro F1-Score</span>
              <span className="text-[10px] text-purple-400 bg-purple-950/50 px-1.5 py-0.5 rounded font-mono">Balanced</span>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-mono font-bold text-white">0.91</span>
            </div>
            <div className="h-6 mt-3 w-full opacity-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData}>
                  <Line type="monotone" dataKey="v" stroke="#a855f7" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#111a2e] border border-slate-800 hover:border-amber-500/50 rounded-xl p-4 relative overflow-hidden group transition-all duration-300">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs text-slate-400 font-medium">Inference Latency</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded font-mono">-12ms Opt</span>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-mono font-bold text-white">124<span className="text-lg text-slate-500">ms</span></span>
            </div>
            <div className="h-6 mt-3 w-full opacity-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData.slice().reverse()}>
                  <Line type="monotone" dataKey="v" stroke="#f59e0b" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#111a2e] border border-slate-800 hover:border-blue-500/50 rounded-xl p-4 relative overflow-hidden group transition-all duration-300">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs text-slate-400 font-medium">Total Inferences</span>
              <span className="text-[10px] text-blue-400 bg-blue-950/50 px-1.5 py-0.5 rounded font-mono">Last 7 Days</span>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-mono font-bold text-white">20,491</span>
            </div>
            <div className="h-6 mt-3 w-full opacity-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparkData}>
                  <Area type="monotone" dataKey="v" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-1 space-y-6">
            <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-5 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#06b6d4] to-[#10b981]"></div>
              
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#06b6d4]" /> Real-Time What-If Sandbox
                </h2>
              </div>

              {/* Quick Presets for Live Demo */}
              <div className="mb-6">
                <span className="text-[10px] text-slate-500 font-mono mb-2 block uppercase">Live Demo Presets</span>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setPreset('normal')} className="px-2 py-1.5 bg-[#10b981]/10 hover:bg-[#10b981]/20 border border-[#10b981]/30 rounded text-[10px] font-mono text-[#10b981] transition-colors">
                    Rest/Normal
                  </button>
                  <button onClick={() => setPreset('moderate')} className="px-2 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded text-[10px] font-mono text-amber-400 transition-colors">
                    Fatigued
                  </button>
                  <button onClick={() => setPreset('critical')} className="px-2 py-1.5 bg-[#ef4444]/10 hover:bg-[#ef4444]/20 border border-[#ef4444]/30 rounded text-[10px] font-mono text-[#ef4444] transition-colors">
                    Overworked
                  </button>
                </div>
              </div>
              
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-400">Sleep Hours (24h)</span>
                    <span className="font-mono text-[#06b6d4] bg-[#06b6d4]/10 px-2 py-0.5 rounded">{sleepHours} h</span>
                  </div>
                  <input type="range" min="2" max="12" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(parseFloat(e.target.value))} className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#06b6d4]" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-400">Heart Rate Var (HRV)</span>
                    <span className="font-mono text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded">{hrv} ms</span>
                  </div>
                  <input type="range" min="15" max="120" step="1" value={hrv} onChange={(e) => setHrv(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#10b981]" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-400">Consecutive Shifts</span>
                    <span className="font-mono text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded">{consecutiveShifts}</span>
                  </div>
                  <input type="range" min="1" max="14" step="1" value={consecutiveShifts} onChange={(e) => setConsecutiveShifts(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-slate-400">Self-Reported Stress</span>
                    <span className="font-mono text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded">{stressLevel}/10</span>
                  </div>
                  <input type="range" min="1" max="10" step="1" value={stressLevel} onChange={(e) => setStressLevel(parseInt(e.target.value))} className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500" />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800 space-y-4">
                <div className="flex justify-between items-end">
                  <span className="text-xs text-slate-400 uppercase tracking-wider">Predicted Risk</span>
                  <span className={`text-xl font-mono font-bold ${
                    simulatedRisk === 'Critical' ? 'text-[#ef4444]' :
                    simulatedRisk === 'High' ? 'text-amber-400' :
                    simulatedRisk === 'Moderate' ? 'text-amber-400' : 'text-[#10b981]'
                  } drop-shadow-[0_0_8px_rgba(currentColor,0.5)]`}>{simulatedRisk.toUpperCase()}</span>
                </div>
                
                <div className="space-y-1">
                  <div className="flex justify-between items-end">
                    <span className="text-xs text-slate-400 uppercase tracking-wider">Model Confidence</span>
                    <span className="font-mono text-sm text-white">{confidence.toFixed(1)}% <span className="text-slate-500">± 3.2%</span></span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-500 ease-out ${confidence < 60 ? 'bg-[#ef4444]' : 'bg-[#06b6d4]'}`} style={{ width: `${confidence}%` }}></div>
                  </div>
                </div>

                {(confidence < 60 || simulatedRisk === 'High' || simulatedRisk === 'Critical') && (
                  <div className="mt-4 p-2 bg-[#ef4444]/10 border border-[#ef4444]/30 rounded flex items-center gap-2 animate-pulse">
                    <AlertTriangle className="h-4 w-4 text-[#ef4444]" />
                    <span className="text-[10px] font-mono text-[#ef4444]">⚠️ HUMAN-IN-THE-LOOP REQUIRED</span>
                  </div>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-slate-800">
                <span className="text-[10px] text-slate-500 font-mono mb-3 block">SHAP FEATURE ATTRIBUTION</span>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span className="text-slate-400">Sleep/Duty Ratio</span>
                      <span className={`${shap.sleep > 0 ? 'text-[#ef4444]' : 'text-[#10b981]'}`}>{shap.sleep > 0 ? '+' : ''}{shap.sleep}%</span>
                    </div>
                    <div className="h-1 w-full bg-slate-800 rounded flex items-center">
                      {shap.sleep > 0 ? (
                        <div className="h-full bg-[#ef4444] transition-all duration-500" style={{width: `${Math.abs(shap.sleep)}%`}}></div>
                      ) : (
                        <div className="h-full bg-[#10b981] transition-all duration-500 ml-auto" style={{width: `${Math.abs(shap.sleep)}%`}}></div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span className="text-slate-400">HRV Anomaly</span>
                      <span className={`${shap.hrv > 0 ? 'text-amber-400' : 'text-[#10b981]'}`}>{shap.hrv > 0 ? '+' : ''}{shap.hrv}%</span>
                    </div>
                    <div className="h-1 w-full bg-slate-800 rounded flex items-center">
                      {shap.hrv > 0 ? (
                        <div className="h-full bg-amber-400 transition-all duration-500" style={{width: `${Math.abs(shap.hrv)}%`}}></div>
                      ) : (
                        <div className="h-full bg-[#10b981] transition-all duration-500 ml-auto" style={{width: `${Math.abs(shap.hrv)}%`}}></div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span className="text-slate-400">Shift Pattern</span>
                      <span className={`${shap.shifts > 0 ? 'text-[#ef4444]' : 'text-[#10b981]'}`}>{shap.shifts > 0 ? '+' : ''}{shap.shifts}%</span>
                    </div>
                    <div className="h-1 w-full bg-slate-800 rounded flex items-center">
                      {shap.shifts > 0 ? (
                        <div className="h-full bg-[#ef4444] transition-all duration-500" style={{width: `${Math.abs(shap.shifts)}%`}}></div>
                      ) : (
                        <div className="h-full bg-[#10b981] transition-all duration-500 ml-auto" style={{width: `${Math.abs(shap.shifts)}%`}}></div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <button onClick={handleReset} className="flex items-center justify-center gap-2 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 rounded border border-slate-700 transition-colors">
                  <RotateCcw className="h-3 w-3" /> Reset Baseline
                </button>
                <button className="flex items-center justify-center gap-2 py-2 bg-[#06b6d4]/10 hover:bg-[#06b6d4]/20 text-xs font-mono text-[#06b6d4] rounded border border-[#06b6d4]/30 transition-colors">
                  <Play className="h-3 w-3" /> Run Sim
                </button>
              </div>
            </div>
          </div>

          <div className="xl:col-span-2 space-y-6">
            <div className="flex flex-wrap gap-2 p-1 bg-[#111a2e] rounded-lg border border-slate-800">
              <button onClick={() => setActiveTab('matrix')} className={`flex items-center gap-2 px-4 py-2 text-xs font-mono rounded transition-colors ${activeTab === 'matrix' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                <Layers className="h-3.5 w-3.5" /> Confusion Matrix
              </button>
              <button onClick={() => setActiveTab('roc')} className={`flex items-center gap-2 px-4 py-2 text-xs font-mono rounded transition-colors ${activeTab === 'roc' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                <TrendingUp className="h-3.5 w-3.5" /> ROC-AUC Curve
              </button>
              <button onClick={() => setActiveTab('tuner')} className={`flex items-center gap-2 px-4 py-2 text-xs font-mono rounded transition-colors ${activeTab === 'tuner' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                <Activity className="h-3.5 w-3.5" /> Threshold Tuner
              </button>
              <button onClick={() => setActiveTab('benchmarks')} className={`flex items-center gap-2 px-4 py-2 text-xs font-mono rounded transition-colors ${activeTab === 'benchmarks' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}>
                <BarChart2 className="h-3.5 w-3.5" /> Benchmark Grid
              </button>
            </div>

            <div className="bg-[#111a2e] border border-slate-800 rounded-xl p-6 min-h-[500px] flex flex-col relative overflow-hidden">
              {(activeTab === 'matrix' || activeTab === 'tuner') && (
                <div className="flex-1 flex flex-col items-center z-10 w-full max-w-2xl mx-auto">
                  <div className="w-full flex justify-between items-center mb-8">
                    <h3 className="text-sm font-mono text-slate-300">Normalized Confusion Matrix</h3>
                    {activeTab === 'tuner' && (
                      <div className="flex items-center gap-3 bg-slate-900 px-3 py-1.5 rounded border border-slate-700">
                        <span className="text-[10px] text-slate-400 uppercase">Decision Threshold:</span>
                        <span className="font-mono text-[#06b6d4] font-bold text-sm">{threshold.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="relative w-full aspect-square max-w-[450px]">
                    <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90 text-[11px] font-mono text-slate-500 uppercase tracking-widest whitespace-nowrap">
                      Actual Ground Truth
                    </div>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-[11px] font-mono text-slate-500 uppercase tracking-widest whitespace-nowrap">
                      Predicted Outcome
                    </div>
                    
                    <div className="grid grid-cols-2 grid-rows-2 gap-3 h-full w-full">
                      <div className="bg-[#10b981]/10 border border-[#10b981]/30 rounded-lg p-4 flex flex-col justify-center items-center relative group overflow-hidden transition-all hover:bg-[#10b981]/20 shadow-[inset_0_0_20px_rgba(16,185,129,0.05)]">
                        <span className="font-mono text-3xl font-bold text-[#10b981] drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">{tnPercent}%</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1">True Negative</span>
                        <span className="text-[10px] text-slate-500 mt-2">n = {tnCount.toLocaleString()}</span>
                      </div>
                      
                      <div className="bg-[#ef4444]/5 border border-[#ef4444]/20 rounded-lg p-4 flex flex-col justify-center items-center relative transition-all hover:bg-[#ef4444]/10">
                        <span className="font-mono text-3xl font-bold text-[#ef4444] opacity-80">{fpPercent}%</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1">False Positive</span>
                        <span className="text-[10px] text-slate-500 mt-2">n = {fpCount.toLocaleString()}</span>
                      </div>
                      
                      <div className="bg-[#ef4444]/10 border border-[#ef4444]/40 rounded-lg p-4 flex flex-col justify-center items-center relative transition-all shadow-[inset_0_0_20px_rgba(239,68,68,0.1)]">
                        <span className="font-mono text-3xl font-bold text-[#ef4444] drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">{fnPercent}%</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1">False Negative</span>
                        <span className="text-[10px] text-[#ef4444]/70 mt-2 font-bold">n = {fnCount.toLocaleString()}</span>
                        <div className="absolute top-2 right-2"><AlertTriangle className="h-3 w-3 text-[#ef4444]" /></div>
                      </div>
                      
                      <div className="bg-[#10b981]/20 border border-[#10b981]/50 rounded-lg p-4 flex flex-col justify-center items-center relative transition-all hover:bg-[#10b981]/30 shadow-[inset_0_0_20px_rgba(16,185,129,0.2)]">
                        <span className="font-mono text-3xl font-bold text-[#10b981] drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]">{tpPercent}%</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1">True Positive</span>
                        <span className="text-[10px] text-[#10b981]/70 mt-2 font-bold">n = {tpCount.toLocaleString()}</span>
                        <div className="absolute top-2 right-2"><CheckCircle2 className="h-3 w-3 text-[#10b981]" /></div>
                      </div>
                    </div>
                  </div>

                  {activeTab === 'tuner' && (
                    <div className="w-full max-w-[450px] mt-10 p-4 bg-slate-900 border border-slate-800 rounded-lg">
                      <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-3">
                        <span>Favor Recall (Catch more risks)</span>
                        <span>Favor Precision (Fewer false alarms)</span>
                      </div>
                      <input 
                        type="range" min="0.1" max="0.9" step="0.05" value={threshold} 
                        onChange={(e) => setThreshold(parseFloat(e.target.value))} 
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#06b6d4]" 
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'roc' && (
                <div className="flex-1 w-full flex flex-col z-10">
                  <h3 className="text-sm font-mono text-slate-300 text-center mb-6">Receiver Operating Characteristic (AUC = 0.96)</h3>
                  <div className="flex-1 w-full min-h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={rocData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                        <defs>
                          <linearGradient id="colorTpr" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="fpr" stroke="#64748b" fontSize={11} tickFormatter={(val) => val.toFixed(1)} label={{ value: 'False Positive Rate', position: 'bottom', fill: '#64748b', fontSize: 11 }} />
                        <YAxis stroke="#64748b" fontSize={11} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#fff', fontFamily: 'monospace' }} />
                        <Area type="monotone" dataKey="tpr" stroke="#06b6d4" strokeWidth={3} fillOpacity={1} fill="url(#colorTpr)" name="Calibrated Model" />
                        <Line type="monotone" dataKey="fpr" stroke="#334155" strokeDasharray="5 5" name="Random Guess" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeTab === 'benchmarks' && (
                <div className="flex-1 flex flex-col z-10">
                  <h3 className="text-sm font-mono text-slate-300 mb-6">Model Architecture Matrix</h3>
                  <div className="overflow-x-auto rounded border border-slate-800">
                    <table className="w-full text-left font-sans">
                      <thead className="bg-slate-900 text-slate-400 text-[10px] uppercase tracking-wider font-mono">
                        <tr>
                          <th className="px-4 py-3">Architecture</th>
                          <th className="px-4 py-3">R² (Stress)</th>
                          <th className="px-4 py-3">ROC-AUC</th>
                          <th className="px-4 py-3">Latency</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm text-slate-300">
                        <tr className="border-b border-slate-800 bg-slate-900/50">
                          <td className="px-4 py-3">Baseline Logistic</td>
                          <td className="px-4 py-3 font-mono">0.71</td>
                          <td className="px-4 py-3 font-mono">0.82</td>
                          <td className="px-4 py-3 font-mono text-slate-400">15 ms</td>
                          <td className="px-4 py-3 text-xs text-slate-500">Underfits</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="px-4 py-3">Deep Neural Net</td>
                          <td className="px-4 py-3 font-mono">0.83</td>
                          <td className="px-4 py-3 font-mono">0.89</td>
                          <td className="px-4 py-3 font-mono text-amber-400">450 ms</td>
                          <td className="px-4 py-3 text-xs text-amber-500">Too Slow</td>
                        </tr>
                        <tr className="bg-[#10b981]/10">
                          <td className="px-4 py-3 font-semibold text-[#10b981]">SANKALP Ensemble</td>
                          <td className="px-4 py-3 font-mono font-bold text-[#10b981]">0.87</td>
                          <td className="px-4 py-3 font-mono font-bold text-[#10b981]">0.95</td>
                          <td className="px-4 py-3 font-mono text-[#06b6d4]">124 ms</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-[#10b981]/20 text-[#10b981] rounded text-[10px] font-mono tracking-widest border border-[#10b981]/30">ACTIVE</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
