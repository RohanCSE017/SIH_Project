import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, ShieldAlert, Activity, FileText } from 'lucide-react';
import './Sidebar.css';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Personnel', path: '/personnel', icon: Users },
  { name: 'Welfare Cases', path: '/welfare', icon: Activity },
  { name: 'Mission Planning', path: '/missions', icon: ShieldAlert },
  { name: 'Audit Logs', path: '/audit', icon: FileText },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="sidebar glass-panel">
      <div className="sidebar-header">
        <ShieldAlert size={28} className="logo-icon" />
        <h2>Vanguard AI</h2>
      </div>
      
      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
      
      <div className="sidebar-footer text-muted">
        <small>System Status: Secure</small>
      </div>
    </aside>
  );
}
