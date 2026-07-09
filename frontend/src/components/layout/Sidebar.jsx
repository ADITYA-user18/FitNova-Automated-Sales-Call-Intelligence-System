import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Phone, Users, GitBranch,
  BarChart3, Upload, Settings, LogOut, Brain, Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navItems = {
  director: [
    { to: '/director', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/calls', icon: Phone, label: 'All Calls' },
  ],
  leader: [
    { to: '/leader', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/calls', icon: Phone, label: 'Calls' },
    { to: '/contests', icon: Shield, label: 'Disputes' },
  ],
  advisor: [
    { to: '/advisor', icon: LayoutDashboard, label: 'My Dashboard' },
    { to: '/calls', icon: Phone, label: 'My Calls' },
    { to: '/upload', icon: Upload, label: 'Upload Call' },
    { to: '/contests', icon: Shield, label: 'My Contests' },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = navItems[user?.role] || [];

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="sidebar fixed left-0 top-0 h-full w-64 flex flex-col z-40 animate-slide-in">
      {/* Logo */}
      <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
            <Brain size={20} color="white" />
          </div>
          <div>
            <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>FitNova AI</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Call Intelligence</p>
          </div>
        </div>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 p-3 rounded-12" style={{ background: 'var(--bg-card)' }}>
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background: 'var(--gradient-primary)', color: 'white' }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
            <p className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}>
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Upload shortcut for non-advisor */}
      {user?.role !== 'advisor' && (
        <div className="px-4 pb-2">
          <NavLink to="/upload" className="sidebar-item">
            <Upload size={18} />
            <span>Upload Call</span>
          </NavLink>
        </div>
      )}

      {/* Logout */}
      <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <button onClick={handleLogout} className="sidebar-item w-full text-left" style={{ color: 'var(--accent-red)' }}>
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
