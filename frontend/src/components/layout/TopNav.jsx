import { useState, useEffect } from 'react';
import { Bell, UserCircle, Settings, Wifi, WifiOff } from 'lucide-react';
import './TopNav.css';

export default function TopNav() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [manualOverride, setManualOverride] = useState(null); // null, true, or false

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const effectiveOnline = manualOverride !== null ? manualOverride : isOnline;

  const toggleOverride = () => {
    if (manualOverride === null) {
      setManualOverride(!isOnline);
    } else {
      setManualOverride(!manualOverride);
    }
  };

  return (
    <header className="topnav glass-panel">
      <div className="topnav-left flex items-center gap-4">
        <h1 className="page-title">Command Center</h1>
        
        <button 
          onClick={toggleOverride}
          title="Toggle Network Status (Demo)"
          className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
            effectiveOnline 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' 
              : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
          }`}
        >
          {effectiveOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{effectiveOnline ? 'System Online' : 'Edge Mode: Active'}</span>
        </button>
      </div>
      
      <div className="topnav-right">
        <button className="icon-btn">
          <Bell size={20} />
          <span className="badge">3</span>
        </button>
        <button className="icon-btn">
          <Settings size={20} />
        </button>
        
        <div className="user-profile">
          <UserCircle size={32} className="user-avatar" />
          <div className="user-info">
            <span className="user-name">Cmdr. Smith</span>
            <span className="user-role">Command Authority</span>
          </div>
        </div>
      </div>
    </header>
  );
}
