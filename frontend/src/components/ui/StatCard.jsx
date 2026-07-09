export default function StatCard({ label, value, sub, icon: Icon, color = 'var(--accent-blue)', trend }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
          <p className="text-3xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{value ?? '—'}</p>
          {sub && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
          {trend !== undefined && (
            <p className="text-xs mt-1 font-semibold" style={{ color: trend >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last week
            </p>
          )}
        </div>
        {Icon && (
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: `${color}20` }}>
            <Icon size={22} style={{ color }} />
          </div>
        )}
      </div>
    </div>
  );
}
