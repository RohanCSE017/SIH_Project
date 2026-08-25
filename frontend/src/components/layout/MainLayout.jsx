import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import './MainLayout.css';

export default function MainLayout() {
  return (
    <div className="layout-container">
      <Sidebar />
      <div className="main-content">
        <TopNav />
        <main className="page-content animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
