import React, { useState, useMemo } from 'react';
import { 
  Shield, AlertTriangle, Activity, UserCheck, Heart, Moon, 
  Brain, Bell, Filter, RefreshCw, Send, Lock, ChevronRight,
  TrendingUp, Calendar, CheckCircle2, MessageSquare, PhoneCall,
  LayoutDashboard, Stethoscope, Smartphone, Sparkles, User, ArrowLeft, X
} from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, RadarChart, PolarGrid, 
  PolarAngleAxis, PolarRadiusAxis, Radar, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';

// --- MOCK DATABASE SEED (50+ Personnel dynamic generation) ---
const UNITS = ['104 Bn CRPF', '78 Bn BSF', '42 Bn CISF', '12 Bn State Special Task Force'];
const RANKS = ['Constable', 'Head Constable', 'Assistant Sub-Inspector', 'Sub-Inspector', 'Inspector'];
const RISKS = ['Low', 'Moderate', 'High', 'Critical'];

const generateMockPersonnel = () => {
  const names = [
    'Rajesh Kumar', 'Vikram Singh', 'Amit Sharma', 'Suresh Patel', 'Priya Verma',
    'Anita Roy', 'Rohan Mehta', 'Manish Yadav', 'Dharmendra Kar', 'Sunil Thapa',
    'Gurpreet Singh', 'Kavita Reddy', 'Deepak Joshi', 'Arjun Nair', 'Sanjay Dutt',
    'Alok Panday', 'Bhavna Swamy', 'Chandan Das', 'Devendra Giri', 'Eshwar Rao'
  ];

  return Array.from({ length: 52 }, (_, i) => {
    const baseRiskProb = Math.random();
    let riskLevel = 'Low';
    let stressScore = Math.floor(Math.random() * 40) + 10;
    
    if (baseRiskProb > 0.85) {
      riskLevel = 'Critical';
      stressScore = Math.floor(Math.random() * 20) + 80;
    } else if (baseRiskProb > 0.65) {
      riskLevel = 'High';
      stressScore = Math.floor(Math.random() * 20) + 60;
    } else if (baseRiskProb > 0.4) {
      riskLevel = 'Moderate';
      stressScore = Math.floor(Math.random() * 20) + 40;
    }

    const hrv = riskLevel === 'Critical' ? Math.floor(Math.random() * 15) + 20 : Math.floor(Math.random() * 40) + 45;
    const sleep = riskLevel === 'Critical' ? (3 + Math.random() * 1.5).toFixed(1) : (6 + Math.random() * 2.5).toFixed(1);
    const consecutiveShifts = Math.floor(Math.random() * 14) + 1;

    return {
      id: `SH-2026-${1000 + i}`,
      name: names[i % names.length] + (i >= names.length ? ` (${Math.floor(i/names.length) + 1})` : ''),
      rank: RANKS[i % RANKS.length],
      unit: UNITS[i % UNITS.length],
      age: 24 + (i % 25),
      shift: i % 3 === 0 ? 'Night Duty' : i % 3 === 1 ? 'Frontier Patrol' : 'Day Duty',
      sleepHours: parseFloat(sleep),
      hrvMs: hrv,
      rhr: 60 + Math.floor(Math.random() * 30),
      phq9Score: Math.floor(stressScore / 4),
      stressScore,
      riskLevel,
      consecutiveShifts,
      burnoutProb: Math.min(99, Math.floor(stressScore * 1.1)),
      recommendedAction: riskLevel === 'Critical' ? 'Mandatory 48h Leave & Psychological Consult' :
                         riskLevel === 'High' ? 'Shift Adjustment & Rest Protocol' :
                         riskLevel === 'Moderate' ? 'Routine Counselling & HRV Monitoring' : 'Maintain Standard Duty'
    };
  });
};

const INITIAL_DATA = generateMockPersonnel();

// Chart Analytics Data
const TREND_DATA = [
  { day: 'Day 1', stress: 42, dutyHours: 8 },
  { day: 'Day 5', stress: 45, dutyHours: 10 },
  { day: 'Day 10', stress: 58, dutyHours: 12 },
  { day: 'Day 15', stress: 62, dutyHours: 14 },
  { day: 'Day 20', stress: 55, dutyHours: 10 },
  { day: 'Day 25', stress: 71, dutyHours: 16 },
  { day: 'Day 30', stress: 68, dutyHours: 13 },
];

export default function App() {
  // SECURITY / RBAC STATE
  const [currentUser, setCurrentUser] = useState(null); // { role: 'command' | 'medical' | 'soldier', id?: string }
  const [activePortal, setActivePortal] = useState('command'); // 'command' | 'medical' | 'soldier'

  const [personnelList, setPersonnelList] = useState(INITIAL_DATA);
  const [selectedUnit, setSelectedUnit] = useState('All');
  const [selectedRisk, setSelectedRisk] = useState('All');
  const [activeOfficerModal, setActiveOfficerModal] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { sender: 'ai', text: 'Jai Hind, Officer. I am your Welfare Assistant. How are you feeling after your shift today?' }
  ]);
  const [inputMessage, setInputMessage] = useState('');

  // Filtering Logic
  const filteredPersonnel = useMemo(() => {
    return personnelList.filter(p => {
      const matchUnit = selectedUnit === 'All' || p.unit === selectedUnit;
      const matchRisk = selectedRisk === 'All' || p.riskLevel === selectedRisk;
      return matchUnit && matchRisk;
    });
  }, [personnelList, selectedUnit, selectedRisk]);

  // Aggregated Metrics
  const metrics = useMemo(() => {
    const total = personnelList.length;
    const criticalCount = personnelList.filter(p => p.riskLevel === 'Critical' || p.riskLevel === 'High').length;
    const avgSleep = (personnelList.reduce((acc, p) => acc + p.sleepHours, 0) / total).toFixed(1);
    const avgStress = Math.round(personnelList.reduce((acc, p) => acc + p.stressScore, 0) / total);
    const readinessIndex = Math.max(10, 100 - avgStress);

    return { total, criticalCount, avgSleep, avgStress, readinessIndex };
  }, [personnelList]);

  // Handle Quick Actions
  const handleAction = (id, actionType) => {
    setPersonnelList(prev => prev.map(p => {
      if (p.id === id) {
        if (actionType === 'leave') {
          return { ...p, riskLevel: 'Low', stressScore: 25, recommendedAction: 'Granted 48h Mandatory Leave' };
        }
        if (actionType === 'reassign') {
          return { ...p, shift: 'Light Admin Duty', stressScore: Math.max(15, p.stressScore - 20) };
        }
      }
      return p;
    }));
    setActiveOfficerModal(null);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const newMsgs = [...chatMessages, { sender: 'user', text: inputMessage }];
    setChatMessages(newMsgs);
    setInputMessage('');

    setTimeout(() => {
      setChatMessages(prev => [
        ...prev,
        { 
          sender: 'ai', 
          text: 'Thank you for sharing. Based on your inputs, your fatigue markers are slightly elevated. I recommend a 10-minute deep breathing exercise before sleep. Would you like to log a confidential request to the Medical Officer?' 
        }
      ]);
    }, 1000);
  };

  const handleLogin = (role, id = null) => {
    setCurrentUser({ role, id });
    setActivePortal(role);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // --- LOGIN SCREEN ---
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-6">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 rounded bg-gradient-to-tr from-orange-500 via-white to-green-600 p-0.5 mb-4 flex items-center justify-center">
              <div className="h-full w-full bg-slate-950 rounded flex items-center justify-center">
                <Shield className="h-6 w-6 text-orange-400" />
              </div>
            </div>
            <h2 className="text-xl font-bold text-slate-100">SANKALP Secure Access</h2>
            <p className="text-xs text-slate-400 mt-1">Select your authorized role to continue</p>
          </div>

          <div className="space-y-3">
            <button onClick={() => handleLogin('command')} className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl flex items-center gap-3 transition">
              <LayoutDashboard className="h-5 w-5 text-orange-400" />
              <div className="text-left">
                <p className="text-sm font-semibold">Command Admin</p>
                <p className="text-[10px] text-slate-400">Full visibility of all personnel data & analytics</p>
              </div>
            </button>
            
            <button onClick={() => handleLogin('medical')} className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl flex items-center gap-3 transition">
              <Stethoscope className="h-5 w-5 text-emerald-400" />
              <div className="text-left">
                <p className="text-sm font-semibold">Welfare / Medical Admin</p>
                <p className="text-[10px] text-slate-400">Access to clinical matrices and risk profiles</p>
              </div>
            </button>

            <div className="border-t border-slate-800 pt-3 mt-4">
              <p className="text-xs text-slate-400 mb-2">Login as specific Field Personnel (Self-View Only):</p>
              <select 
                onChange={(e) => { if(e.target.value) handleLogin('soldier', e.target.value) }}
                className="w-full bg-slate-950 border border-slate-700 text-sm text-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-slate-500"
                defaultValue=""
              >
                <option value="" disabled>Select Personnel to login as...</option>
                {personnelList.slice(0, 10).map(p => (
                  <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Find the specific soldier if logged in as soldier
  const activeSoldier = currentUser.role === 'soldier' ? personnelList.find(p => p.id === currentUser.id) : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* --- TOP BRANDING & ROLE SWITCHER BAR --- */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleLogout}
            className="p-1.5 mr-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition"
            title="Back to roles"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="h-9 w-9 rounded flex items-center justify-center bg-gradient-to-tr from-orange-500 via-white to-green-600 p-0.5">
            <div className="h-full w-full bg-slate-950 rounded flex items-center justify-center">
              <Shield className="h-5 w-5 text-orange-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs tracking-widest font-bold uppercase text-orange-500">MHA Digital Platform</span>
              <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-mono">SIH-2026</span>
            </div>
            <h1 className="text-sm font-semibold tracking-wide text-slate-100">SANKALP: Predictive Personnel Welfare & Stress System</h1>
          </div>
        </div>

        {/* Navigation / Role Switcher - RESTRICTED BY RBAC */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-lg">
          {(currentUser.role === 'command' || currentUser.role === 'medical') && (
            <>
              <button 
                onClick={() => setActivePortal('command')}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition ${activePortal === 'command' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Command Dashboard
              </button>
              <button 
                onClick={() => setActivePortal('medical')}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition ${activePortal === 'medical' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Stethoscope className="h-3.5 w-3.5" /> Medical Officer Portal
              </button>
            </>
          )}

          {currentUser.role === 'soldier' && (
            <button 
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition bg-blue-600 text-white shadow`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Field Personnel View
            </button>
          )}

          <div className="w-px h-5 bg-slate-800 mx-1"></div>

          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md text-slate-400 hover:text-red-400 transition"
          >
            <Lock className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </header>

      {/* --- MAIN PORTAL CONTAINER --- */}
      <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-6">

        {/* ========================================================= */}
        {/* 1. COMMANDING OFFICER DASHBOARD                           */}
        {/* ========================================================= */}
        {activePortal === 'command' && (currentUser.role === 'command' || currentUser.role === 'medical') && (
          <div className="space-y-6">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">Total Personnel Monitored</p>
                  <p className="text-2xl font-bold text-slate-100 mt-1">{metrics.total}</p>
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1">
                    <UserCheck className="h-3 w-3" /> Active Biometric Sync
                  </span>
                </div>
                <div className="p-3 bg-slate-800/80 rounded-lg text-slate-300">
                  <User className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">High / Critical Alerts</p>
                  <p className="text-2xl font-bold text-rose-500 mt-1">{metrics.criticalCount}</p>
                  <span className="text-[11px] text-rose-400 flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3" /> Immediate Action Advised
                  </span>
                </div>
                <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-lg text-rose-400">
                  <Bell className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">Avg Unit Sleep (24h)</p>
                  <p className="text-2xl font-bold text-slate-100 mt-1">{metrics.avgSleep} hrs</p>
                  <span className={`text-[11px] ${metrics.avgSleep < 6 ? 'text-amber-400' : 'text-emerald-400'} flex items-center gap-1 mt-1`}>
                    <Moon className="h-3 w-3" /> Target: &gt;7.0 hrs
                  </span>
                </div>
                <div className="p-3 bg-slate-800/80 rounded-lg text-slate-300">
                  <Moon className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">Predictive Readiness Index</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">{metrics.readinessIndex}%</p>
                  <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${metrics.readinessIndex}%` }}></div>
                  </div>
                </div>
                <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-lg text-emerald-400">
                  <Activity className="h-6 w-6" />
                </div>
              </div>
            </div>

            {/* Visual Analytics Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Line Chart: 30-Day Stress vs Duty Hours */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-200">30-Day Stress Index vs Duty Shift Hours</h3>
                    <p className="text-xs text-slate-400">Correlating operational deployment hours with stress spikes</p>
                  </div>
                  <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 font-mono">Unit Wide</span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={TREND_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                      <Line type="monotone" dataKey="stress" stroke="#f43f5e" strokeWidth={2} name="Stress Index" />
                      <Line type="monotone" dataKey="dutyHours" stroke="#38bdf8" strokeWidth={2} name="Avg Duty Hours" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Stress Heatmap / Distribution */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-slate-200 mb-1">Unit Risk Distribution Heatmap</h3>
                <p className="text-xs text-slate-400 mb-4">Breakdown of personnel by risk zone</p>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-rose-400 font-medium">Critical Risk Zone</span>
                      <span className="text-slate-400">{personnelList.filter(p=>p.riskLevel==='Critical').length} Officers</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full" style={{ width: `${(personnelList.filter(p=>p.riskLevel==='Critical').length / metrics.total) * 100}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-amber-400 font-medium">High Risk Zone</span>
                      <span className="text-slate-400">{personnelList.filter(p=>p.riskLevel==='High').length} Officers</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full" style={{ width: `${(personnelList.filter(p=>p.riskLevel==='High').length / metrics.total) * 100}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-yellow-400 font-medium">Moderate Zone</span>
                      <span className="text-slate-400">{personnelList.filter(p=>p.riskLevel==='Moderate').length} Officers</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-yellow-500 h-full" style={{ width: `${(personnelList.filter(p=>p.riskLevel==='Moderate').length / metrics.total) * 100}%` }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-emerald-400 font-medium">Normal / Low Zone</span>
                      <span className="text-slate-400">{personnelList.filter(p=>p.riskLevel==='Low').length} Officers</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full" style={{ width: `${(personnelList.filter(p=>p.riskLevel==='Low').length / metrics.total) * 100}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-3 bg-slate-950 border border-slate-800 rounded-lg">
                  <div className="flex items-start gap-2 text-xs text-amber-300">
                    <Sparkles className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                    <span><strong>Command Recommendation:</strong> 104 Bn CRPF shows high fatigue due to 14-day continuous frontier shift rotation.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Filterable Personnel Data Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-200">Personnel Monitoring Roster</h3>
                  <p className="text-xs text-slate-400">Real-time telemetry and risk prediction</p>
                </div>
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-3.5 w-3.5 text-slate-400" />
                    <select 
                      value={selectedUnit} 
                      onChange={e => setSelectedUnit(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-slate-600"
                    >
                      <option value="All">All Battalions</option>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <select 
                    value={selectedRisk} 
                    onChange={e => setSelectedRisk(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-slate-600"
                  >
                    <option value="All">All Risk Levels</option>
                    {RISKS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-3">Personnel</th>
                      <th className="p-3">Unit & Duty</th>
                      <th className="p-3">Sleep / HRV</th>
                      <th className="p-3">Stress Index</th>
                      <th className="p-3">Risk Level</th>
                      <th className="p-3">Recommended Action</th>
                      <th className="p-3 text-right">Intervention</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredPersonnel.slice(0, 10).map(person => (
                      <tr key={person.id} className="hover:bg-slate-850/50 transition">
                        <td className="p-3">
                          <div className="font-semibold text-slate-100">{person.name}</div>
                          <div className="text-[10px] text-slate-500">{person.rank} | ID: {person.id}</div>
                        </td>
                        <td className="p-3">
                          <div>{person.unit}</div>
                          <div className="text-[10px] text-slate-400">{person.shift}</div>
                        </td>
                        <td className="p-3">
                          <div>{person.sleepHours} hrs/day</div>
                          <div className="text-[10px] text-slate-400">HRV: {person.hrvMs} ms</div>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold">{person.stressScore}/100</span>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${
                            person.riskLevel === 'Critical' ? 'bg-rose-950/60 text-rose-400 border-rose-800' :
                            person.riskLevel === 'High' ? 'bg-amber-950/60 text-amber-400 border-amber-800' :
                            person.riskLevel === 'Moderate' ? 'bg-yellow-950/60 text-yellow-400 border-yellow-800' :
                            'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                          }`}>
                            {person.riskLevel}
                          </span>
                        </td>
                        <td className="p-3 text-slate-400 max-w-xs truncate">
                          {person.recommendedAction}
                        </td>
                        <td className="p-3 text-right">
                          <button 
                            onClick={() => setActiveOfficerModal(person)}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] px-2.5 py-1 rounded border border-slate-700 transition"
                          >
                            Review & Action
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 2. MEDICAL OFFICER / COUNSELOR PORTAL                      */}
        {/* ========================================================= */}
        {activePortal === 'medical' && (currentUser.role === 'command' || currentUser.role === 'medical') && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-emerald-900/40 rounded-xl p-5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-950 border border-emerald-800 rounded-lg text-emerald-400">
                  <Brain className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Clinical Risk Matrix & Predictive Psychological Cards</h2>
                  <p className="text-xs text-slate-400">Deep biometric analysis combining wearable HRV metrics with PHQ-9 & GAD-7 assessment logs.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {personnelList.filter(p => p.riskLevel === 'Critical' || p.riskLevel === 'High').slice(0, 6).map(officer => (
                <div key={officer.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-slate-100">{officer.name}</h3>
                        <p className="text-xs text-slate-400">{officer.rank} • {officer.unit}</p>
                      </div>
                      <span className="bg-rose-950 text-rose-400 border border-rose-800 text-[10px] px-2 py-0.5 rounded font-medium">
                        {officer.burnoutProb}% Burnout Prob
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 my-4 bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Resting HR</span>
                        <span className="font-semibold text-slate-200">{officer.rhr} bpm</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">HRV (SDNN)</span>
                        <span className="font-semibold text-rose-400">{officer.hrvMs} ms (Low)</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">PHQ-9 Score</span>
                        <span className="font-semibold text-amber-400">{officer.phq9Score} / 27</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Consecutive Shifts</span>
                        <span className="font-semibold text-slate-200">{officer.consecutiveShifts} Days</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-300">
                      <p className="font-medium text-slate-400 text-[11px]">AI Clinical Diagnosis:</p>
                      <p className="bg-slate-950/80 p-2.5 rounded border border-slate-800/80 text-[11px] leading-relaxed text-slate-300">
                        High likelihood of acute psychological stress driven by prolonged night shifts & sleep debt ({officer.sleepHours}h avg).
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button 
                      onClick={() => handleAction(officer.id, 'leave')}
                      className="w-full bg-emerald-700 hover:bg-emerald-600 text-white text-xs py-1.5 rounded transition font-medium"
                    >
                      Prescribe Rest
                    </button>
                    <button 
                      onClick={() => setActiveOfficerModal(officer)}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-1.5 rounded border border-slate-700 transition"
                    >
                      Full Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* 3. FIELD PERSONNEL / SOLDIER MOBILE VIEW                   */}
        {/* ========================================================= */}
        {activePortal === 'soldier' && currentUser.role === 'soldier' && activeSoldier && (
          <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col min-h-[650px]">
            {/* Top Header */}
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-orange-600/20 text-orange-400 flex items-center justify-center font-bold text-xs border border-orange-500/30 uppercase">
                  {activeSoldier.name.substring(0, 2)}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-100">{activeSoldier.rank} {activeSoldier.name}</h3>
                  <p className="text-[10px] text-slate-400">{activeSoldier.unit} • {activeSoldier.shift}</p>
                </div>
              </div>
              <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] px-2 py-0.5 rounded-full">
                Wearable Synced
              </span>
            </div>

            {/* Content Body */}
            <div className="p-4 flex-1 space-y-4 overflow-y-auto">
              {/* Daily Wellness Gauges */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-medium">Daily Recovery Score</span>
                  <span className={`font-bold ${activeSoldier.riskLevel === 'Critical' ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {100 - activeSoldier.stressScore} / 100
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className={`${activeSoldier.riskLevel === 'Critical' ? 'bg-rose-500' : 'bg-emerald-500'} h-full`} style={{ width: `${100 - activeSoldier.stressScore}%` }}></div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 text-center text-xs">
                  <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Sleep Sync</span>
                    <span className="font-semibold text-slate-200">{activeSoldier.sleepHours} Hours</span>
                  </div>
                  <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Heart Rate</span>
                    <span className="font-semibold text-slate-200">{activeSoldier.rhr} BPM</span>
                  </div>
                </div>
              </div>

              {/* 3-Question Daily Pulse Check */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 className="text-xs font-semibold text-slate-200">Daily Self Check-in Pulse</h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">How tired do you feel right now?</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-1 rounded text-slate-300 text-[11px]">Low</button>
                      <button className="bg-orange-950/40 border border-orange-800 py-1 rounded text-orange-300 text-[11px]">Moderate</button>
                      <button className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-1 rounded text-slate-300 text-[11px]">Severe</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Welfare Chat Assistant */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col h-56">
                <div className="text-[11px] font-semibold text-slate-300 pb-2 border-b border-slate-800 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-orange-400" /> AI Saathi (Welfare Assistant)
                </div>
                <div className="flex-1 overflow-y-auto space-y-2 py-2 text-xs">
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-2 rounded-lg text-[11px] ${
                        msg.sender === 'user' ? 'bg-orange-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-200'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-1.5 pt-2 border-t border-slate-800">
                  <input 
                    type="text" 
                    value={inputMessage}
                    onChange={e => setInputMessage(e.target.value)}
                    placeholder="Type your feel or ask for rest..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 text-xs text-slate-200 focus:outline-none"
                  />
                  <button type="submit" className="bg-orange-600 hover:bg-orange-500 text-white p-1.5 rounded">
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              {/* SOS Emergency Button */}
              <button 
                onClick={() => alert("SOS Alert dispatched to Unit Medical Officer & Commanding Officer.")}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2.5 rounded-xl shadow-lg flex items-center justify-center gap-2 text-xs"
              >
                <PhoneCall className="h-4 w-4" /> Confidential SOS / Request Counseling
              </button>
            </div>
          </div>
        )}

      </main>

      {/* --- OFFICER REVIEW & INTERVENTION MODAL --- */}
      {activeOfficerModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-100">{activeOfficerModal.name}</h3>
                <p className="text-xs text-slate-400">{activeOfficerModal.rank} • {activeOfficerModal.unit}</p>
              </div>
              <button 
                onClick={() => setActiveOfficerModal(null)}
                className="text-slate-400 hover:text-slate-200 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span>Calculated Stress Score</span>
                <span className="font-bold text-rose-400">{activeOfficerModal.stressScore} / 100</span>
              </div>

              {/* Radar Chart: Individual Biomarkers */}
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={[
                    { subject: 'Sleep Deficit', A: 100 - activeOfficerModal.sleepHours * 10 },
                    { subject: 'HRV Strain', A: 100 - activeOfficerModal.hrvMs },
                    { subject: 'Shift Fatigue', A: activeOfficerModal.consecutiveShifts * 7 },
                    { subject: 'Psych Index', A: activeOfficerModal.phq9Score * 3.5 },
                  ]}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" stroke="#94a3b8" fontSize={10} />
                    <Radar name="Officer" dataKey="A" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.4} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Quick Command Actions */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <p className="text-xs font-medium text-slate-300">Trigger Command Interventions:</p>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => handleAction(activeOfficerModal.id, 'leave')}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs py-2 rounded font-medium transition"
                >
                  Grant 48h Mandatory Leave
                </button>
                <button 
                  onClick={() => handleAction(activeOfficerModal.id, 'reassign')}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2 rounded border border-slate-700 transition"
                >
                  Reassign Light Shift
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
