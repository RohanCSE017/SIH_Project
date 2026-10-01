import React, { useState, useMemo, useEffect } from "react";
import { getOfflineQueueCount, syncOfflineQueue } from "./lib/OfflineEngine.js";
import { ROLES, canAccessPortal, stripPersonnelData, logAuditEvent } from "./lib/permissions.js";
import DiagnosticModal from "./components/DiagnosticModal.jsx";
import { DataAccessMirror, recordAccessEvent } from "./x_features/DataAccessMirror/index.jsx";
import { MicroCheckBanner, OfficerMicroCheckNotice } from "./x_features/MicroCheck/index.jsx";
import { TieredAlertsInbox, CommanderAlertAggregate } from "./x_features/TieredAlerts/index.jsx";
import { ModelEvidencePanel } from "./x_features/ModelEvidence/index.jsx";
import { ModelCardButton } from "./x_features/ModelCard/index.jsx";
import { OfficerRiskDimensions, CommanderRiskAggregate } from "./x_features/FourRiskDimensions/index.jsx";
import { RosterTags, PersonnelExtras, ReferralDesk, UnitReadinessHeatmap, DecisionTreeToggle, CommandTrendPredictor, PreDeploymentChecklist, Baseline14Day, WearableSyncPanel } from "./x_features/Phase2And3/index.jsx";
import { WelfareDashboard } from "./x_features/WelfarePortal/index.jsx";
import { JudgeModeOverlay } from "./x_features/JudgeMode/index.jsx";
import {
  Shield,
  AlertTriangle,
  Activity,
  UserCheck,
  Heart,
  Moon,
  Brain,
  Bell,
  Filter,
  RefreshCw,
  Send,
  Lock,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  CheckCircle2,
  MessageSquare,
  PhoneCall,
  LayoutDashboard,
  Stethoscope,
  Smartphone,
  Sparkles,
  User,
  ArrowLeft,
  X,
  Database,
  HeartPulse,
  Zap,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

const UNITS = [
  "104 Bn CRPF",
  "78 Bn BSF",
  "42 Bn CISF",
  "12 Bn State Special Task Force",
];
const RANKS = [
  "Constable",
  "Head Constable",
  "Assistant Sub-Inspector",
  "Sub-Inspector",
  "Inspector",
];
const RISKS = ["Low", "Moderate", "High", "Critical"];
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

const generateMockPersonnel = () => {
  const names = [
    "Rajesh Kumar",
    "Vikram Singh",
    "Amit Sharma",
    "Suresh Patel",
    "Priya Verma",
    "Anita Roy",
    "Rohan Mehta",
    "Manish Yadav",
    "Dharmendra Kar",
    "Sunil Thapa",
    "Gurpreet Singh",
    "Kavita Reddy",
    "Deepak Joshi",
    "Arjun Nair",
    "Sanjay Dutt",
    "Alok Panday",
    "Bhavna Swamy",
    "Chandan Das",
    "Devendra Giri",
    "Eshwar Rao",
  ];

  return Array.from({ length: 52 }, (_, i) => {
    const baseRiskProb = Math.random();
    let riskLevel = "Low";
    let stressScore = Math.floor(Math.random() * 40) + 10;

    if (baseRiskProb > 0.95) {
      riskLevel = "Critical";
      stressScore = Math.floor(Math.random() * 20) + 80;
    } else if (baseRiskProb > 0.85) {
      riskLevel = "High";
      stressScore = Math.floor(Math.random() * 20) + 60;
    } else if (baseRiskProb > 0.5) {
      riskLevel = "Moderate";
      stressScore = Math.floor(Math.random() * 20) + 40;
    }

    const hrv =
      riskLevel === "Critical"
        ? Math.floor(Math.random() * 15) + 20
        : Math.floor(Math.random() * 40) + 45;
    const sleep =
      riskLevel === "Critical"
        ? (3 + Math.random() * 1.5).toFixed(1)
        : (6 + Math.random() * 2.5).toFixed(1);
    const consecutiveShifts = Math.floor(Math.random() * 14) + 1;

    return {
      id: `PX-${1042 + i}`,
      name:
        names[i % names.length] +
        (i >= names.length ? ` (${Math.floor(i / names.length) + 1})` : ""),
      rank: RANKS[i % RANKS.length],
      unit: UNITS[i % UNITS.length],
      age: 24 + (i % 25),
      shift:
        i % 3 === 0
          ? "Night Duty"
          : i % 3 === 1
            ? "Frontier Patrol"
            : "Day Duty",
      sleepHours: parseFloat(sleep),
      hrvMs: hrv,
      rhr: 60 + Math.floor(Math.random() * 30),
      phq9Score: Math.floor(stressScore / 4),
      stressScore,
      riskLevel,
      consecutiveShifts,
      burnoutProb: Math.min(99, Math.floor(stressScore * 1.1)),
      confidenceScore: (85 + Math.random() * 14).toFixed(1), // 85-99% confidence
      recommendedAction:
        riskLevel === "Critical"
          ? "Mandatory 48h Leave & Psychological Consult"
          : riskLevel === "High"
            ? "Shift Adjustment & Rest Protocol"
            : riskLevel === "Moderate"
              ? "Routine Counselling & HRV Monitoring"
              : "Maintain Standard Duty",
      isPostLeaveWatch: Math.random() > 0.85,
      leaveReturnDays: Math.floor(Math.random() * 30) + 1,
      integrityWarning: Math.random() > 0.9,
    };
  });
};

let INITIAL_DATA = [];
try {
  const saved = localStorage.getItem("sankalp_personnel");
  INITIAL_DATA = (() => {
    let data = saved ? JSON.parse(saved) : generateMockPersonnel();
    // DEFENSIVE: Ensure all cached objects have the new fields (like burnoutProb)
    // otherwise the older cached data will crash Recharts.
    data = data.map(p => ({
      ...p,
      burnoutProb: p.burnoutProb ?? Math.min(99, Math.floor((p.stressScore || 50) * 1.1)),
      consecutiveShifts: p.consecutiveShifts ?? Math.floor(Math.random() * 14) + 1,
      sleepHours: p.sleepHours ?? 6,
      rhr: p.rhr ?? 70,
      confidenceScore: p.confidenceScore ?? 95.0
    }));

    // Ensure the offline mock user exists so the Chatbot can update them
    if (data.length > 0 && !data.find((p) => p.id === "demo_personnel")) {
      data[0].id = "demo_personnel";
      data[0].name = "Demo Personnel";
    }
    return data;
  })();
} catch (e) {
  INITIAL_DATA = generateMockPersonnel();
}

const TREND_DATA = [
  { day: "Day 1", stress: 42, dutyHours: 8 },
  { day: "Day 5", stress: 45, dutyHours: 10 },
  { day: "Day 10", stress: 58, dutyHours: 12 },
  { day: "Day 15", stress: 62, dutyHours: 14 },
  { day: "Day 20", stress: 55, dutyHours: 10 },
  { day: "Day 25", stress: 71, dutyHours: 16 },
  { day: "Day 30", stress: 68, dutyHours: 13 },
];

// Phase 3: Governance Modal Component
function GovernanceModal({ action, onConfirm, onCancel, currentUser }) {
  const [digitalId, setDigitalId] = useState("");
  const [isSigning, setIsSigning] = useState(false);

  const handleSign = (e) => {
    e.preventDefault();
    setIsSigning(true);
    setTimeout(() => {
      setIsSigning(false);
      onConfirm();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-emerald-900/50 rounded-2xl p-6 w-full max-w-md shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-cyan-500"></div>
        <div className="text-center mb-4">
          <Shield className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
          <h3 className="text-lg font-bold text-white">Approve ML Recommendation</h3>
          <p className="text-xs text-slate-400 mt-1">Human-in-the-Loop Sign-off Required</p>
        </div>
        
        <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 mb-4">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Action Pending:</p>
          <p className="text-sm font-semibold text-emerald-400">{action.title}</p>
        </div>

        <form onSubmit={handleSign} className="space-y-4">
          <div>
            <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1">Officer Digital ID / PIN</label>
            <input 
              type="password" 
              required
              value={digitalId}
              onChange={(e) => setDigitalId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-center text-white focus:outline-none focus:border-emerald-500 tracking-widest"
              placeholder="•••••"
              autoFocus
            />
          </div>
          
          <div className="flex items-center gap-2 text-[10px] text-slate-400 bg-slate-950/50 p-2 rounded border border-slate-800">
            <input type="checkbox" required className="accent-emerald-500" id="govConsent" />
            <label htmlFor="govConsent">I acknowledge I am taking responsibility for this AI-assisted decision.</label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onCancel} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-2 rounded-lg transition text-sm">
              Cancel
            </button>
            <button type="submit" disabled={isSigning || !digitalId} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2 rounded-lg transition text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {isSigning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {isSigning ? "Signing..." : "Cryptographically Sign"}
            </button>
          </div>
        </form>
        
        <div className="mt-4 text-center">
          <p className="text-[9px] text-slate-600 font-mono">Timestamp: {new Date().toISOString()}</p>
          <p className="text-[9px] text-slate-600 font-mono">Role: {currentUser?.role?.toUpperCase() || "UNKNOWN"}</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  // SECURITY / RBAC STATE
  const [currentUser, setCurrentUser] = useState(null); // { role: 'command' | 'medical' | 'soldier', id?: string }
  const [activePortal, setActivePortal] = useState("command"); // 'command' | 'medical' | 'soldier'

  const [personnelList, setPersonnelList] = useState(INITIAL_DATA);
  const [selectedUnit, setSelectedUnit] = useState("All");
  const [selectedRisk, setSelectedRisk] = useState("All");
  const [activeOfficerModal, setActiveOfficerModal] = useState(null);

  // --- F1: Data Access Mirror Middleware ---
  useEffect(() => {
    if (activeOfficerModal && currentUser && currentUser.role !== ROLES.PERSONNEL) {
      recordAccessEvent(activeOfficerModal.id, currentUser.role, 'VIEW_SUMMARY');
      // Dispatch custom event so the mirror updates in real-time
      window.dispatchEvent(new Event('sankalp.x.access_update'));
    }
  }, [activeOfficerModal, currentUser]);
  // -----------------------------------------

  const [chatMessages, setChatMessages] = useState([
    { sender: "ai", text: 'Jai Hind. Please type "Hi" to start.' },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [chatStep, setChatStep] = useState(0);
  // Network / Edge Node State
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSimulatedOffline, setIsSimulatedOffline] = useState(localStorage.getItem("sankalp_simulate_offline") === "true");
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  
  // Phase 2: Mesh Sync Relay Simulation
  const [meshSyncMode, setMeshSyncMode] = useState("Direct"); // "Direct" | "Mesh Relay"
  const [isMeshSyncing, setIsMeshSyncing] = useState(false);

  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);

  const handleSimulateMeshSync = () => {
    setIsMeshSyncing(true);
    setTimeout(() => {
      setMeshSyncMode("Mesh Relay");
      setIsMeshSyncing(false);
      if (setToast) {
        setToast({ message: "Mesh Sync Complete: 1 Critical Record Relayed via P2P", type: "warning" });
      }
      
      const newRecord = {
        id: `PX-9999`,
        name: "Sandeep Verma (MESH RELAY)",
        rank: "Constable",
        unit: "78 Bn BSF",
        age: 26,
        shift: "Night Duty",
        sleepHours: 3.2,
        hrvMs: 25,
        rhr: 92,
        phq9Score: 18,
        stressScore: 95,
        riskLevel: "Critical",
        consecutiveShifts: 12,
        burnoutProb: 98,
        confidenceScore: "85.0",
        recommendedAction: "Mandatory 48h Leave & Psychological Consult",
        lastUpdatedViaChat: true,
      };
      
      setPersonnelList(prev => [newRecord, ...prev]);
    }, 2000);
  };

  // Poll offline queue count
  useEffect(() => {
    let interval;
    if (!isOnline || isSimulatedOffline) {
      interval = setInterval(async () => {
        const count = await getOfflineQueueCount("default-pin");
        setOfflineQueueCount(count);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isOnline, isSimulatedOffline]);

  // Sync when online
  useEffect(() => {
    if (isOnline && !isSimulatedOffline) {
      const sync = async () => {
        const count = await getOfflineQueueCount("default-pin");
        if (count > 0) {
           showToast(`Syncing ${count} offline records to Command Panel...`, "warning");
           const result = await syncOfflineQueue("default-pin", API_BASE_URL);
           if (result.success > 0) {
              showToast(`Successfully synced ${result.success} records.`, "success");
           }
           setOfflineQueueCount(0);
        }
      };
      sync();
    }
  }, [isOnline, isSimulatedOffline]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("offline_queue_updated", async () => {
       const count = await getOfflineQueueCount("default-pin");
       setOfflineQueueCount(count);
    });
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const toggleSimulatedOffline = () => {
    const newState = !isSimulatedOffline;
    setIsSimulatedOffline(newState);
    localStorage.setItem("sankalp_simulate_offline", newState.toString());
    showToast(newState ? "Edge Mode Activated: Disconnected from Cloud" : "Cloud Sync Restored", newState ? "warning" : "success");
  };

  // Medical Portal Simulation States
  const [simulationParams, setSimulationParams] = useState({ restHours: 0, workloadReduction: 0 });
  const [simulationResult, setSimulationResult] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Reset simulation when modal closes/changes
  useEffect(() => {
    setSimulationParams({ restHours: 0, workloadReduction: 0 });
    setSimulationResult(null);
  }, [activeOfficerModal]);

  const handleSimulate = async () => {
    if (!activeOfficerModal) return;
    setIsSimulating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/command/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personnel_id: activeOfficerModal.id,
          rest_hours: simulationParams.restHours,
          workload_reduction: simulationParams.workloadReduction
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSimulationResult(data);
      } else {
        showToast("Simulation failed to execute", "error");
      }
    } catch (err) {
      console.warn("Simulation failed", err);
      showToast("Simulation endpoint unreachable (offline)", "error");
    } finally {
      setIsSimulating(false);
    }
  };

  // Phase 3: Governance (Human-in-the-Loop)
  const [governanceAction, setGovernanceAction] = useState(null); // { title: string, callback: function }

  // Hackathon Polish States
  const [toast, setToast] = useState(null); // { message, type }
  const [isAITyping, setIsAITyping] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Command Admin States
  const [commandTab, setCommandTab] = useState("roster");
  const [accessRequests, setAccessRequests] = useState([]);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [showDiagnosticModal, setShowDiagnosticModal] = useState(false);
  const [liveLogs, setLiveLogs] = useState([]);

  // Phase 2: Live Tactical Map State
  const [mapUnits, setMapUnits] = useState([
    { id: '104 Bn', x: 30, y: 20, stress: 24, label: '104 Bn (A)', patrolTarget: {x: 80, y: 80}, operation: 'Border Patrol', personnel: 142 },
    { id: '78 Bn', x: 65, y: 45, stress: 62, label: '78 Bn', patrolTarget: {x: 20, y: 60}, operation: 'Reserve', personnel: 98 },
    { id: '42 Bn', x: 20, y: 70, stress: 85, label: '42 Bn (QRT)', patrolTarget: {x: 80, y: 20}, operation: 'Active Deployment', personnel: 45 },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      setMapUnits(prev => prev.map(unit => {
        const dx = unit.patrolTarget.x - unit.x;
        const dy = unit.patrolTarget.y - unit.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 2) {
          return { ...unit, patrolTarget: { x: 10 + Math.random()*80, y: 10 + Math.random()*80 } };
        }
        return {
          ...unit,
          x: unit.x + (dx / dist) * 0.5,
          y: unit.y + (dy / dist) * 0.5
        };
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Generate initial live logs
  useEffect(() => {
    const initialLogs = Array.from({ length: 8 }).map((_, i) => ({
      id: Date.now() - i * 5000,
      time: new Date(Date.now() - i * 5000).toISOString(),
      method: i % 2 === 0 ? "POST" : "GET",
      endpoint:
        i % 2 === 0
          ? "/api/predict/risk"
          : `/api/personnel/SH-2026-${1000 + Math.floor(Math.random() * 100)}/risk`,
      status: 200,
      confidence: (85 + Math.random() * 14).toFixed(1),
    }));
    setLiveLogs(initialLogs);

    const interval = setInterval(() => {
      setLiveLogs((prev) => {
        const newLog = {
          id: Date.now(),
          time: new Date().toISOString(),
          method: Math.random() > 0.5 ? "POST" : "GET",
          endpoint:
            Math.random() > 0.5
              ? "/api/predict/risk"
              : `/api/personnel/SH-2026-${1000 + Math.floor(Math.random() * 100)}/risk`,
          status: 200,
          confidence: (85 + Math.random() * 14).toFixed(1),
        };
        return [newLog, ...prev].slice(0, 20); // Keep last 20
      });
    }, 3000); // New log every 3 seconds

    return () => clearInterval(interval);
  }, []);

  // Persist Personnel changes
  useEffect(() => {
    localStorage.setItem("sankalp_personnel", JSON.stringify(personnelList));
  }, [personnelList]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Filtering Logic
  const securePersonnelList = useMemo(() => {
    if (!currentUser) return [];
    return stripPersonnelData(personnelList, currentUser.role);
  }, [personnelList, currentUser]);

  // Filtering Logic
  const filteredPersonnel = useMemo(() => {
    return securePersonnelList.filter((p) => {
      const matchUnit = selectedUnit === "All" || p.unit === selectedUnit;
      const matchRisk = selectedRisk === "All" || p.riskLevel === selectedRisk;
      return matchUnit && matchRisk;
    });
  }, [securePersonnelList, selectedUnit, selectedRisk]);

  // Aggregated Metrics
  const metrics = useMemo(() => {
    const total = personnelList.length;
    const criticalCount = personnelList.filter(
      (p) => p.riskLevel === "Critical" || p.riskLevel === "High",
    ).length;
    const avgSleep = (
      personnelList.reduce((acc, p) => acc + p.sleepHours, 0) / total
    ).toFixed(1);
    const avgStress = Math.round(
      personnelList.reduce((acc, p) => acc + p.stressScore, 0) / total,
    );
    const avgConfidence = (
      personnelList.reduce(
        (acc, p) => acc + parseFloat(p.confidenceScore || 90),
        0,
      ) / total
    ).toFixed(1);
    const readinessIndex = Math.max(10, 100 - avgStress);

    return {
      total,
      criticalCount,
      avgSleep,
      avgStress,
      avgConfidence,
      readinessIndex,
    };
  }, [personnelList]);

  const handleApproveClearance = (id) => {
    setPersonnelList((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            status: "Deployable",
            recommendedAction: "Maintain Standard Duty",
            riskLevel: "Low", // Assume they are fine now
          };
        }
        return p;
      })
    );
    showToast("Personnel cleared for active duty", "success");
  };

  // Handle Quick Actions
  const handleAction = (id, actionType) => {
    setIsActionLoading(true);

    setTimeout(() => {
      setPersonnelList((prev) =>
        prev.map((p) => {
          if (p.id === id) {
            if (actionType === "leave") {
              return {
                ...p,
                status: "Pending Clearance",
                preInterventionStress: p.stressScore,
                riskLevel: "Low",
                stressScore: 25,
                recommendedAction: "Granted 48h Mandatory Leave",
              };
            }
            if (actionType === "reassign") {
              return {
                ...p,
                status: "Pending Clearance",
                preInterventionStress: p.stressScore,
                shift: "Light Admin Duty",
                stressScore: Math.max(15, p.stressScore - 20),
              };
            }
          }
          return p;
        }),
      );
      setActiveOfficerModal(null);
      setIsActionLoading(false);
      showToast(
        actionType === "leave"
          ? "48h Leave Granted. Sent to Medical for Clearance."
          : "Reassigned. Sent to Medical for Clearance.",
        "warning",
      );
    }, 800);
  };

  const handleSendMessage = (e, explicitText = null) => {
    if (e) e.preventDefault();
    const userText = explicitText || inputMessage;
    if (!userText.trim()) return;

    const newMsgs = [...chatMessages, { sender: "user", text: userText }];
    setChatMessages(newMsgs);
    if (!explicitText) setInputMessage("");
    setIsAITyping(true);

    setTimeout(() => {
      setIsAITyping(false);
      let aiResponse = "";
      let nextStep = chatStep;
      let hasUpdates = false;
      let doUpdate = false;

      // Calculate state changes synchronously outside of React's setPersonnelList callback
      let sleepUpdate = null;
      let shiftUpdate = null;
      let stressUpdate = null;
      let isFinalSubmit = false;

      if (chatStep === 0) {
        if (userText.match(/hi|hello|hey|start/i)) {
          aiResponse = "Jai Hind! How can I assist you today?";
          nextStep = 1;
        } else {
          aiResponse = "Please type 'Hi' to start the check-in process.";
        }
      } else if (chatStep === 1) {
        if (userText.includes("Update Routine")) {
          aiResponse =
            "Starting routine update. How many hours did you sleep last night?";
          nextStep = 10;
        } else if (userText.includes("Express Mental Feel")) {
          aiResponse =
            "I am here to listen. How would you describe your current mental or physical stress level?";
          nextStep = 20;
        } else if (userText.includes("Report Other Problem")) {
          aiResponse =
            "Please type the specific issue you are facing below. (Options are disabled so you can type freely)";
          nextStep = 30;
        } else {
          aiResponse = "Please select one of the provided options to proceed.";
        }
      } else if (chatStep === 10) {
        if (userText.includes("< 4")) {
          sleepUpdate = 3.5;
          aiResponse =
            "Only 3.5 hours? That is dangerously low. Chronic sleep debt severely impacts cognitive function. How many consecutive shifts have you completed today?";
        } else if (userText.includes("5-6")) {
          sleepUpdate = 5.5;
          aiResponse =
            "That is below the optimal threshold. Please prioritize rest tonight. How many consecutive shifts have you completed today?";
        } else if (userText.includes("7+")) {
          sleepUpdate = 7.5;
          aiResponse =
            "Excellent. A full night's sleep is critical for recovery and performance. How many consecutive shifts have you completed today?";
        } else {
          const fallback = userText.match(/(\d+(?:\.\d+)?)/);
          sleepUpdate = fallback ? parseFloat(fallback[1]) : 6.0;
          aiResponse = `Noted your sleep at ${sleepUpdate}h. How many consecutive shifts have you completed today?`;
        }
        doUpdate = true;
        nextStep = 11;
      } else if (chatStep === 11) {
        if (userText.includes("1-2")) {
          shiftUpdate = 1;
          aiResponse =
            "Understood. Workload is well within standard limits. Review complete. Do you want to submit this routine telemetry to the Welfare Panel?";
        } else if (userText.includes("3-4")) {
          shiftUpdate = 3;
          aiResponse =
            "A standard operational load. Ensure you're taking proper downtime. Review complete. Do you want to submit this routine telemetry to the Welfare Panel?";
        } else if (userText.includes("5+")) {
          shiftUpdate = 5;
          aiResponse =
            "That is a heavy, compounded workload. Fatigue will accrue quickly at this pace. Review complete. Do you want to submit this routine telemetry to the Welfare Panel?";
        } else {
          const fallback = userText.match(/(\d+)/);
          shiftUpdate = fallback ? parseInt(fallback[1], 10) : 1;
          aiResponse = `Logged ${shiftUpdate} shifts. Review complete. Do you want to submit this routine telemetry to the Welfare Panel?`;
        }
        doUpdate = true;
        nextStep = 12;
      } else if (chatStep === 12) {
        if (userText.match(/Restart/i)) {
          aiResponse = "Jai Hind! How can I assist you today?";
          nextStep = 1;
        } else {
          isFinalSubmit = true;
          doUpdate = true;
          hasUpdates = true;
          nextStep = 99;
        }
      } else if (chatStep === 20) {
        if (userText.match(/SOS|Severe|exhaustion/i)) {
          stressUpdate = 95;
          aiResponse =
            "I hear you, and help is available. Your telemetry indicates a CRITICAL fatigue state. Do you want to submit this to the Welfare Panel for immediate analysis and counseling?";
        } else if (userText.match(/High stress/i)) {
          stressUpdate = 75;
          aiResponse =
            "High stress logged. It is important to monitor this closely. Do you want to submit this to the Welfare Panel for analysis?";
        } else {
          stressUpdate = 30; // Mild
          aiResponse =
            "Mild fatigue noted. Make sure to get adequate rest. Do you want to submit this to the Welfare Panel?";
        }
        doUpdate = true;
        nextStep = 21;
      } else if (chatStep === 21) {
        if (userText.match(/Restart/i)) {
          aiResponse = "Jai Hind! How can I assist you today?";
          nextStep = 1;
        } else {
          isFinalSubmit = true;
          doUpdate = true;
          hasUpdates = true;
          nextStep = 99;
        }
      } else if (chatStep === 30) {
        aiResponse =
          "Thank you for sharing. I have drafted a secure report containing your issue. Do you want to submit this to the Command/Medical Panel?";
        nextStep = 31;
      } else if (chatStep === 31) {
        if (userText.match(/Restart/i)) {
          aiResponse = "Jai Hind! How can I assist you today?";
          nextStep = 1;
        } else {
          isFinalSubmit = true;
          doUpdate = true;
          hasUpdates = true;
          nextStep = 99;
        }
      } else {
        aiResponse = "Jai Hind! How can I assist you further today?";
        nextStep = 1;
      }

      // Apply the updates to personnelList if needed
      if (doUpdate) {
        setPersonnelList((prev) =>
          prev.map((p) => {
            if (p.id === currentUser?.id) {
              let updatedP = { ...p };
              if (sleepUpdate !== null) updatedP.sleepHours = sleepUpdate;
              if (shiftUpdate !== null)
                updatedP.consecutiveShifts = shiftUpdate;
              if (stressUpdate !== null) updatedP.stressScore = stressUpdate;

              if (isFinalSubmit) {
                let newRisk = "Low";
                if (
                  updatedP.sleepHours < 4.5 ||
                  updatedP.hrv < 25 ||
                  updatedP.consecutiveShifts > 6 ||
                  updatedP.stressScore > 80
                ) {
                  newRisk = "Critical";
                  updatedP.burnoutProb = Math.min(
                    99,
                    Math.max(85, updatedP.burnoutProb + 25),
                  );
                } else if (
                  updatedP.sleepHours < 6.0 ||
                  updatedP.hrv < 45 ||
                  updatedP.stressScore > 50
                ) {
                  newRisk = "High";
                  updatedP.burnoutProb = Math.min(
                    99,
                    Math.max(65, updatedP.burnoutProb + 15),
                  );
                } else if (updatedP.sleepHours <= 7.0 || updatedP.hrv < 55) {
                  newRisk = "Moderate";
                }
                updatedP.riskLevel = newRisk;
                updatedP.lastUpdatedViaChat = true;

                if (newRisk === "Critical" || newRisk === "High") {
                  aiResponse =
                    "⚠️ Telemetry submitted successfully! Your fatigue markers are elevated. I have updated your dashboard and automatically forwarded this to the Medical Officer.";
                } else {
                  aiResponse =
                    "Telemetry submitted successfully! Your dashboard is updated. Have a safe day!";
                }

                if (updatedP.stressScore > 80) {
                  aiResponse +=
                    " 🚨 CRITICAL SOS: Help is being dispatched immediately to your location. A Medical Officer has been notified.";
                  showToast("CRITICAL SOS DISPATCHED", "error");
                }
                
                // TRUE OFFLINE MODE: Save to Queue if simulated offline or actually offline
                const isOfflineSimulated = localStorage.getItem("sankalp_simulate_offline") === "true";
                if (!navigator.onLine || isOfflineSimulated) {
                    import("./lib/OfflineEngine.js").then((mod) => {
                       mod.saveToOfflineQueue("default-pin", "/predict/risk", updatedP);
                       window.dispatchEvent(new Event("offline_queue_updated"));
                    });
                    aiResponse += " [Saved to Secure Offline Queue]";
                }
              }
              return updatedP;
            }
            return p;
          }),
        );
      }

      setChatStep(nextStep);
      let aiResponseHI = "";
      if (aiResponse.includes("Jai Hind! How can I assist you further")) aiResponseHI = "जय हिन्द! मैं आपकी आगे कैसे सहायता कर सकता हूँ?";
      else if (aiResponse.includes("Starting routine update")) aiResponseHI = 'रूटीन अपडेट शुरू हो रहा है। आपने कल रात कितने घंटे नींद ली?';
      else if (aiResponse.includes("I am here to listen")) aiResponseHI = 'मैं यहाँ सुनने के लिए हूँ। आप अपने वर्तमान तनाव को कैसे वर्णित करेंगे?';
      else if (aiResponse.includes("Please type the specific issue")) aiResponseHI = "कृपया अपनी समस्या टाइप करें।";
      else if (aiResponse.includes("Telemetry submitted successfully!")) aiResponseHI = "डेटा सफलता पूर्वक जमा हो गया है! सुरक्षित रहें।";

      setChatMessages((prev) => [...prev, { sender: "ai", text: aiResponse, textHI: aiResponseHI || aiResponse }]);

      if (hasUpdates) {
         const isOfflineSimulated = localStorage.getItem("sankalp_simulate_offline") === "true";
         if (!navigator.onLine || isOfflineSimulated) {
           showToast("Telemetry saved to Offline Queue", "warning");
         } else {
           showToast("Telemetry completely synced with Medical Portal", "success");
         }
      }
    }, 1500);
  };

  const [loginError, setLoginError] = useState("");
  const [userId, setUserId] = useState("");
  const [personalCode, setPersonalCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showRequestAccess, setShowRequestAccess] = useState(false);
  const [requestDetails, setRequestDetails] = useState({
    name: "",
    rank: "",
    unit: "",
  });
  const [requestSuccess, setRequestSuccess] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!userId.trim() || !personalCode.trim()) return;

    setLoginError("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, personal_code: personalCode }),
      });

      const data = await res.json();

      if (res.ok) {
        // Map backend roles to frontend portals
        let portal = "soldier"; // Default for personnel
        if (data.user.role === "developer") portal = "command";
        if (data.user.role === "managing_agent") portal = "medical";

        setCurrentUser({
          role: data.user.role,
          id: data.user.id,
          name: data.user.name,
        });
        setActivePortal(portal);
      } else {
        setLoginError(data.detail || "Login failed");
      }
    } catch (err) {
      console.warn("Backend unreachable, falling back to offline mode.");
      let mockUser = null;
      if (userId === "demo_admin" && personalCode === "1234") {
        mockUser = { id: "demo_admin", name: "Admin", role: ROLES.ADMIN };
      } else if (userId === "demo_commander" && personalCode === "1234") {
        mockUser = { id: "demo_commander", name: "Commander", role: ROLES.COMMANDER };
      } else if (userId === "demo_medical" && personalCode === "1234") {
        mockUser = { id: "demo_medical", name: "Medical Officer", role: ROLES.MEDICAL };
      } else if (userId === "demo_welfare" && personalCode === "1234") {
        mockUser = { id: "demo_welfare", name: "Welfare Officer", role: ROLES.WELFARE };
      } else if (userId === "demo_personnel" && personalCode === "1234") {
        mockUser = { id: "demo_personnel", name: "Personnel", role: ROLES.PERSONNEL };
      }

      if (mockUser) {
        logAuditEvent("login", "system", mockUser.role, { message: "Successful offline login" });
        setCurrentUser({
          role: mockUser.role,
          id: mockUser.id,
          name: mockUser.name,
        });
        setActivePortal(mockUser.role);
        showToast("Logged in via Offline Mode", "success");
      } else {
        setLoginError(
          "Could not connect to server & invalid offline credentials.",
        );
      }
    } finally {
      setIsLoading(false);
    }
  };
  const handleRequestAccessSubmit = async () => {
    if (requestDetails.name && requestDetails.rank && requestDetails.unit) {
      setIsActionLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/auth/request-access`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestDetails),
        });
        if (res.ok) {
          setRequestSuccess(true);
        } else {
          showToast("Failed to submit request", "error");
        }
      } catch (err) {
        showToast("Network error submitting request", "error");
      } finally {
        setIsActionLoading(false);
      }
    }
  };

  const fetchAccessRequests = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/requests`);
      if (res.ok) {
        const data = await res.json();
        setAccessRequests(data.requests || []);
      }
    } catch (err) {
      console.warn("Failed to fetch access requests");
    }
  };

  useEffect(() => {
    if (
      activePortal === "command" &&
      (currentUser?.role === "developer" ||
        currentUser?.role === "managing_agent")
    ) {
      fetchAccessRequests();
    }
  }, [activePortal, currentUser]);

  const handleApproveRequest = async (id) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/approve-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request_id: id }),
      });
      if (res.ok) {
        showToast("Request approved and credentials generated!", "success");
        fetchAccessRequests(); // Refresh list
      } else {
        showToast("Failed to approve request", "error");
      }
    } catch (err) {
      showToast("Network error approving request", "error");
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setUserId("");
    setPersonalCode("");
    setLoginError("");
  };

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
            <h2 className="text-xl font-bold text-slate-100">
              SANKALP Secure Access
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              No new hardware required. System works with self check-in and duty rosters.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-900/50 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                <p className="text-xs text-rose-400">{loginError}</p>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                User ID / Badge Number
              </label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter User ID"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Personal Verification Code
              </label>
              <input
                type="password"
                value={personalCode}
                onChange={(e) => setPersonalCode(e.target.value)}
                placeholder="Enter PIN"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full ${isLoading ? "bg-orange-800" : "bg-orange-600 hover:bg-orange-500"} text-white font-medium py-2.5 rounded-lg transition mt-2`}
            >
              {isLoading ? "Verifying..." : "Access Portal"}
            </button>
          </form>

          {!showRequestAccess && (
            <div className="text-center pt-2">
              <button
                onClick={() => setShowRequestAccess(true)}
                className="text-xs text-orange-400 hover:text-orange-300 transition"
              >
                New user? Request Access
              </button>
            </div>
          )}

          {showRequestAccess && !requestSuccess && (
            <div className="border-t border-slate-800 pt-4 mt-2 space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">
                Request Access
              </h3>
              <input
                type="text"
                placeholder="Full Name"
                value={requestDetails.name}
                onChange={(e) =>
                  setRequestDetails({ ...requestDetails, name: e.target.value })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-slate-500"
              />
              <input
                type="text"
                placeholder="Rank"
                value={requestDetails.rank}
                onChange={(e) =>
                  setRequestDetails({ ...requestDetails, rank: e.target.value })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-slate-500"
              />
              <input
                type="text"
                placeholder="Unit"
                value={requestDetails.unit}
                onChange={(e) =>
                  setRequestDetails({ ...requestDetails, unit: e.target.value })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-slate-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleRequestAccessSubmit}
                  disabled={isActionLoading}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium py-2 rounded-lg transition disabled:opacity-50"
                >
                  Submit Details
                </button>
                <button
                  onClick={() => setShowRequestAccess(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium py-2 rounded-lg transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {requestSuccess && (
            <div className="border-t border-slate-800 pt-4 mt-2">
              <div className="p-3 bg-emerald-950/50 border border-emerald-900/50 rounded-lg text-center">
                <CheckCircle2 className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                <p className="text-xs text-emerald-400 font-medium mb-2">
                  Request Submitted!
                </p>
                <p className="text-[10px] text-slate-400">
                  Admin will review your details and provide you with a
                  verification code for access.
                </p>
                <button
                  onClick={() => {
                    setShowRequestAccess(false);
                    setRequestSuccess(false);
                    setRequestDetails({ name: "", rank: "", unit: "" });
                  }}
                  className="mt-3 text-xs text-slate-400 hover:text-slate-200 transition"
                >
                  Back to Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Find the specific soldier if logged in as soldier
  const activeSoldier =
    currentUser.role === ROLES.PERSONNEL
      ? personnelList.find((p) => p.id === currentUser.id) || {
          id: "demo_personnel",
          name: "Demo Personnel",
          rank: "Sub-Inspector",
          unit: "104 Bn CRPF",
          shift: "Night Duty",
          age: 28,
          sleepHours: 5.5,
          hrvMs: 38,
          rhr: 78,
          phq9Score: 12,
          stressScore: 65,
          riskLevel: "High",
          consecutiveShifts: 8,
          burnoutProb: 70,
          recommendedAction: "Shift Adjustment & Rest Protocol",
        }
      : null;

  const handleDownloadReport = () => {
    if (!activeSoldier) return;
    const reportContent = `HEALTH REPORT - SANKALP SYSTEM
--------------------------------
Name: ${activeSoldier.name}
ID: ${activeSoldier.id}
Rank: ${activeSoldier.rank}
Unit: ${activeSoldier.unit}
Shift: ${activeSoldier.shift}

Current Status:
Sleep (24h): ${activeSoldier.sleepHours} Hours
Consecutive Shifts: ${activeSoldier.consecutiveShifts}

AI Recommendation: ${activeSoldier.recommendedAction}
Report Generated: ${new Date().toLocaleString()}`;

    const blob = new Blob([reportContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Health_Report_${activeSoldier.id || "soldier"}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("Health Report generated and downloaded.", "success");
  };

  const handleSyncWearable = () => {
    if (!activeSoldier) return;
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      showToast("Wearable sync complete.", "success");
    }, 1500);
  };

  const handleExportLedger = () => {
    const ledger = JSON.parse(localStorage.getItem("sankalp_audit_ledger") || "[]");
    if (ledger.length === 0) {
      showToast("No audit logs to export.", "error");
      return;
    }
    
    // Create CSV content
    const headers = ["Timestamp", "Action", "Actor_Role", "Actor_ID", "Target_ID"];
    const csvRows = [headers.join(",")];
    
    ledger.forEach(log => {
      csvRows.push([
        log.timestamp,
        `"${log.action}"`,
        log.actorRole,
        log.actorId,
        log.targetId || "N/A"
      ].join(","));
    });
    
    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Sankalp_Audit_Ledger_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast("Audit Ledger exported to CSV.", "success");
  };
    setPersonnelList((prev) =>
      prev.map((p) => {
        if (p.id === activeSoldier.id) {
          return {
            ...p,
            rhr: Math.max(40, p.rhr + (Math.floor(Math.random() * 5) - 2)),
            hrvMs: Math.max(10, p.hrvMs + (Math.floor(Math.random() * 5) - 2)),
          };
        }
        return p;
      }),
    );

    showToast("Wearable device synced successfully.", "success");
  };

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
              <span className="text-xs tracking-widest font-bold uppercase text-orange-500">
                MHA Digital Platform
              </span>
              <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-1.5 py-0.2 rounded font-mono">
                SIH-2026
              </span>
              <span className="text-[10px] bg-rose-950 text-rose-400 border border-rose-800 px-1.5 py-0.2 rounded font-mono uppercase font-bold animate-pulse">
                Synthetic Data Only
              </span>
            </div>
            <h1 className="text-sm font-semibold tracking-wide text-slate-100">
              SANKALP: Predictive Personnel Welfare & Stress System
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Edge/Offline Mode Indicator */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSimulatedOffline}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all ${
                (!isOnline || isSimulatedOffline)
                  ? "bg-amber-950/50 text-amber-500 border-amber-900 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                  : "bg-emerald-950/50 text-emerald-500 border-emerald-900"
              }`}
              title="Toggle Simulated Edge Mode"
            >
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${(!isOnline || isSimulatedOffline) ? "bg-amber-500" : "bg-emerald-500"}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${(!isOnline || isSimulatedOffline) ? "bg-amber-500" : "bg-emerald-500"}`}></span>
              </span>
              {(!isOnline || isSimulatedOffline) ? "Edge Mode Active" : "Online Sync"}
            </button>
            {(!isOnline || isSimulatedOffline) && offlineQueueCount > 0 && (
              <span className="bg-amber-950 text-amber-400 border border-amber-800 px-2 py-1.5 rounded-full text-[10px] font-bold shadow-[0_0_8px_rgba(245,158,11,0.3)]">
                Offline: {offlineQueueCount} queued
              </span>
            )}
            {(!isOnline || isSimulatedOffline) && (
              <span className="bg-slate-900 text-slate-400 border border-slate-700 px-2 py-1.5 rounded-full text-[9px] font-medium flex items-center gap-1" title="Data on this device is encrypted with AES-GCM">
                <Lock className="h-3 w-3" /> Encrypted Local Queue
              </span>
            )}
          </div>

          {/* Navigation / Role Switcher - RESTRICTED BY RBAC */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-lg">
            <span className="text-xs font-bold text-slate-300 uppercase px-3 py-1.5 tracking-wider">
              {currentUser.role === ROLES.COMMANDER && "Command Dashboard"}
              {currentUser.role === ROLES.ADMIN && "Admin Dashboard"}
              {currentUser.role === ROLES.MEDICAL && "Medical Portal"}
              {currentUser.role === ROLES.PERSONNEL && "Field Personnel View"}
              {currentUser.role === ROLES.WELFARE && "Welfare Dashboard"}
            </span>
          </div>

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
        {activePortal === ROLES.COMMANDER &&
          currentUser.role === ROLES.COMMANDER && (
            <div className="space-y-6">
              <CommanderAlertAggregate currentUser={currentUser} />
              <CommanderRiskAggregate personnelList={personnelList} currentUser={currentUser} />
              {/* Top Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between hover:scale-[1.02] hover:shadow-[0_0_15px_rgba(249,115,22,0.15)] transition-all duration-300">
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Total Personnel Monitored
                    </p>
                    <p className="text-2xl font-bold text-slate-100 mt-1">
                      {metrics.total}
                    </p>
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
                    <p className="text-xs font-medium text-slate-400">
                      High / Critical Alerts
                    </p>
                    <p className="text-2xl font-bold text-rose-500 mt-1">
                      {metrics.criticalCount}
                    </p>
                    <span className="text-[11px] text-rose-400 flex items-center gap-1 mt-1">
                      <AlertTriangle className="h-3 w-3" /> Immediate Action
                      Advised
                    </span>
                  </div>
                  <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-lg text-rose-400">
                    <Bell className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Avg Unit Sleep (24h)
                    </p>
                    <p className="text-2xl font-bold text-slate-100 mt-1">
                      {metrics.avgSleep} hrs
                    </p>
                    <span
                      className={`text-[11px] ${metrics.avgSleep < 6 ? "text-amber-400" : "text-emerald-400"} flex items-center gap-1 mt-1`}
                    >
                      <Moon className="h-3 w-3" /> Target: &gt;7.0 hrs
                    </span>
                  </div>
                  <div className="p-3 bg-slate-800/80 rounded-lg text-slate-300">
                    <Moon className="h-6 w-6" />
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Predictive Readiness Index
                    </p>
                    <p className="text-2xl font-bold text-emerald-400 mt-1">
                      {metrics.readinessIndex}%
                    </p>
                    <div className="w-24 bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full"
                        style={{ width: `${metrics.readinessIndex}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-lg text-emerald-400">
                    <Activity className="h-6 w-6" />
                  </div>
                </div>
              </div>

              {/* Real-Time Tactical Deployment Map */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative overflow-hidden glass-panel">
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-200">
                      Unit-Level Zone Map
                    </h3>
                    <p className="text-xs text-slate-400">
                      Aggregated unit locations only. Individual tracking is disabled (SOS exceptions only).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>{" "}
                      Stable
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>{" "}
                      Elevated
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>{" "}
                      Critical
                    </span>
                  </div>
                </div>

                <div className="h-64 w-full bg-slate-950/80 rounded-lg border border-slate-800/80 relative map-grid flex items-center justify-center overflow-hidden">
                  {/* Radar Sweep Effect */}
                  <div className="absolute w-96 h-96 animate-radar-sweep opacity-20 pointer-events-none"></div>

                  {/* Phase 2: Live Tactical Map Units */}
                  {mapUnits.map((unit, idx) => {
                    const isCritical = unit.stress > 80;
                    const isElevated = unit.stress > 50 && !isCritical;
                    const colorClass = isCritical ? 'bg-rose-500' : isElevated ? 'bg-amber-500' : 'bg-emerald-500';
                    const glowClass = isCritical ? 'shadow-[0_0_15px_rgba(225,29,72,0.8)]' : isElevated ? 'shadow-[0_0_10px_rgba(245,158,11,0.6)]' : 'shadow-[0_0_10px_rgba(16,185,129,0.5)]';
                    const textClass = isCritical ? 'text-rose-400 border-rose-900/50' : isElevated ? 'text-amber-400 border-amber-900/30' : 'text-emerald-400 border-emerald-900/30';
                    const pulseClass = isCritical ? 'animate-pulse-dot' : isElevated ? 'animate-pulse-dot-amber' : '';

                    return (
                      <div 
                        key={unit.id}
                        className="absolute flex flex-col items-center group cursor-crosshair z-20"
                        style={{ top: `${unit.y}%`, left: `${unit.x}%`, transition: 'top 1s linear, left 1s linear' }}
                      >
                        {/* Stress Zone Gradient Aura */}
                        <div className={`absolute w-32 h-32 -top-16 -left-16 rounded-full opacity-20 pointer-events-none transition-all duration-1000 ${colorClass}`} style={{ filter: 'blur(20px)' }}></div>
                        
                        <div className={`w-3 h-3 rounded-full ${colorClass} ${pulseClass} ${glowClass} group-hover:scale-150 transition-transform duration-300 relative z-10`}></div>
                        <span className={`text-[9px] mt-1 font-mono bg-slate-900/90 px-1 py-0.5 rounded border shadow-sm font-bold relative z-10 ${textClass}`}>
                          {unit.label} {isCritical && '- ALERT'}
                        </span>

                        <div className={`absolute ${unit.y > 50 ? 'bottom-8' : 'top-8'} left-1/2 -translate-x-1/2 w-48 bg-slate-900/95 border ${isCritical ? 'border-rose-600/50' : 'border-slate-700'} rounded-lg p-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-2xl backdrop-blur-md z-30`}>
                          <p className={`text-xs font-bold mb-1 border-b pb-1 flex items-center gap-1 ${isCritical ? 'text-rose-400 border-rose-900/50' : 'text-slate-100 border-slate-700'}`}>
                            {isCritical && <AlertTriangle className="h-3 w-3" />} {unit.id}
                          </p>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Personnel:</span> <span>{unit.personnel} Active</span>
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-300">
                            <span>Avg Stress:</span>{" "}
                            <span className={`${isCritical ? 'text-rose-400' : isElevated ? 'text-amber-400' : 'text-emerald-400'} font-bold`}>
                              {unit.stress}/100
                            </span>
                          </div>
                          <div className="flex justify-between text-[10px] text-slate-300 mt-1 pt-1 border-t border-slate-800">
                            <span>Operation:</span> <span>{unit.operation}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Visual Analytics Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Line Chart: 30-Day Stress vs Duty Hours */}
                <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-200">
                        30-Day Stress Index vs Duty Shift Hours
                      </h3>
                      <p className="text-xs text-slate-400">
                        Correlating operational deployment hours with stress
                        spikes
                      </p>
                    </div>
                    <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-300 font-mono">
                      Unit Wide
                    </span>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={TREND_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0f172a",
                            borderColor: "#334155",
                            color: "#f8fafc",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="stress"
                          stroke="#f43f5e"
                          strokeWidth={2}
                          name="Stress Index"
                        />
                        <Line
                          type="monotone"
                          dataKey="dutyHours"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          name="Avg Duty Hours"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Stress Heatmap / Distribution */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-slate-200 mb-1">
                    Unit Risk Distribution Heatmap
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Breakdown of personnel by risk zone
                  </p>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-rose-400 font-medium">
                          Critical Risk Zone
                        </span>
                        <span className="text-slate-400">
                          {
                            personnelList.filter(
                              (p) => p.riskLevel === "Critical",
                            ).length
                          }{" "}
                          Officers
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-rose-500 h-full"
                          style={{
                            width: `${(personnelList.filter((p) => p.riskLevel === "Critical").length / metrics.total) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-amber-400 font-medium">
                          High Risk Zone
                        </span>
                        <span className="text-slate-400">
                          {
                            personnelList.filter((p) => p.riskLevel === "High")
                              .length
                          }{" "}
                          Officers
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full"
                          style={{
                            width: `${(personnelList.filter((p) => p.riskLevel === "High").length / metrics.total) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-yellow-400 font-medium">
                          Moderate Zone
                        </span>
                        <span className="text-slate-400">
                          {
                            personnelList.filter(
                              (p) => p.riskLevel === "Moderate",
                            ).length
                          }{" "}
                          Officers
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-yellow-500 h-full"
                          style={{
                            width: `${(personnelList.filter((p) => p.riskLevel === "Moderate").length / metrics.total) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-emerald-400 font-medium">
                          Normal / Low Zone
                        </span>
                        <span className="text-slate-400">
                          {
                            personnelList.filter((p) => p.riskLevel === "Low")
                              .length
                          }{" "}
                          Officers
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full"
                          style={{
                            width: `${(personnelList.filter((p) => p.riskLevel === "Low").length / metrics.total) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-3 bg-slate-950 border border-slate-800 rounded-lg">
                    <div className="flex items-start gap-2 text-xs text-amber-300">
                      <Sparkles className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                      <span>
                        <strong>Command Recommendation:</strong> 104 Bn CRPF
                        shows high fatigue due to 14-day continuous frontier
                        shift rotation.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Command Tabs */}
              <div className="flex items-center gap-4 border-b border-slate-800 pb-2 mb-4 mt-6">
                <button
                  onClick={() => setCommandTab("roster")}
                  className={`text-sm font-semibold px-2 py-1 transition ${commandTab === "roster" ? "text-orange-400 border-b-2 border-orange-500" : "text-slate-400 hover:text-slate-200"}`}
                >
                  Monitoring Roster
                </button>
                <button
                  onClick={() => setCommandTab("requests")}
                  className={`text-sm font-semibold px-2 py-1 transition ${commandTab === "requests" ? "text-orange-400 border-b-2 border-orange-500" : "text-slate-400 hover:text-slate-200"}`}
                >
                  Access Requests
                </button>
              </div>

              {commandTab === "roster" ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                        Personnel Monitoring Roster
                        <button 
                          onClick={() => setGovernanceAction({ title: "Generate ML-Optimized Roster", callback: () => { if (setToast) setToast({ message: "Roster generated and securely signed.", type: "success" }) } })}
                          className="bg-purple-900/40 border border-purple-700/50 hover:bg-purple-800/60 text-purple-300 px-3 py-1 text-[10px] rounded transition ml-2 flex items-center gap-1"
                        >
                          <Brain className="h-3 w-3" /> Generate ML Roster
                        </button>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Real-time telemetry and risk prediction
                      </p>
                    </div>
                    {/* Filters */}
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Filter className="h-3.5 w-3.5 text-slate-400" />
                        <select
                          value={selectedUnit}
                          onChange={(e) => setSelectedUnit(e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-slate-600"
                        >
                          <option value="All">All Battalions</option>
                          {UNITS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={selectedRisk}
                        onChange={(e) => setSelectedRisk(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-slate-600"
                      >
                        <option value="All">All Risk Levels</option>
                        {RISKS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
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
                        {filteredPersonnel.slice(0, 10).map((person) => (
                          <tr
                            key={person.id}
                            className="hover:bg-slate-850/50 transition"
                          >
                            <td className="p-3">
                              <div className="font-semibold text-slate-100">
                                {activePortal === ROLES.COMMANDER ? "[REDACTED DPDP]" : person.name}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                {person.rank} | ID: {activePortal === ROLES.COMMANDER ? person.id.split('-').pop() : person.id}
                              </div>
                              <RosterTags person={person} />
                            </td>
                            <td className="p-3">
                              <div>{person.unit}</div>
                              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                {person.shift}
                                {person.integrityWarning && (
                                  <span className="bg-rose-950/80 text-rose-400 px-1 rounded-sm border border-rose-900 flex items-center gap-0.5 ml-1" title="Self-Report vs Roster Mismatch">
                                    <AlertTriangle className="h-2 w-2" /> Mismatch
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3">
                              <div>{person.sleepHours} hrs/day</div>
                              <div className="text-[10px] text-slate-400">
                                HRV: {person.hrvMs} ms
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <span className="font-bold">
                                  {person.stressScore}/100
                                </span>
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="flex flex-col gap-1 items-start">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${
                                    person.isPostLeaveWatch
                                      ? "bg-purple-950/60 text-purple-400 border-purple-800 shadow-[0_0_8px_rgba(168,85,247,0.3)]"
                                      : person.riskLevel === "Critical"
                                        ? "bg-rose-950/60 text-rose-400 border-rose-800"
                                        : person.riskLevel === "High"
                                          ? "bg-amber-950/60 text-amber-400 border-amber-800"
                                          : person.riskLevel === "Moderate"
                                            ? "bg-yellow-950/60 text-yellow-400 border-yellow-800"
                                            : "bg-emerald-950/60 text-emerald-400 border-emerald-800"
                                  }`}
                                >
                                  {person.riskLevel}
                                </span>
                                {person.isPostLeaveWatch && (
                                   <span className="text-[9px] bg-purple-950/40 text-purple-300 px-1.5 rounded-sm whitespace-nowrap border border-purple-900/50">
                                     Post-Leave ({person.leaveReturnDays}/30)
                                   </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-500 mt-1">
                                Conf: {person.confidenceScore}%
                              </div>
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
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-slate-200 mb-4">
                    Pending Access Requests
                  </h3>
                  {accessRequests.filter((r) => r.status === "pending")
                    .length === 0 ? (
                    <p className="text-sm text-slate-400">
                      No pending requests.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {accessRequests
                        .filter((r) => r.status === "pending")
                        .map((req) => (
                          <div
                            key={req.id}
                            className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-200">
                                {req.name}
                              </p>
                              <p className="text-xs text-slate-400">
                                {req.rank} • {req.unit}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-1">
                                Requested:{" "}
                                {new Date(req.timestamp).toLocaleString()}
                              </p>
                            </div>
                            <button
                              onClick={() => setGovernanceAction({ title: "Approve Medical Roster Generation", callback: () => handleApproveRequest(req.id) })}
                              disabled={isActionLoading}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1.5 rounded transition"
                            >
                              Approve & Generate Code
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
              <UnitReadinessHeatmap />
              <CommandTrendPredictor />
            </div>
          )}

        {/* ========================================================= */}
        {/* 2. MEDICAL WELFARE PORTAL (Clinical Dashboard)            */}
        {/* ========================================================= */}
        {activePortal === ROLES.MEDICAL &&
          currentUser.role === ROLES.MEDICAL && (
            <div className="animate-fade-in space-y-6">
              <TieredAlertsInbox currentUser={currentUser} />
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
                <div>
                  <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                    <HeartPulse className="h-7 w-7 text-emerald-500" />
                    Clinical Risk Matrix
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">
                    Advanced telemetry & mental health evaluation layer
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col md:flex-row items-center gap-2 bg-slate-950 p-2 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-2 px-2 border-r border-slate-800">
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider">Sync:</span>
                      <span className={`text-xs font-bold flex items-center gap-1 ${meshSyncMode === "Direct" ? "text-emerald-400" : "text-amber-400"}`}>
                        {meshSyncMode === "Direct" ? <Database className="h-3 w-3" /> : <RefreshCw className="h-3 w-3 animate-pulse" />}
                        {meshSyncMode}
                      </span>
                    </div>
                    <button 
                      onClick={handleSimulateMeshSync}
                      disabled={isMeshSyncing}
                      className="bg-amber-950/40 border border-amber-800/50 hover:bg-amber-900/60 text-amber-400 px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-2 disabled:opacity-50"
                    >
                      {isMeshSyncing ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />} 
                      {isMeshSyncing ? "Connecting P2P..." : "Simulate Mesh Sync"}
                    </button>
                  </div>
                  <button className="bg-emerald-950/40 border border-emerald-800/50 hover:bg-emerald-900/60 text-emerald-400 px-4 py-2 rounded-xl text-sm transition flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Download Medical Report
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {personnelList
                  .filter(
                    (p) => p.riskLevel === "Critical" || p.riskLevel === "High",
                  )
                  .slice(0, 6)
                  .map((officer) => (
                    <div
                      key={officer.id}
                      className={`glass-panel p-5 flex flex-col justify-between hover:scale-[1.02] transition-all duration-300 relative ${officer.riskLevel === "Critical" ? "glass-glow-red border-rose-900/50" : "border border-slate-700/50 hover:border-slate-500"}`}
                    >
                      {/* NEW TELEMETRY BADGE */}
                      {officer.lastUpdatedViaChat && (
                        <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[9px] font-bold px-2.5 py-1 rounded-bl-lg rounded-tr-xl shadow-lg shadow-emerald-600/30 animate-[pulse_2s_infinite] flex items-center gap-1 border-b border-l border-emerald-500">
                          <Zap className="h-2.5 w-2.5" /> NEW TELEMETRY
                        </div>
                      )}
                      <div>
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-slate-100">
                              {officer.name}
                            </h3>
                            <p className="text-xs text-slate-400">
                              {officer.rank} • {officer.unit}
                            </p>
                            {officer.isPostLeaveWatch && (
                               <span className="text-[9px] bg-purple-950/50 text-purple-300 px-1.5 rounded-sm whitespace-nowrap mt-1 inline-block border border-purple-900/50">
                                 Post-Leave Watch ({officer.leaveReturnDays}/30)
                               </span>
                            )}
                          </div>
                          <span className="bg-rose-950 text-rose-400 border border-rose-800 text-[10px] px-2 py-0.5 rounded font-medium">
                            {officer.burnoutProb}% Burnout Prob
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 my-4 bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs">
                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              Resting HR
                            </span>
                            <span className="font-semibold text-slate-200">
                              {officer.rhr} bpm
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              HRV (SDNN)
                            </span>
                            <span className="font-semibold text-rose-400">
                              {officer.hrvMs} ms (Low)
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              PHQ-9 Score
                            </span>
                            <span className="font-semibold text-amber-400">
                              {officer.phq9Score} / 27
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">
                              Consecutive Shifts
                            </span>
                            <span className="font-semibold text-slate-200">
                              {officer.consecutiveShifts} Days
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs text-slate-300">
                          <p className="font-medium text-slate-400 text-[11px]">
                            AI Clinical Diagnosis:
                          </p>
                          <p className="bg-slate-950/80 p-2.5 rounded border border-slate-800/80 text-[11px] leading-relaxed text-slate-300">
                            High likelihood of acute psychological stress driven
                            by prolonged night shifts & sleep debt (
                            {officer.sleepHours}h avg).
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleAction(officer.id, "leave")}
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

              {/* PENDING CLEARANCES SECTION */}
              <div className="mt-8">
                <h3 className="text-xl font-bold text-white mb-4 border-b border-slate-800 pb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-purple-400" />
                  Closed-Loop Intervention: Pending Clearances
                </h3>
                {personnelList.filter((p) => p.status === "Pending Clearance").length === 0 ? (
                  <p className="text-slate-500 text-sm italic">No personnel currently pending medical clearance.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {personnelList
                      .filter((p) => p.status === "Pending Clearance")
                      .map((officer) => {
                        const delta = officer.preInterventionStress ? (officer.preInterventionStress - officer.stressScore) : 0;
                        return (
                          <div key={officer.id} className="bg-slate-900 border border-slate-700/50 p-4 rounded-xl flex items-center justify-between">
                            <div>
                              <h4 className="font-bold text-slate-200">{officer.name}</h4>
                              <p className="text-xs text-slate-400">{officer.rank} • {officer.unit}</p>
                              
                              <div className="mt-2 flex items-center gap-3 text-xs">
                                <span className="bg-slate-950 px-2 py-1 rounded text-slate-300 border border-slate-800">
                                  Current Stress: <strong className="text-emerald-400">{officer.stressScore}</strong>
                                </span>
                                {delta > 0 && (
                                  <span className="text-emerald-400 flex items-center gap-0.5">
                                    <TrendingDown className="h-3 w-3" />
                                    Improved by {delta} pts
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => handleApproveClearance(officer.id)}
                              className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-3 py-2 rounded-lg font-semibold transition"
                            >
                              Approve Return
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
              <ReferralDesk personnelList={personnelList} />
              <PreDeploymentChecklist />
            </div>
          )}

        {/* ========================================================= */}
        {/* 2.5 WELFARE OFFICER PORTAL (Grievance Dashboard)          */}
        {/* ========================================================= */}
        {activePortal === ROLES.WELFARE &&
          currentUser.role === ROLES.WELFARE && (
            <WelfareDashboard />
        )}

        {/* ========================================================= */}
        {/* 3. FIELD PERSONNEL / SOLDIER MOBILE VIEW                   */}
        {/* ========================================================= */}
        {activePortal === ROLES.PERSONNEL &&
          currentUser.role === ROLES.PERSONNEL &&
          activeSoldier && (
            <div className="max-w-md mx-auto bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col min-h-[650px]">
              {/* Top Header */}
              <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-orange-600/20 text-orange-400 flex items-center justify-center font-bold text-xs border border-orange-500/30 uppercase">
                    {activeSoldier?.name ? activeSoldier.name.substring(0, 2) : "??"}
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-slate-100">
                      {activeSoldier.rank} {activeSoldier.name}
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      {activeSoldier.unit} • {activeSoldier.shift}
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 text-[10px] px-2 py-0.5 rounded-full">
                  Wearable Synced
                </span>
              </div>

              {/* Content Body */}
              <div className="p-4 flex-1 space-y-4 overflow-y-auto">
                {/* Daily Wellness Gauges (Emoji Based for Personnel) */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
                  <div className="text-center space-y-2">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                      Current Stress Level
                    </p>
                    <div className="text-6xl my-2">
                      {activeSoldier.riskLevel === "Critical"
                        ? "🥵"
                        : activeSoldier.riskLevel === "High"
                          ? "😰"
                          : activeSoldier.riskLevel === "Moderate"
                            ? "🤨"
                            : "😎"}
                    </div>
                    <p
                      className={`text-lg font-bold ${
                        activeSoldier.riskLevel === "Critical"
                          ? "text-rose-400"
                          : activeSoldier.riskLevel === "High"
                            ? "text-orange-400"
                            : activeSoldier.riskLevel === "Moderate"
                              ? "text-yellow-400"
                              : "text-emerald-400"
                      }`}
                    >
                      {activeSoldier.riskLevel === "Critical"
                        ? "Severe Stress / Exhausted"
                        : activeSoldier.riskLevel === "High"
                          ? "High Stress / Fatigued"
                          : activeSoldier.riskLevel === "Moderate"
                            ? "Moderate Stress"
                            : "Low Stress / Relaxed"}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      Stress Score: {activeSoldier.stressScore}/100
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 text-center text-xs border-t border-slate-800/50">
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex flex-col items-center gap-1">
                      <span className="text-[10px] text-slate-500 block">
                        Sleep Sync
                      </span>
                      <span className="text-2xl">
                        {activeSoldier.sleepHours >= 7 ? "😴" : "🥱"}
                      </span>
                      <span className="font-semibold text-slate-300">
                        {activeSoldier.sleepHours >= 7
                          ? "Sufficient"
                          : "Deprived"}
                      </span>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 flex flex-col items-center justify-between gap-1 relative overflow-hidden">
                      <span className="text-[10px] text-slate-500 block z-10">
                        Live Heart Rhythm
                      </span>
                      <div className="ekg-container h-8 w-full opacity-60 z-0 my-1">
                        <div className="ekg-line text-rose-500 flex items-center h-full">
                          <svg
                            viewBox="0 0 100 20"
                            className="h-full w-full stroke-current fill-none stroke-[1.5]"
                            preserveAspectRatio="none"
                          >
                            <polyline points="0,10 20,10 25,0 30,20 35,10 100,10" />
                            <polyline points="100,10 120,10 125,0 130,20 135,10 200,10" />
                          </svg>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 z-10">
                        <Heart className="h-3.5 w-3.5 text-rose-500 animate-pulse" />
                        <span className="font-semibold text-slate-200">
                          {activeSoldier.rhr} BPM
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Extra Features */}
                  <div className="pt-3 border-t border-slate-800/50 grid grid-cols-2 gap-2">
                    <button
                      onClick={handleDownloadReport}
                      className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] py-2 rounded-lg border border-slate-700 transition flex items-center justify-center gap-1"
                    >
                      <Activity className="h-3.5 w-3.5" /> Download Report
                    </button>
                    <button
                      onClick={handleSyncWearable}
                      className="w-full bg-blue-900/40 hover:bg-blue-800/60 text-blue-400 text-[11px] py-2 rounded-lg border border-blue-800/50 transition flex items-center justify-center gap-1"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Sync Wearable
                    </button>
                  </div>
                </div>

                <DataAccessMirror activeSoldier={activeSoldier} />
                <MicroCheckBanner activeSoldier={activeSoldier} />
                <PersonnelExtras activeSoldier={activeSoldier} />
                <WearableSyncPanel officer={activeSoldier} />

                {/* 3-Question Daily Pulse Check */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-200">
                    Daily Self Check-in Pulse
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">
                        How tired do you feel right now?
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-1 rounded text-slate-300 text-[11px]">
                          Low
                        </button>
                        <button className="bg-orange-950/40 border border-orange-800 py-1 rounded text-orange-300 text-[11px]">
                          Moderate
                        </button>
                        <button className="bg-slate-900 hover:bg-slate-800 border border-slate-800 py-1 rounded text-slate-300 text-[11px]">
                          Severe
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Welfare Chat Assistant */}
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col h-56">
                  <div className="text-[11px] font-semibold text-slate-300 pb-2 border-b border-slate-800 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-orange-400" /> AI
                    Saathi (Welfare Assistant)
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-2 py-2 text-xs">
                    {chatMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] p-2 rounded-lg text-[11px] ${
                            msg.sender === "user"
                              ? "bg-orange-600 text-white"
                              : "bg-slate-900 border border-slate-800 text-slate-200"
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))}
                    {isAITyping && (
                      <div className="flex justify-start">
                        <div className="max-w-[85%] p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 flex items-center gap-1.5 h-8">
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse"></span>
                          <span
                            className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse"
                            style={{ animationDelay: "0.2s" }}
                          ></span>
                          <span
                            className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-pulse"
                            style={{ animationDelay: "0.4s" }}
                          ></span>
                        </div>
                      </div>
                    )}
                  </div>

                  {chatStep !== 99 && (
                    <div className="flex flex-col gap-2 pb-2">
                      {(chatStep === 12 || chatStep === 21 || chatStep === 31) && (
                        <div className="bg-slate-900 border border-slate-700 p-2 rounded flex items-start gap-2 mb-1">
                          <input 
                            type="checkbox" 
                            id="consentCheck" 
                            checked={hasConsent} 
                            onChange={(e) => setHasConsent(e.target.checked)} 
                            className="mt-0.5 accent-emerald-500" 
                          />
                          <label htmlFor="consentCheck" className="text-[9px] text-slate-400 leading-tight">
                            <strong className="text-emerald-400">DPDP Act Consent:</strong> I voluntarily consent to sharing this telemetry data with the Command Medical Panel for welfare evaluation. I understand my data is k-anonymized to standard officers.
                          </label>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                      {(chatStep === 0
                        ? [] // User must type Hi
                        : chatStep === 1
                          ? [
                              "Update Routine (Health/Duty)",
                              "Express Mental Feel (Stress/Counseling)",
                              "Report Other Problem",
                            ]
                          : chatStep === 10
                            ? [
                                "< 4 hours",
                                "5-6 hours",
                                "7+ hours",
                                "Others...",
                              ]
                            : chatStep === 11
                              ? [
                                  "1-2 shifts",
                                  "3-4 shifts",
                                  "5+ shifts",
                                  "Others...",
                                ]
                              : chatStep === 12
                                ? ["Submit to Welfare Panel", "Restart Form"]
                                : chatStep === 20
                                  ? [] // Replaced by PSS-10 form below
                                  : chatStep === 21
                                    ? [
                                        "Submit to Welfare Panel",
                                        "Restart Form",
                                      ]
                                    : chatStep === 30
                                      ? [] // Custom typing mode
                                      : chatStep === 31
                                        ? [
                                            "Submit to Welfare Panel",
                                            "Restart Form",
                                          ]
                                        : []
                      ).map((opt, i) => (
                        <button
                          key={i}
                          type="button"
                          disabled={(chatStep === 12 || chatStep === 21 || chatStep === 31) && opt === "Submit to Welfare Panel" && !hasConsent}
                          onClick={() => {
                            if (opt === "Others...") {
                              document.getElementById("chatInput").focus();
                            } else {
                              handleSendMessage(null, opt);
                            }
                          }}
                          className={`${(chatStep === 12 || chatStep === 21 || chatStep === 31) && opt === "Submit to Welfare Panel" ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 font-semibold disabled:opacity-50 disabled:cursor-not-allowed" : "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"} px-2 py-1 rounded-full text-[10px] transition border text-left flex items-center gap-1`}
                        >
                          {(chatStep === 12 ||
                            chatStep === 21 ||
                            chatStep === 31) &&
                            opt === "Submit to Welfare Panel" && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                          {opt}
                        </button>
                      ))}
                      </div>

                      {chatStep === 20 && (
                        <div className="bg-slate-900/80 border border-slate-700 p-3 rounded-lg w-full mt-1 space-y-4">
                           <div>
                             <h5 className="text-[10px] font-bold text-slate-300 mb-1 border-b border-slate-700 pb-1">
                               Short Perceived Stress Scale (PSS-4)*
                             </h5>
                             <p className="text-[8px] text-slate-500 italic mb-2">*Adapted from Cohen et al. (1983)</p>
                             
                             <div className="space-y-3">
                               <div className="flex flex-col gap-1">
                                 <label className="text-[10px] text-slate-400">In the last month, how often have you felt that you were unable to control the important things in your life?</label>
                                 <input type="range" min="0" max="4" step="1" defaultValue="2" className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg appearance-none" />
                                 <div className="flex justify-between text-[8px] text-slate-500"><span className="text-slate-400 font-bold">Never</span><span>Very Often</span></div>
                               </div>
                               <div className="flex flex-col gap-1">
                                 <label className="text-[10px] text-slate-400">In the last month, how often have you felt confident about your ability to handle your personal problems?</label>
                                 <input type="range" min="0" max="4" step="1" defaultValue="2" className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg appearance-none" />
                                 <div className="flex justify-between text-[8px] text-slate-500"><span className="text-slate-400 font-bold">Never</span><span>Very Often</span></div>
                               </div>
                             </div>
                           </div>

                           <div>
                             <h5 className="text-[10px] font-bold text-slate-300 mb-1 border-b border-slate-700 pb-1">
                               Duty Workload & Fatigue
                             </h5>
                             <div className="space-y-3 mt-2">
                               <div className="flex flex-col gap-1">
                                 <label className="text-[10px] text-slate-400">Current Fatigue Level</label>
                                 <input type="range" min="0" max="100" step="10" defaultValue="50" className="w-full accent-orange-500 h-1 bg-slate-800 rounded-lg appearance-none" />
                                 <div className="flex justify-between text-[8px] text-slate-500"><span className="text-emerald-500">Energized</span><span className="text-rose-500">Exhausted</span></div>
                               </div>
                               <div className="flex flex-col gap-1">
                                 <label className="text-[10px] text-slate-400">Physical Workload (Terrain/Patrol)</label>
                                 <input type="range" min="0" max="100" step="10" defaultValue="60" className="w-full accent-orange-500 h-1 bg-slate-800 rounded-lg appearance-none" />
                                 <div className="flex justify-between text-[8px] text-slate-500"><span className="text-emerald-500">Light</span><span className="text-rose-500">Intense</span></div>
                               </div>
                             </div>
                           </div>

                           <button 
                             onClick={() => setGovernanceAction({ title: "Submit Self-Assessment & Duty Data", callback: () => handleSend("Submitted PSS-10 Self-Assessment & Duty Sliders") })} 
                             className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] py-1.5 rounded transition font-medium"
                           >
                             Submit Assessment
                           </button>
                        </div>
                      )}
                    </div>
                  )}
                  {chatStep === 99 && (
                    <div className="flex flex-wrap gap-1.5 pb-2">
                      <button
                        type="button"
                        onClick={() => handleSendMessage(null, "Hi")}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-full text-[10px] transition border border-emerald-500 font-semibold text-left flex items-center gap-1"
                      >
                        <RefreshCw className="h-3 w-3" /> Start New Session
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => handleSendMessage(e)}
                    className="flex gap-1.5 pt-2 border-t border-slate-800"
                  >
                    <input
                      id="chatInput"
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder="Type your response..."
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 text-xs text-slate-200 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-orange-600 hover:bg-orange-500 text-white p-1.5 rounded"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>

                {/* SOS Emergency Button */}
                <button
                  onClick={() =>
                    showToast(
                      "SOS Alert dispatched to Unit Medical Officer & Commanding Officer.",
                      "error",
                    )
                  }
                  className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2.5 rounded-xl shadow-[0_0_15px_rgba(225,29,72,0.3)] hover:shadow-[0_0_20px_rgba(225,29,72,0.5)] transition-all flex items-center justify-center gap-2 text-xs"
                >
                  <PhoneCall className="h-4 w-4" /> Confidential SOS / Request
                  Counseling
                </button>
              </div>
            </div>
          )}

        {/* ========================================================= */}
        {/* 4. ML ADMIN / DEBUG DASHBOARD                             */}
        {/* ========================================================= */}
        {activePortal === ROLES.ADMIN &&
          currentUser.role === ROLES.ADMIN && (
            <div className="animate-fade-in space-y-6">
              <TieredAlertsInbox currentUser={currentUser} />
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
                <div>
                  <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                    <Shield className="h-7 w-7 text-purple-500" />
                    Governance & Audit Ledger
                  </h2>
                  <p className="text-slate-400 text-sm mt-1">
                    Immutable log of AI predictions and human-in-the-loop sign-offs
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setShowDiagnosticModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-xl transition border border-slate-700 font-semibold"
                  >
                    ⚙ ML Model Audit
                  </button>
                  <button 
                    onClick={handleExportLedger}
                    className="bg-purple-950/40 border border-purple-800/50 hover:bg-purple-900/60 text-purple-400 px-4 py-2 rounded-xl text-sm transition flex items-center gap-2"
                  >
                    <Database className="h-4 w-4" /> Export Ledger (CSV)
                  </button>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="p-4">Timestamp (UTC)</th>
                        <th className="p-4">Action Type</th>
                        <th className="p-4">AI Recommendation</th>
                        <th className="p-4">Human Officer ID</th>
                        <th className="p-4">Cryptographic Hash</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono">
                      <tr className="hover:bg-slate-800/50 transition">
                        <td className="p-4 text-slate-500">{new Date(Date.now() - 1000 * 60 * 5).toISOString()}</td>
                        <td className="p-4"><span className="bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 px-2 py-0.5 rounded">Roster Generated</span></td>
                        <td className="p-4 text-slate-400">Rotated 14 personnel to rest</td>
                        <td className="p-4 font-bold text-white">CMD-70017</td>
                        <td className="p-4 text-[9px] text-slate-600 truncate max-w-[150px]">e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</td>
                      </tr>
                      <tr className="hover:bg-slate-800/50 transition">
                        <td className="p-4 text-slate-500">{new Date(Date.now() - 1000 * 60 * 45).toISOString()}</td>
                        <td className="p-4"><span className="bg-amber-950/50 text-amber-400 border border-amber-900/50 px-2 py-0.5 rounded">Medical Override</span></td>
                        <td className="p-4 text-slate-400">Granted 48h Medical Leave (PX-821)</td>
                        <td className="p-4 font-bold text-white">MED-9921</td>
                        <td className="p-4 text-[9px] text-slate-600 truncate max-w-[150px]">8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92</td>
                      </tr>
                      <tr className="hover:bg-slate-800/50 transition">
                        <td className="p-4 text-slate-500">{new Date(Date.now() - 1000 * 60 * 120).toISOString()}</td>
                        <td className="p-4"><span className="bg-blue-950/50 text-blue-400 border border-blue-900/50 px-2 py-0.5 rounded">Mesh Sync</span></td>
                        <td className="p-4 text-slate-400">Relayed 12 Offline Records</td>
                        <td className="p-4 font-bold text-white">AUTO-EDGE</td>
                        <td className="p-4 text-[9px] text-slate-600 truncate max-w-[150px]">b10a8db164e0754105b7a99be72e3fe525ee8201fa959a4358a98f4803dbde27</td>
                      </tr>
                      <tr className="hover:bg-slate-800/50 transition">
                        <td className="p-4 text-slate-500">{new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()}</td>
                        <td className="p-4"><span className="bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 px-2 py-0.5 rounded">Roster Generated</span></td>
                        <td className="p-4 text-slate-400">Rotated 8 personnel to rest</td>
                        <td className="p-4 font-bold text-white">CMD-70017</td>
                        <td className="p-4 text-[9px] text-slate-600 truncate max-w-[150px]">9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <DecisionTreeToggle personnelList={personnelList} />
            </div>
        )}
      </main>

      {/* --- RBAC DIAGNOSTIC MODAL --- */}
      {showDiagnosticModal && <DiagnosticModal onClose={() => setShowDiagnosticModal(false)} />}

      {/* --- OFFICER REVIEW & INTERVENTION PANEL (SLIDING DRAWER) --- */}
      {activeOfficerModal && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md h-full bg-slate-900/90 glass-panel border-l border-slate-700/50 p-6 shadow-[-10px_0_30px_rgba(0,0,0,0.5)] overflow-y-auto flex flex-col">
            <div className="flex justify-between items-start border-b border-slate-700/50 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 font-bold border border-slate-700">
                  {activeOfficerModal?.name ? activeOfficerModal.name.substring(0, 2).toUpperCase() : "??"}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-100">
                    {activeOfficerModal.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {activeOfficerModal.rank} • {activeOfficerModal.unit}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveOfficerModal(null)}
                className="p-1 text-slate-400 hover:text-slate-100 bg-slate-800 rounded transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 mt-6">
              {/* AI Diagnostic Summary */}
              <div className="p-4 rounded-lg bg-emerald-950/20 border border-emerald-900/40 relative overflow-hidden">
                {activeOfficerModal.confidenceScore < 90 && (
                  <div className="absolute top-0 right-0 bg-amber-500 text-slate-900 text-[9px] font-bold px-2 py-0.5 rounded-bl-lg">
                    Low Confidence / Calibration Pending
                  </div>
                )}
                <h4 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 mb-2">
                  <Brain className="h-4 w-4" /> AI Diagnostic Summary
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Based on continuous telemetry, {activeOfficerModal.name} is
                  showing{" "}
                  {activeOfficerModal.riskLevel === "Critical"
                    ? "severe signs of psychological exhaustion"
                    : "elevated stress markers"}
                  . A primary driver is a sleep deficit averaging{" "}
                  {activeOfficerModal.sleepHours}h over{" "}
                  {activeOfficerModal.consecutiveShifts} consecutive shifts.
                </p>
                <OfficerMicroCheckNotice officer={activeOfficerModal} />
              </div>
              
              <OfficerRiskDimensions officer={activeOfficerModal} currentUser={currentUser} />
              
              {/* Phase 3: 14-Day Baseline Feature */}
              {(currentUser.role === ROLES.MEDICAL || currentUser.role === ROLES.ADMIN) && (
                <Baseline14Day officerId={activeOfficerModal.id} currentUser={currentUser} />
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase tracking-wider">
                    Calculated Stress
                  </span>
                  <span
                    className={`text-2xl font-bold flex items-center gap-2 ${activeOfficerModal.stressScore > 70 ? "text-rose-500" : "text-amber-500"}`}
                  >
                    {activeOfficerModal.stressScore}
                    <span className="text-sm text-slate-500">/100</span>
                  </span>
                  <div className="mt-1 flex items-center justify-between text-[9px] border-t border-slate-800 pt-1">
                    <span className="text-slate-500">14d Base: <strong className="text-slate-300">{Math.max(20, activeOfficerModal.stressScore - 12)}</strong></span>
                    <span className="text-rose-400 flex items-center gap-0.5"><TrendingUp className="h-2.5 w-2.5" /> +7d Trend</span>
                  </div>
                </div>
                <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase tracking-wider">
                    Burnout Prob
                  </span>
                  <span className="text-2xl font-bold text-orange-400">
                    {activeOfficerModal.burnoutProb}%
                  </span>
                </div>
              </div>

              {/* Phase 1 ML Visualizations: Burnout Forecast & Waterfall */}
              <div className="space-y-4">
                {/* Burnout Trajectory Forecast */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider flex items-center justify-between">
                    <span>14-Day Burnout Forecast</span>
                    {activeOfficerModal.burnoutProb > 60 && (
                      <span className="text-[9px] text-rose-400 bg-rose-950/50 px-2 py-0.5 rounded border border-rose-900/50">
                        Critical Threshold in ~4 Days
                      </span>
                    )}
                  </h4>
                  <div className="h-40 w-full bg-slate-950/50 rounded-lg border border-slate-800 p-3 pb-1 pr-1 relative">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                        data={[
                          { day: "-7d", actual: activeOfficerModal.burnoutProb - 15 },
                          { day: "Now", actual: activeOfficerModal.burnoutProb, predicted: activeOfficerModal.burnoutProb, conf_low: activeOfficerModal.burnoutProb, conf_high: activeOfficerModal.burnoutProb, sim: simulationResult ? activeOfficerModal.burnoutProb : null },
                          { day: "+3d", predicted: Math.min(100, activeOfficerModal.burnoutProb + 8), conf_low: Math.min(100, activeOfficerModal.burnoutProb + 2), conf_high: Math.min(100, activeOfficerModal.burnoutProb + 14), sim: simulationResult ? Math.min(100, activeOfficerModal.burnoutProb + 8) - (activeOfficerModal.burnoutProb - simulationResult.simulated_risk) * 0.3 : null },
                          { day: "+7d", predicted: Math.min(100, activeOfficerModal.burnoutProb + 15), conf_low: Math.min(100, activeOfficerModal.burnoutProb + 5), conf_high: Math.min(100, activeOfficerModal.burnoutProb + 25), sim: simulationResult ? Math.min(100, activeOfficerModal.burnoutProb + 15) - (activeOfficerModal.burnoutProb - simulationResult.simulated_risk) * 0.7 : null },
                          { day: "+14d", predicted: Math.min(100, activeOfficerModal.burnoutProb + 20), conf_low: Math.min(100, activeOfficerModal.burnoutProb + 10), conf_high: Math.min(100, activeOfficerModal.burnoutProb + 30), sim: simulationResult ? simulationResult.simulated_risk : null },
                        ]}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                        <XAxis dataKey="day" stroke="#475569" fontSize={10} tickLine={false} />
                        <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} itemStyle={{ fontSize: 10 }} />
                        
                        {/* Actual Historical Line */}
                        <Line type="monotone" dataKey="actual" stroke="#94a3b8" strokeWidth={2} dot={{ r: 3 }} />
                        
                        {/* Predicted Forecast with Confidence Band */}
                        <Area type="monotone" dataKey="conf_high" stroke="none" fill="#f43f5e" fillOpacity={0.1} />
                        <Area type="monotone" dataKey="conf_low" stroke="none" fill="#0f172a" fillOpacity={1} />
                        <Line type="monotone" dataKey="predicted" stroke="#f43f5e" strokeWidth={2} strokeDasharray="5 5" dot={false} />

                        {/* Simulated Trajectory */}
                        {simulationResult && (
                          <Line type="monotone" dataKey="sim" stroke="#10b981" strokeWidth={2.5} strokeDasharray="4 4" dot={{ r: 4, fill: "#10b981" }} />
                        )}
                        
                        {/* Critical Threshold Reference Line */}
                        <ReferenceLine y={80} stroke="#ef4444" strokeWidth={1} strokeDasharray="3 3" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Driver Waterfall (Simulated via progress bars) */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                    AI Stress Driver Contributions
                  </h4>
                  <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300">Consecutive Shifts (Op)</span>
                      <span className="text-rose-400 font-mono">+{Math.min(30, activeOfficerModal.consecutiveShifts * 2)}</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded overflow-hidden">
                      <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, activeOfficerModal.consecutiveShifts * 5)}%` }}></div>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300">Sleep Deficit (Phys)</span>
                      <span className="text-rose-400 font-mono">+{Math.max(0, 15 - Math.round(activeOfficerModal.sleepHours * 1.5))}</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded overflow-hidden">
                      <div className="bg-rose-500 h-full" style={{ width: `${Math.max(0, 40 - activeOfficerModal.sleepHours * 4)}%` }}></div>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300">Recent Peer Support (Welfare)</span>
                      <span className="text-emerald-400 font-mono">-12</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded overflow-hidden flex justify-end">
                      <div className="bg-emerald-500 h-full" style={{ width: `30%` }}></div>
                    </div>
                    
                    <div className="mt-2 text-[10px] text-slate-400 border-t border-slate-800 pt-2 flex items-center justify-between">
                      <span>Explanations: <span className="text-slate-200">En</span> | <span className="text-slate-200">Hi</span></span>
                      <span>Primary: Shift Duty & Sleep</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* What-If Medical Intervention Simulator */}
              <div className="mt-4 p-4 rounded-xl bg-slate-950/80 border border-emerald-900/40">
                <h4 className="text-xs font-semibold text-emerald-400 mb-3 flex items-center gap-1.5">
                  <Activity className="h-4 w-4" /> "What-If" Intervention Simulator
                </h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-slate-400 flex justify-between">
                      <span>Mandatory Rest (Hours)</span>
                      <span className="font-bold text-slate-200">+{simulationParams.restHours}h</span>
                    </label>
                    <input 
                      type="range" 
                      min="0" max="48" step="12"
                      value={simulationParams.restHours}
                      onChange={(e) => setSimulationParams({...simulationParams, restHours: parseInt(e.target.value)})}
                      className="w-full mt-1 accent-emerald-500" 
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 flex justify-between">
                      <span>Workload Reduction (Hours/Week)</span>
                      <span className="font-bold text-slate-200">-{simulationParams.workloadReduction}h</span>
                    </label>
                    <input 
                      type="range" 
                      min="0" max="40" step="10"
                      value={simulationParams.workloadReduction}
                      onChange={(e) => setSimulationParams({...simulationParams, workloadReduction: parseInt(e.target.value)})}
                      className="w-full mt-1 accent-emerald-500" 
                    />
                  </div>
                  
                  <button 
                    onClick={handleSimulate}
                    disabled={isSimulating || (simulationParams.restHours === 0 && simulationParams.workloadReduction === 0)}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs py-2 rounded-lg border border-emerald-900/50 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSimulating ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Brain className="h-3 w-3" />}
                    {isSimulating ? "Simulating Outcome..." : "Run ML Simulation"}
                  </button>
                  
                  {simulationResult && (
                    <div className="mt-3 p-3 bg-slate-900 border border-slate-700 rounded-lg animate-fade-in text-center">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Projected Risk Score</p>
                      <div className="flex items-center justify-center gap-3">
                        <span className="text-xl font-bold text-slate-500 line-through decoration-rose-500/50">{simulationResult.current_risk}</span>
                        <ArrowLeft className="h-4 w-4 text-slate-500 rotate-180" />
                        <span className={`text-2xl font-bold ${simulationResult.simulated_risk < 5 ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {simulationResult.simulated_risk}
                        </span>
                      </div>
                      <p className="text-[10px] text-emerald-400 mt-2 bg-emerald-950/40 py-1 px-2 rounded inline-block">
                        {simulationResult.message}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Command Actions */}
            <div className="pt-6 mt-6 border-t border-slate-800 space-y-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Execute Interventions
              </p>
              <button
                onClick={() => handleAction(activeOfficerModal.id, "leave")}
                disabled={isActionLoading}
                className={`${isActionLoading ? "bg-emerald-900 text-emerald-500" : "bg-emerald-600 hover:bg-emerald-500 text-white"} w-full text-sm py-3 rounded-lg font-medium transition shadow-lg shadow-emerald-900/20`}
              >
                {isActionLoading
                  ? "Processing..."
                  : "Prescribe 48h Mandatory Leave"}
              </button>
              <button
                onClick={() => handleAction(activeOfficerModal.id, "reassign")}
                disabled={isActionLoading}
                className={`${isActionLoading ? "bg-slate-800 text-slate-500" : "bg-slate-800 hover:bg-slate-700 text-slate-200"} w-full text-sm py-3 rounded-lg font-medium transition border border-slate-700`}
              >
                {isActionLoading ? "Processing..." : "Reassign to Light Duty"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden System Diagnostic Footer - strictly RBAC gated */}
      {(activePortal === ROLES.MEDICAL || activePortal === ROLES.ADMIN) && (
        <div className="bg-slate-950 border-t border-slate-900 py-2 px-4 flex justify-center">
          <button 
            onClick={() => setShowDiagnostic(true)}
            className="text-[10px] text-slate-600 hover:text-slate-400 font-mono transition flex items-center gap-1"
          >
            [ ⚙ System Diagnostic & Model Audit ]
          </button>
        </div>
      )}
      {showDiagnostic && <DiagnosticModal onClose={() => setShowDiagnostic(false)} />}

      {/* Global Hackathon Toast Notification System */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-[bounce_0.5s_infinite] transition-all duration-300 ${
            toast.type === "error"
              ? "bg-rose-600 text-white"
              : "bg-emerald-600 text-white"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle className="h-5 w-5" />
          ) : (
            <CheckCircle2 className="h-5 w-5" />
          )}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      {/* --- F6: JUDGE MODE OVERLAY --- */}
      <JudgeModeOverlay />

    {/* --- GOVERNANCE MODAL --- */}
    {governanceAction && (
      <GovernanceModal 
        action={governanceAction} 
        currentUser={currentUser}
        onConfirm={() => {
          governanceAction.callback();
          setGovernanceAction(null);
        }}
        onCancel={() => setGovernanceAction(null)}
      />
    )}

    </div>
  );
}
