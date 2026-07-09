import { useState } from 'react';
import { MessageSquare, User } from 'lucide-react';

export function TranscriptViewer({ segments }) {
  const [filter, setFilter] = useState('all');

  const filtered = segments?.filter((s) => filter === 'all' || s.speaker === filter) || [];

  return (
    <div>
      {/* Filter buttons */}
      <div className="flex gap-2 mb-4">
        {['all', 'advisor', 'customer'].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`btn text-xs ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 14px' }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Segments */}
      <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
        {filtered.length === 0 && (
          <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>No transcript available</p>
        )}
        {filtered.map((seg, i) => (
          <div key={i} className={`flex gap-3 ${seg.speaker === 'advisor' ? '' : 'flex-row-reverse'}`}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: seg.speaker === 'advisor' ? 'rgba(59,130,246,0.2)' : 'rgba(16,185,129,0.2)' }}>
              {seg.speaker === 'advisor'
                ? <User size={14} style={{ color: 'var(--accent-blue)' }} />
                : <MessageSquare size={14} style={{ color: 'var(--accent-green)' }} />
              }
            </div>
            <div className="flex-1 max-w-xs">
              <div className="flex items-center gap-2 mb-1" style={{ justifyContent: seg.speaker !== 'advisor' ? 'flex-end' : 'flex-start' }}>
                <span className="text-xs font-semibold capitalize" style={{ color: seg.speaker === 'advisor' ? 'var(--accent-blue)' : 'var(--accent-green)' }}>
                  {seg.speaker}
                </span>
                {seg.startMs > 0 && (
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatMs(seg.startMs)}</span>
                )}
              </div>
              <div className="p-3 rounded-xl text-sm" style={{
                background: seg.speaker === 'advisor' ? 'rgba(59,130,246,0.1)' : 'var(--bg-card)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
              }}>
                {seg.text}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatMs(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
