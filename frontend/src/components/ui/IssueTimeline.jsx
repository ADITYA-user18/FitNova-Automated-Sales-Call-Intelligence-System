import { AlertTriangle, AlertCircle, Info, Clock, Quote } from 'lucide-react';

const severityConfig = {
  high: { color: 'var(--accent-red)', bg: 'rgba(239,68,68,0.08)', Icon: AlertTriangle, badge: 'badge-high' },
  medium: { color: 'var(--accent-amber)', bg: 'rgba(245,158,11,0.08)', Icon: AlertCircle, badge: 'badge-medium' },
  low: { color: 'var(--accent-green)', bg: 'rgba(16,185,129,0.08)', Icon: Info, badge: 'badge-low' },
};

function formatMs(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function IssueCard({ issue, onContest }) {
  const cfg = severityConfig[issue.severity] || severityConfig.medium;
  const { Icon } = cfg;

  return (
    <div className="card animate-fade-in" style={{ borderLeft: `3px solid ${cfg.color}`, background: cfg.bg, padding: '16px' }}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Icon size={18} style={{ color: cfg.color, marginTop: 2, flexShrink: 0 }} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className={`badge ${cfg.badge}`}>{issue.severity.toUpperCase()}</span>
              <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                {formatIssueType(issue.type)}
              </span>
              {issue.timestampMs > 0 && (
                <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <Clock size={12} /> {formatMs(issue.timestampMs)}
                </span>
              )}
            </div>
            <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>{issue.reason}</p>
            {issue.quotedText && (
              <blockquote className="flex items-start gap-2 p-2 rounded-lg" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <Quote size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
                <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>"{issue.quotedText}"</p>
              </blockquote>
            )}
            {issue.disputeStatus && issue.disputeStatus !== 'none' && (
              <span className={`badge mt-2 ${issue.disputeStatus === 'approved' ? 'badge-low' : issue.disputeStatus === 'rejected' ? 'badge-high' : 'badge-blue'}`}>
                Dispute: {issue.disputeStatus}
              </span>
            )}
          </div>
        </div>
        {onContest && issue.disputeStatus === 'none' && (
          <button className="btn btn-secondary text-xs" style={{ whiteSpace: 'nowrap' }} onClick={() => onContest(issue)}>
            Contest
          </button>
        )}
      </div>
    </div>
  );
}

export function IssueTimeline({ issues, onContest }) {
  if (!issues || issues.length === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-2xl mb-2">✅</p>
        <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>No issues flagged</p>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>This call met all quality standards</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {[...issues].sort((a, b) => a.timestampMs - b.timestampMs).map((issue, i) => (
        <IssueCard key={issue._id || i} issue={issue} onContest={onContest} />
      ))}
    </div>
  );
}

function formatIssueType(type) {
  return type?.replace(/([A-Z])/g, ' $1').trim() || type;
}
