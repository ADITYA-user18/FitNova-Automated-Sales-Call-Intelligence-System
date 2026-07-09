import { Sun, Moon, Bell } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export default function Topbar({ title }) {
  const { isDark, toggle } = useTheme();
  const { user } = useAuth();

  return (
    <header className="fixed top-0 left-64 right-0 h-16 flex items-center justify-between px-8 z-30 border-b"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
      <div>
        <h1 className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={toggle} className="btn btn-ghost p-2 rounded-xl">
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: 'var(--gradient-primary)', color: 'white' }}>
            {user?.name?.charAt(0)}
          </div>
          <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{user?.name}</span>
        </div>
      </div>
    </header>
  );
}
