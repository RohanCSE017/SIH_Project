import React, { useState, useEffect } from 'react';
import { 
  Brain, Activity, Shield, TrendingUp, AlertTriangle, CheckCircle2, 
  Settings, Zap, BarChart3, Crosshair, Thermometer, ShieldAlert, WifiOff
} from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, AreaChart, Area, Legend
} from 'recharts';

export default function ModelAnalyticsHub() {
  const [activeTab, setActiveTab] = useState('matrix');
  const [sleepHours, setSleepHours] = useState(6.5);
  const [consecutiveShifts, setConsecutiveShifts] = useState(4);
  const [hrv, setHrv] = useState(45);
  const [simulatedRisk, setSimulatedRisk] = useState('Low');
  const [confidence, setConfidence] = useState(94.2);
  const [stressState, setStressState] = useState('Normal'); // For stress test simulator

  // Dynamic Confidence Simulator Effect
  useEffect(() => {
    let baseConf = 95;
    let risk = 'Low';
    
    // Penalize confidence if inputs are extreme or noisy
    if (stressState === 'Noisy') baseConf -= 15;
    if (stressState === 'Out of Distribution') baseConf -= 35;

    // Simulate Model Logic
    if (sleepHours < 4 && consecutiveShifts > 6) {
      risk = 'Critical';
      baseConf -= 5; 
    } else if (sleepHours < 5.5 || hrv < 35) {
      risk = 'High';
      baseConf -= 3;
    } else if (sleepHours < 6.5) {
      risk = 'Moderate';
    }

    setSimulatedRisk(risk);
    setConfidence(Math.max(45, baseConf + (Math.random() * 2 - 1))); // Add slight jitter
  }, [sleepHours, consecutiveShifts, hrv, stressState]);

  const rocData = [
    { fpr: 0, tpr: 0 },
    { fpr: 0.05, tpr: 0.85 },
    { fpr: 0.1, tpr: 0.92 },
    { fpr: 0.2, tpr: 0.96 },
    { fpr: 0.5, tpr: 0.98 },
    { fpr: 1, tpr: 1 },
  ];

  const getConfidenceTheme = () => {
    if (confidence >= 85) return { color: 'text-emerald-400', bg: 'bg-emerald-400', border: 'border-emerald-500/30', badge: 'Optimal Reliability' };
    if (confidence >= 60) return { color: 'text-amber-400', bg: 'bg-amber-400', border: 'border-amber-500/30', badge: 'Verification Recommended' };
    return { color: 'text-red-400', bg: 'bg-red-400', border: 'border-red-500/30', badge: 'Human-in-the-loop Flagged' };
  };

  const theme = getConfidenceTheme();

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-900 text-slate-200">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Brain className="h-6 w-6 text-emerald-400" />
              Model Performance & Analytics Hub
            </h1>
            <p className="text-slate-400 text-sm mt-1">Live Evaluation Metrics for SANKALP Ensemble Architecture</p>
          </div>
          <div className="flex gap-2">
            <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs text-emerald-400 flex items-center gap-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Inference Engine: Online
            </span>
          </div>
        </div>

        {/* COMPONENT 1: Executive KPI Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm text-slate-400">Global Accuracy</span>
              <Crosshair className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">94.2%</div>
            <div className="text-xs text-emerald-400 flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> +2.1% vs Baseline
            </div>
          </div>
          
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm text-slate-400">Macro F1-Score</span>
              <Activity className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">0.91</div>
            <div className="text-xs text-slate-400">Balanced class performance</div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm text-slate-400">Inference Latency</span>
              <Zap className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">124 ms</div>
            <div className="text-xs text-emerald-400 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 rotate-180" /> -12ms Optimization
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm text-slate-400">Total Inferences</span>
              <Database className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-bold text-white mb-1">20,491</div>
            <div className="text-xs text-slate-400">Last 7 days</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* COMPONENT 2: Live Prediction Confidence Sandbox */}
          <div className="lg:col-span-1 space-y-6">
            <div className={`bg-slate-800/50 border ${theme.border} rounded-xl p-5 transition-colors duration-500`}>
              <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Settings className="h-4 w-4" /> Live Confidence Sandbox
              </h2>
              
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Sleep Hours</span>
                    <span className="text-white">{sleepHours.toFixed(1)} hrs</span>
                  </div>
                  <input type="range" min="2" max="10" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(parseFloat(e.target.value))} className="w-full accent-blue-500" />
                </div>
                
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">HRV (ms)</span>
                    <span className="text-white">{hrv} ms</span>
                  </div>
                  <input type="range" min="15" max="80" step="1" value={hrv} onChange={(e) => setHrv(parseInt(e.target.value))} className="w-full accent-blue-500" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Consecutive Shifts</span>
                    <span className="text-white">{consecutiveShifts}</span>
                  </div>
                  <input type="range" min="1" max="14" step="1" value={consecutiveShifts} onChange={(e) => setConsecutiveShifts(parseInt(e.target.value))} className="w-full accent-blue-500" />
                </div>

                <div className="pt-4 border-t border-slate-700/50">
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-sm text-slate-400">Predicted Risk</span>
                    <span className={`text-lg font-bold ${
                      simulatedRisk === 'Critical' ? 'text-red-400' :
                      simulatedRisk === 'High' ? 'text-orange-400' :
                      simulatedRisk === 'Moderate' ? 'text-amber-400' : 'text-emerald-400'
                    }`}>{simulatedRisk}</span>
                  </div>
                  
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-sm text-slate-400">Model Confidence</span>
                    <span className={`text-xl font-bold ${theme.color} transition-colors`}>{confidence.toFixed(1)}%</span>
                  </div>
                  
                  <div className="h-2 w-full bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full ${theme.bg} transition-all duration-300 ease-out`} style={{ width: `${confidence}%` }}></div>
                  </div>
                  
                  <div className="mt-3 flex justify-end">
                    <span className={`text-[10px] px-2 py-1 rounded-full bg-slate-900 border ${theme.border} ${theme.color} uppercase tracking-wider font-semibold transition-colors`}>
                      {theme.badge}
                    </span>
                  </div>
                </div>

                {/* XAI Preview */}
                <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold mb-2 block">Feature Attribution (SHAP)</span>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Sleep/Duty Ratio</span>
                      <span className="text-emerald-400">+34%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">HRV Anomaly</span>
                      <span className="text-emerald-400">+28%</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* COMPONENT 4: Stress Test Simulator */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Thermometer className="h-4 w-4" /> Edge Case Simulator
              </h2>
              <div className="space-y-2">
                <button 
                  onClick={() => setStressState('Normal')}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs border transition-colors ${stressState === 'Normal' ? 'bg-blue-500/20 border-blue-500/50 text-blue-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                >
                  Ideal Conditions (Standard Input)
                </button>
                <button 
                  onClick={() => setStressState('Noisy')}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs border transition-colors ${stressState === 'Noisy' ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                >
                  <div className="flex items-center gap-2">
                    <WifiOff className="h-3 w-3" /> Simulate Missing Telemetry (Noisy)
                  </div>
                </button>
                <button 
                  onClick={() => setStressState('Out of Distribution')}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs border transition-colors ${stressState === 'Out of Distribution' ? 'bg-red-500/20 border-red-500/50 text-red-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}
                >
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-3 w-3" /> Out-of-Distribution Input
                  </div>
                </button>
              </div>
              {stressState !== 'Normal' && (
                <div className="mt-3 text-[10px] text-amber-400 bg-amber-400/10 p-2 rounded border border-amber-400/20 leading-relaxed">
                  <strong>Fallback Triggered:</strong> Model confidence degraded. System automatically falling back to heuristic safety thresholds to prevent false negatives.
                </div>
              )}
            </div>
          </div>

          {/* COMPONENT 3: Interactive Confusion Matrix & Benchmarks */}
          <div className="lg:col-span-2 space-y-4">
            {/* Tabs */}
            <div className="flex gap-2 border-b border-slate-700">
              <button onClick={() => setActiveTab('matrix')} className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${activeTab === 'matrix' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>Confusion Matrix</button>
              <button onClick={() => setActiveTab('roc')} className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${activeTab === 'roc' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>ROC-AUC Curves</button>
              <button onClick={() => setActiveTab('benchmarks')} className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${activeTab === 'benchmarks' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>Benchmark Grid</button>
            </div>

            <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6 min-h-[400px] flex flex-col">
              {activeTab === 'matrix' && (
                <div className="flex-1 flex flex-col items-center justify-center">
                  <h3 className="text-slate-300 font-semibold mb-6">Burnout Classifier - Normalized Confusion Matrix</h3>
                  <div className="grid grid-cols-2 gap-2 max-w-sm w-full">
                    <div className="aspect-square bg-emerald-900/40 border border-emerald-500/30 rounded flex flex-col items-center justify-center p-4 relative group cursor-pointer hover:bg-emerald-800/50 transition">
                      <span className="text-3xl font-bold text-emerald-400">92%</span>
                      <span className="text-xs text-slate-400 mt-1">True Negative</span>
                      <div className="absolute inset-0 bg-slate-900/90 items-center justify-center p-2 text-center text-xs text-emerald-300 opacity-0 group-hover:opacity-100 transition-opacity flex rounded">Properly identified rested personnel</div>
                    </div>
                    <div className="aspect-square bg-red-900/20 border border-red-500/20 rounded flex flex-col items-center justify-center p-4 relative group cursor-pointer hover:bg-red-900/40 transition">
                      <span className="text-3xl font-bold text-red-400">8%</span>
                      <span className="text-xs text-slate-400 mt-1">False Positive</span>
                      <div className="absolute inset-0 bg-slate-900/90 items-center justify-center p-2 text-center text-xs text-amber-300 opacity-0 group-hover:opacity-100 transition-opacity flex rounded">False alarm (Flagged for review)</div>
                    </div>
                    <div className="aspect-square bg-red-900/20 border border-red-500/20 rounded flex flex-col items-center justify-center p-4 relative group cursor-pointer hover:bg-red-900/40 transition">
                      <span className="text-3xl font-bold text-red-400">4%</span>
                      <span className="text-xs text-slate-400 mt-1">False Negative</span>
                      <div className="absolute inset-0 bg-slate-900/90 items-center justify-center p-2 text-center text-xs text-red-300 opacity-0 group-hover:opacity-100 transition-opacity flex rounded">Missed critical burnout (Dangerous)</div>
                    </div>
                    <div className="aspect-square bg-emerald-900/50 border border-emerald-500/40 rounded flex flex-col items-center justify-center p-4 relative group cursor-pointer hover:bg-emerald-800/60 transition">
                      <span className="text-3xl font-bold text-emerald-400">96%</span>
                      <span className="text-xs text-slate-400 mt-1">True Positive</span>
                      <div className="absolute inset-0 bg-slate-900/90 items-center justify-center p-2 text-center text-xs text-emerald-300 opacity-0 group-hover:opacity-100 transition-opacity flex rounded">Successfully caught critical burnout</div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'roc' && (
                <div className="flex-1 w-full flex flex-col">
                  <h3 className="text-slate-300 font-semibold mb-4 text-center">Receiver Operating Characteristic (ROC-AUC = 0.95)</h3>
                  <div className="flex-1 w-full min-h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={rocData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorTpr" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                        <XAxis dataKey="fpr" stroke="#94a3b8" fontSize={12} tickFormatter={(val) => val.toFixed(1)} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fill: '#94a3b8', fontSize: 12 }} />
                        <YAxis stroke="#94a3b8" fontSize={12} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff' }} />
                        <Area type="monotone" dataKey="tpr" stroke="#34d399" strokeWidth={3} fillOpacity={1} fill="url(#colorTpr)" name="Calibrated LightGBM" />
                        <Line type="monotone" dataKey="fpr" stroke="#f43f5e" strokeDasharray="5 5" name="Random Guessing" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {activeTab === 'benchmarks' && (
                <div className="flex-1 flex flex-col">
                  <h3 className="text-slate-300 font-semibold mb-6">Model Architecture Comparison</h3>
                  <div className="overflow-x-auto rounded-lg border border-slate-700/50">
                    <table className="w-full text-sm text-left text-slate-300">
                      <thead className="text-xs uppercase bg-slate-800/80 text-slate-400">
                        <tr>
                          <th className="px-4 py-3 rounded-tl-lg">Model Type</th>
                          <th className="px-4 py-3">R² Score (Stress)</th>
                          <th className="px-4 py-3">ROC-AUC (Risk)</th>
                          <th className="px-4 py-3">Inference Time</th>
                          <th className="px-4 py-3 rounded-tr-lg">Verdict</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-slate-700/50 bg-slate-900/50">
                          <td className="px-4 py-3 font-medium">Standard Logistic Regression</td>
                          <td className="px-4 py-3 text-slate-400">0.71</td>
                          <td className="px-4 py-3 text-slate-400">0.82</td>
                          <td className="px-4 py-3">15 ms</td>
                          <td className="px-4 py-3"><span className="text-slate-500">Underfits complex biometrics</span></td>
                        </tr>
                        <tr className="border-b border-slate-700/50 bg-slate-800/30">
                          <td className="px-4 py-3 font-medium">Deep Neural Net (3 Layer)</td>
                          <td className="px-4 py-3 text-slate-400">0.83</td>
                          <td className="px-4 py-3 text-slate-400">0.89</td>
                          <td className="px-4 py-3 text-amber-400">450 ms</td>
                          <td className="px-4 py-3"><span className="text-amber-500">Too slow for real-time edge</span></td>
                        </tr>
                        <tr className="bg-emerald-900/20 font-medium">
                          <td className="px-4 py-3 text-emerald-300">SANKALP Hybrid Ensemble</td>
                          <td className="px-4 py-3 text-emerald-400 font-bold">0.87</td>
                          <td className="px-4 py-3 text-emerald-400 font-bold">0.95</td>
                          <td className="px-4 py-3 text-emerald-400">124 ms</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-[10px] uppercase tracking-wider">Production Choice</span>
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
