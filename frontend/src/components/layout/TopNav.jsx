import { Bell, UserCircle, Settings } from 'lucide-react';
import './TopNav.css';

export default function TopNav() {
  return (
    <header className="topnav glass-panel">
      <div className="topnav-left">
        <h1 className="page-title">Command Center</h1>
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
