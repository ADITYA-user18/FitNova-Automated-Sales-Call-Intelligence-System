import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import api from '../services/api';
import { Search, Filter } from 'lucide-react';

function scoreColor(s) {
  if (!s) return 'var(--text-muted)';
  if (s >= 8) return 'var(--accent-green)';
  if (s >= 6) return 'var(--accent-blue)';
  if (s >= 4) return 'var(--accent-amber)';
  return 'var(--accent-red)';
}

export default function CallsList() {
  const [calls, setCalls] = useState([]);
  const [meta, setMeta] = useState({});
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCalls = () => {
    setLoading(true);
    api.get(`/calls?page=${page}&limit=15${status ? `&status=${status}` : ''}`)
      .then(({ data }) => { setCalls(data.data); setMeta(data.meta); setLoading(false); });
  };

  useEffect(() => { fetchCalls(); }, [page, status]);

  return (
    <Layout title="Calls">
      {/* Filters */}
      <div className="flex gap-3 mb-6">
        {['', 'completed', 'processing', 'pending', 'failed', 'ignored'].map((s) => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`btn text-sm ${status === s ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '7px 16px' }}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-12 rounded-xl" />)}
          </div>
        ) : calls.length === 0 ? (
          <p className="text-center py-12" style={{ color: 'var(--text-muted)' }}>No calls found</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead><tr>
                <th>File</th><th>Advisor</th><th>Team</th><th>Type</th><th>Status</th><th>Score</th><th>Issues</th><th>Date</th><th></th>
              </tr></thead>
              <tbody>
                {calls.map((call) => (
                  <tr key={call._id}>
                    <td style={{ color: 'var(--text-primary)', maxWidth: 200 }}>{call.originalFileName || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{call.advisorId?.name || '—'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{call.teamId?.name || '—'}</td>
                    <td><span className="badge badge-blue">{call.callType}</span></td>
                    <td><span className={`badge ${call.status === 'completed' ? 'badge-low' : call.status === 'processing' ? 'badge-blue' : call.status === 'failed' ? 'badge-high' : 'badge-gray'}`}>{call.status}</span></td>
                    <td>
                      {call.scores?.overall
                        ? <span className="font-bold" style={{ color: scoreColor(call.scores.overall) }}>{call.scores.overall.toFixed(1)}</span>
                        : <span style={{ color: 'var(--text-muted)' }}>—</span>
                      }
                    </td>
                    <td>
                      {call.status === 'completed'
                        ? <span className={`badge ${call.issues?.some(i => i.severity === 'high') ? 'badge-high' : call.issues?.length > 0 ? 'badge-medium' : 'badge-low'}`}>{call.issues?.length || 0}</span>
                        : '—'
                      }
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>{new Date(call.createdAt).toLocaleDateString()}</td>
                    <td>
                      {call.status === 'completed'
                        ? <Link to={`/calls/${call._id}`} className="btn btn-secondary text-xs" style={{ padding: '4px 10px' }}>View</Link>
                        : null
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta.pages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Page {meta.page} of {meta.pages} · {meta.total} total
            </p>
            <div className="flex gap-2">
              <button className="btn btn-secondary text-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: '6px 14px' }}>← Prev</button>
              <button className="btn btn-secondary text-sm" disabled={page >= meta.pages} onClick={() => setPage(p => p + 1)} style={{ padding: '6px 14px' }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
