import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Loader } from 'lucide-react';

export default function ContestList() {
  const { user } = useAuth();
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(null);
  const [reviewNote, setReviewNote] = useState('');

  const fetchContests = () => {
    api.get('/contest?status=pending').then(({ data }) => { setContests(data.data); setLoading(false); });
  };

  useEffect(() => { fetchContests(); }, []);

  const handleReview = async (id, action) => {
    setReviewing(id);
    try {
      await api.patch(`/contest/${id}`, { action, note: reviewNote });
      fetchContests();
      setReviewNote('');
    } catch (err) {
      alert(err.response?.data?.message || 'Review failed');
    } finally {
      setReviewing(null);
    }
  };

  return (
    <Layout title="Flag Disputes">
      {loading ? (
        <div className="skeleton h-48 rounded-2xl" />
      ) : contests.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-4xl mb-4">✅</p>
          <h3 className="font-bold text-xl" style={{ color: 'var(--text-primary)' }}>No pending disputes</h3>
          <p className="mt-2" style={{ color: 'var(--text-muted)' }}>All flags have been reviewed</p>
        </div>
      ) : (
        <div className="space-y-4">
          {contests.map((c) => (
            <div key={c._id} className="card animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="badge badge-medium">Pending</span>
                    <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{c.advisorId?.name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>·</span>
                    <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{c.callId?.originalFileName}</span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    <strong>Advisor's explanation:</strong> {c.advisorExplanation}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Submitted {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {(user?.role === 'leader' || user?.role === 'director') && (
                  <div className="flex flex-col gap-2 min-w-52">
                    <input
                      className="input text-sm"
                      placeholder="Review note (optional)"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        className="btn btn-success flex-1 justify-center text-sm"
                        disabled={reviewing === c._id}
                        onClick={() => handleReview(c._id, 'approve')}>
                        {reviewing === c._id ? <Loader size={14} className="animate-spin" /> : '✓'} Approve
                      </button>
                      <button
                        className="btn btn-danger flex-1 justify-center text-sm"
                        disabled={reviewing === c._id}
                        onClick={() => handleReview(c._id, 'reject')}>
                        ✗ Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
