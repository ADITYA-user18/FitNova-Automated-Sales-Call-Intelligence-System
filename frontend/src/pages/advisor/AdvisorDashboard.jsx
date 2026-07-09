import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import StatCard from '../../components/ui/StatCard';
import api from '../../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Phone, TrendingUp, Shield, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function scoreColor(s) {
  if (s >= 8) return 'var(--accent-green)';
  if (s >= 6) return 'var(--accent-blue)';
  if (s >= 4) return 'var(--accent-amber)';
  return 'var(--accent-red)';
}

function statusBadge(status) {
  const map = {
    completed: 'badge-low',
    processing: 'badge-blue',
    pending: 'badge-gray',
    failed: 'badge-high',
    ignored: 'badge-gray',
  };
  return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
}

export default function AdvisorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/advisor').then(({ data: res }) => { setData(res.data); setLoading(false); });
  }, []);

  if (loading) return <Layout title="My Dashboard"><div className="skeleton h-64 rounded-2xl" /></Layout>;

  const { stats, recentCalls, scoreTrend } = data || {};

  return (
    <Layout title="My Dashboard">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Calls" value={stats?.totalCalls} icon={Phone} color="var(--accent-blue)" />
        <StatCard label="Avg Score" value={stats?.avgScore?.toFixed(1)} icon={TrendingUp} color="var(--accent-purple)" />
        <StatCard label="Compliance" value={`${stats?.compliancePct?.toFixed(0)}%`} icon={Shield} color="var(--accent-green)" />
        <StatCard label="Best Score" value={recentCalls?.reduce((m, c) => Math.max(m, c.scores?.overall || 0), 0).toFixed(1)} icon={Star} color="var(--accent-amber)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Score Trend */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>My Score Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={scoreTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Line type="monotone" dataKey="score" stroke="var(--accent-purple)" strokeWidth={2} dot={{ r: 4 }} name="Score" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Quick Tips */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Quick Tips</h3>
          <div className="space-y-3">
            {[
              { tip: 'Always start with needs discovery before pitching', icon: '🎯' },
              { tip: 'Book a free trial session on every call', icon: '📅' },
              { tip: 'Never use urgency or pressure tactics', icon: '🚫' },
              { tip: 'Confirm next steps clearly before ending the call', icon: '✅' },
            ].map((t, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <span className="text-lg">{t.icon}</span>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{t.tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Calls */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>My Recent Calls</h3>
          <Link to="/upload" className="btn btn-primary text-sm" style={{ padding: '8px 16px' }}>+ Upload Call</Link>
        </div>
        <div className="table-wrapper">
          <table>
            <thead><tr>
              <th>File</th><th>Status</th><th>Type</th><th>Score</th><th>Issues</th><th>Date</th><th></th>
            </tr></thead>
            <tbody>
              {(recentCalls || []).map((call) => (
                <tr key={call._id}>
                  <td style={{ color: 'var(--text-primary)' }}>{call.originalFileName || 'Unknown'}</td>
                  <td>{statusBadge(call.status)}</td>
                  <td><span className="badge badge-blue">{call.callType}</span></td>
                  <td>
                    {call.scores?.overall
                      ? <span className="font-bold" style={{ color: scoreColor(call.scores.overall) }}>{call.scores.overall.toFixed(1)}</span>
                      : <span style={{ color: 'var(--text-muted)' }}>—</span>
                    }
                  </td>
                  <td>
                    {call.issues?.length > 0
                      ? <span className={`badge ${call.issues.some(i => i.severity === 'high') ? 'badge-high' : 'badge-medium'}`}>{call.issues.length}</span>
                      : <span className="badge badge-low">0</span>
                    }
                  </td>
                  <td>{new Date(call.createdAt).toLocaleDateString()}</td>
                  <td>
                    {call.status === 'completed'
                      ? <Link to={`/calls/${call._id}`} className="btn btn-secondary text-xs" style={{ padding: '4px 10px' }}>View</Link>
                      : <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{call.status}</span>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
