import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { ScoreGrid } from '../../components/ui/ScoreCard';
import { IssueTimeline } from '../../components/ui/IssueTimeline';
import { TranscriptViewer } from '../../components/ui/TranscriptViewer';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Phone, Clock, Globe, FileText, AlertTriangle, X, Loader } from 'lucide-react';

export default function CallDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [call, setCall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [contestModal, setContestModal] = useState(null);
  const [contestText, setContestText] = useState('');
  const [contesting, setContesting] = useState(false);
  const [contestSuccess, setContestSuccess] = useState('');

  useEffect(() => {
    api.get(`/calls/${id}`).then(({ data }) => { setCall(data.data); setLoading(false); });
  }, [id]);

  const handleContest = async () => {
    if (contestText.length < 20) return;
    setContesting(true);
    try {
      await api.post('/contest', { callId: call._id, issueId: contestModal._id, explanation: contestText });
      setContestSuccess('Contest submitted successfully!');
      setContestModal(null);
      setContestText('');
      // Refresh call
      const { data } = await api.get(`/calls/${id}`);
      setCall(data.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit contest');
    } finally {
      setContesting(false);
    }
  };

  if (loading) return <Layout title="Call Detail"><div className="skeleton h-64 rounded-2xl" /></Layout>;
  if (!call) return <Layout title="Call Detail"><p style={{ color: 'var(--text-muted)' }}>Call not found</p></Layout>;

  const TABS = ['overview', 'scores', 'issues', 'transcript'];

  const getScoreColor = (s) => {
    if (s >= 8) return 'var(--accent-green)';
    if (s >= 6) return 'var(--accent-blue)';
    if (s >= 4) return 'var(--accent-amber)';
    return 'var(--accent-red)';
  };

  return (
    <Layout title="Call Detail">
      {/* Header */}
      <div className="card mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{call.originalFileName}</h2>
            <div className="flex flex-wrap gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
              <span className="flex items-center gap-1"><Phone size={14} /> {call.advisorId?.name}</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {Math.round(call.durationSeconds / 60)}m {call.durationSeconds % 60}s</span>
              <span className="flex items-center gap-1"><Globe size={14} /> {call.language}</span>
              <span className="flex items-center gap-1"><FileText size={14} /> {new Date(call.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-4xl font-black" style={{ color: getScoreColor(call.scores?.overall) }}>
                {call.scores?.overall?.toFixed(1) || '—'}
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Overall Score</p>
            </div>
          </div>
        </div>

        {/* Summary */}
        {call.analysis?.summary && (
          <p className="mt-4 text-sm p-3 rounded-xl" style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            {call.analysis.summary}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`btn text-sm ${activeTab === tab ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '8px 18px', textTransform: 'capitalize' }}>
            {tab}
          </button>
        ))}
      </div>

      {/* Contest success message */}
      {contestSuccess && (
        <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: 'var(--accent-green)' }}>
          {contestSuccess}
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="font-bold mb-3" style={{ color: 'var(--text-primary)' }}>✅ Strengths</h3>
            <ul className="space-y-2">
              {(call.analysis?.strengths || []).map((s, i) => (
                <li key={i} className="text-sm flex items-start gap-2" style={{ color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--accent-green)', marginTop: 2 }}>•</span> {s}
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 className="font-bold mb-3" style={{ color: 'var(--text-primary)' }}>⚠️ Weaknesses</h3>
            <ul className="space-y-2">
              {(call.analysis?.weaknesses || []).map((w, i) => (
                <li key={i} className="text-sm flex items-start gap-2" style={{ color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--accent-amber)', marginTop: 2 }}>•</span> {w}
                </li>
              ))}
            </ul>
          </div>
          <div className="card lg:col-span-2">
            <h3 className="font-bold mb-3" style={{ color: 'var(--text-primary)' }}>🎯 Coaching Suggestions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(call.analysis?.coachingSuggestions || []).map((s, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
                  <span className="font-bold" style={{ color: 'var(--accent-blue)' }}>{i + 1}</span>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{s}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'scores' && (
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Score Breakdown</h3>
          <ScoreGrid scores={call.scores} />
        </div>
      )}

      {activeTab === 'issues' && (
        <div>
          <IssueTimeline
            issues={call.issues}
            onContest={user?.role === 'advisor' && user._id === call.advisorId?._id?.toString()
              ? (issue) => setContestModal(issue)
              : null}
          />
        </div>
      )}

      {activeTab === 'transcript' && (
        <div className="card">
          <h3 className="font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Call Transcript</h3>
          <TranscriptViewer segments={call.transcript} />
        </div>
      )}

      {/* Contest Modal */}
      {contestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
          <div className="card w-full max-w-md animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold" style={{ color: 'var(--text-primary)' }}>Contest This Flag</h3>
              <button onClick={() => setContestModal(null)} className="btn btn-ghost p-1"><X size={18} /></button>
            </div>
            <div className="p-3 rounded-xl mb-4" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <p className="text-sm font-semibold" style={{ color: 'var(--accent-red)' }}>{contestModal.type}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{contestModal.reason}</p>
            </div>
            <textarea
              className="input mb-4"
              rows={4}
              placeholder="Explain why this flag is incorrect (min 20 characters)..."
              value={contestText}
              onChange={(e) => setContestText(e.target.value)}
              style={{ resize: 'vertical' }}
            />
            <div className="flex gap-2">
              <button onClick={() => setContestModal(null)} className="btn btn-secondary flex-1">Cancel</button>
              <button onClick={handleContest} className="btn btn-primary flex-1" disabled={contestText.length < 20 || contesting}>
                {contesting ? <Loader size={16} className="animate-spin" /> : null}
                Submit Contest
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
