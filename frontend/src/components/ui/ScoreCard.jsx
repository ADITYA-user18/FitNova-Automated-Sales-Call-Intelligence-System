export function ScoreCard({ label, score, explanation }) {
  const getClass = (s) => {
    if (s >= 8) return 'score-excellent';
    if (s >= 6) return 'score-good';
    if (s >= 4) return 'score-average';
    return 'score-poor';
  };

  const getColor = (s) => {
    if (s >= 8) return 'var(--accent-green)';
    if (s >= 6) return 'var(--accent-blue)';
    if (s >= 4) return 'var(--accent-amber)';
    return 'var(--accent-red)';
  };

  const pct = ((score || 0) / 10) * 100;

  return (
    <div className="card" style={{ padding: '16px' }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</p>
        <div className={`score-pill ${getClass(score)}`}>{score ?? '—'}</div>
      </div>
      <div className="progress-bar mb-2">
        <div className="progress-fill" style={{ width: `${pct}%`, background: getColor(score) }} />
      </div>
      {explanation && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{explanation}</p>
      )}
    </div>
  );
}

export function ScoreGrid({ scores }) {
  const items = [
    { key: 'needsDiscovery', label: 'Needs Discovery' },
    { key: 'rapport', label: 'Rapport' },
    { key: 'productKnowledge', label: 'Product Knowledge' },
    { key: 'objectionHandling', label: 'Objection Handling' },
    { key: 'compliance', label: 'Compliance' },
    { key: 'trialBooking', label: 'Trial Booking' },
    { key: 'closing', label: 'Closing' },
  ];

  if (!scores) return <p style={{ color: 'var(--text-muted)' }}>No scores available</p>;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
      {items.map(({ key, label }) => (
        <ScoreCard key={key} label={label} score={scores[key]?.score} explanation={scores[key]?.explanation} />
      ))}
    </div>
  );
}
