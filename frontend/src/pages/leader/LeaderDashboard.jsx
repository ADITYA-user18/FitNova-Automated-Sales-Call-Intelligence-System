import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import StatCard from '../../components/ui/StatCard';
import api from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, Shield, TrendingUp, Clock } from 'lucide-react';

function scoreColor(s) {
  if (s >= 8) return 'var(--accent-green)';
  if (s >= 6) return 'var(--accent-blue)';
  if (s >= 4) return 'var(--accent-amber)';
  return 'var(--accent-red)';
}

export default function LeaderDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/leader').then(({ data: res }) => { setData(res.data); setLoading(false); });
  }, []);

  if (loading) return <Layout title="Team Leader Dashboard"><div className="skeleton h-64 rounded-2xl" /></Layout>;

  const { advisors, recentCalls, issueTrend, pendingContests } = data || {};

  return (
    <Layout title="Team Leader Dashboard">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Team Advisors" value={advisors?.length} icon={Users} color="var(--accent-blue)" />
        <StatCard label="Recent Calls" value={recentCalls?.length} icon={Clock} color="var(--accent-purple)" />
        <StatCard label="Pending Disputes" value={pendingContests?.length} icon={Shield} color="var(--accent-amber)" />
        <StatCard label="Top Score" value={advisors?.[0]?.stats?.avgScore?.toFixed(1) || '—'} icon={TrendingUp} color="var(--accent-green)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Advisor Rankings */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Advisor Rankings</h3>
          <div className="space-y-3">
            {(advisors || []).map((adv, i) => (
              <div key={adv._id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <span className="font-bold text-sm w-6 text-center" style={{ color: 'var(--text-muted)' }}>#{i + 1}</span>
                <div className="flex-1">
                  <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{adv.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="progress-bar flex-1">
                      <div className="progress-fill" style={{ width: `${(adv.stats?.avgScore / 10) * 100}%`, background: scoreColor(adv.stats?.avgScore) }} />
                    </div>
                    <span className="text-xs font-bold" style={{ color: scoreColor(adv.stats?.avgScore), width: 32 }}>
                      {adv.stats?.avgScore?.toFixed(1)}
                    </span>
                  </div>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{adv.stats?.totalCalls} calls</span>
              </div>
            ))}
          </div>
        </div>

        {/* Issue Trends */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Common Issues</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={(issueTrend || []).map(i => ({ ...i, label: i._id?.replace(/([A-Z])/g, ' $1').trim() }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Bar dataKey="count" fill="var(--accent-amber)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pending Disputes */}
      {pendingContests?.length > 0 && (
        <div className="card mb-6">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Pending Disputes ({pendingContests.length})</h3>
          <div className="space-y-2">
            {pendingContests.map((c) => (
              <div key={c._id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{c.advisorId?.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{c.callId?.originalFileName}</p>
                </div>
                <Link to={`/contests`} className="btn btn-secondary text-xs" style={{ padding: '6px 12px' }}>Review</Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Calls */}
      <div className="card">
        <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Recent Calls</h3>
        <div className="table-wrapper">
          <table>
            <thead><tr>
              <th>Advisor</th><th>File</th><th>Score</th><th>Issues</th><th>Date</th><th></th>
            </tr></thead>
            <tbody>
              {(recentCalls || []).map((call) => (
                <tr key={call._id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{call.advisorId?.name}</td>
                  <td>{call.originalFileName || '—'}</td>
                  <td><span className="font-bold" style={{ color: scoreColor(call.scores?.overall) }}>{call.scores?.overall?.toFixed(1)}</span></td>
                  <td><span className={`badge ${call.issues?.some(i => i.severity === 'high') ? 'badge-high' : call.issues?.length > 0 ? 'badge-medium' : 'badge-low'}`}>{call.issues?.length || 0}</span></td>
                  <td>{new Date(call.createdAt).toLocaleDateString()}</td>
                  <td><Link to={`/calls/${call._id}`} className="btn btn-ghost text-xs" style={{ padding: '4px 10px' }}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
