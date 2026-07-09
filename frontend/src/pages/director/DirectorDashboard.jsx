import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import StatCard from '../../components/ui/StatCard';
import api from '../../services/api';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Phone, Shield, TrendingUp, Users, Award, AlertTriangle } from 'lucide-react';

const ISSUE_COLORS = ['#ef4444', '#f59e0b', '#8b5cf6', '#06b6d4', '#10b981'];

export default function DirectorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/director').then(({ data: res }) => { setData(res.data); setLoading(false); });
  }, []);

  if (loading) return (
    <Layout title="Director Dashboard">
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-32 rounded-2xl" />)}
      </div>
    </Layout>
  );

  const { totalCalls, weekCalls, avgScore, compliancePct, teams, topAdvisors, issueTrend, scoreTrend } = data || {};

  return (
    <Layout title="Director Dashboard">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Calls" value={totalCalls} sub={`${weekCalls} this week`} icon={Phone} color="var(--accent-blue)" />
        <StatCard label="Avg Score" value={`${avgScore}/10`} icon={TrendingUp} color="var(--accent-purple)" />
        <StatCard label="Compliance Rate" value={`${compliancePct}%`} icon={Shield} color="var(--accent-green)" />
        <StatCard label="Active Advisors" value={topAdvisors?.length || 0} icon={Users} color="var(--accent-teal)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Score Trend */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Score Trend (14 days)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={scoreTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="_id" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Line type="monotone" dataKey="avgScore" stroke="var(--accent-blue)" strokeWidth={2} dot={{ r: 4 }} name="Avg Score" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Issue Frequency */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Top Issues</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={(issueTrend || []).slice(0, 6)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis type="category" dataKey="_id" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} width={120}
                tickFormatter={(v) => v?.replace(/([A-Z])/g, ' $1').trim()} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }} />
              <Bar dataKey="count" fill="var(--accent-red)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Teams */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Team Rankings</h3>
          <div className="space-y-3">
            {[...(teams?.best || []), ...(teams?.worst || [])].map((team, i) => (
              <div key={team._id} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold" style={{ color: i < 3 ? 'var(--accent-green)' : 'var(--accent-red)' }}>#{i + 1}</span>
                  <div>
                    <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{team.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{team.stats?.totalCalls} calls</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold" style={{ color: team.stats?.avgScore >= 7 ? 'var(--accent-green)' : 'var(--accent-amber)' }}>
                    {team.stats?.avgScore?.toFixed(1) || '—'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>avg score</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Advisors */}
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Top Advisors</h3>
          <div className="space-y-3">
            {(topAdvisors || []).map((adv, i) => (
              <div key={adv._id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm" style={{ background: 'var(--gradient-primary)', color: 'white' }}>
                  {i + 1}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{adv.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{adv.stats?.totalCalls} calls · {adv.stats?.compliancePct}% compliant</p>
                </div>
                <div className="font-bold text-lg" style={{ color: 'var(--accent-green)' }}>{adv.stats?.avgScore?.toFixed(1)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
