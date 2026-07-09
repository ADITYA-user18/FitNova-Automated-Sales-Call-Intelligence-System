import { useState, useRef } from 'react';
import Layout from '../../components/layout/Layout';
import api from '../../services/api';
import { Upload, CheckCircle, XCircle, Loader, FileAudio, AlertTriangle } from 'lucide-react';

const STATUSES = {
  idle: null,
  uploading: 'Uploading file...',
  processing: 'AI analyzing call...',
  completed: 'Analysis complete!',
  error: 'Something went wrong',
};

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [pollCount, setPollCount] = useState(0);
  const inputRef = useRef();

  const handleFile = (f) => {
    const allowed = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg', 'audio/flac'];
    if (!allowed.includes(f.type) && !f.name.match(/\.(mp3|wav|m4a|ogg|flac)$/i)) {
      setError('Unsupported file type. Please upload mp3, wav, m4a, ogg, or flac.');
      return;
    }
    setFile(f);
    setError('');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    setError('');
    try {
      const form = new FormData();
      form.append('audio', file);
      const { data } = await api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const callId = data.data.callId;
      setStatus('processing');
      pollStatus(callId);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
      setStatus('error');
    }
  };

  const pollStatus = async (callId, count = 0) => {
    try {
      const { data } = await api.get(`/calls/${callId}/status`);
      setPollCount(count);
      if (['completed', 'failed', 'ignored'].includes(data.data.status)) {
        setStatus(data.data.status === 'completed' ? 'completed' : 'error');
        setResult(data.data);
      } else if (count < 60) {
        setTimeout(() => pollStatus(callId, count + 1), 5000);
      } else {
        setError('Processing is taking longer than expected. Check back later.');
        setStatus('error');
      }
    } catch {
      setError('Status check failed');
      setStatus('error');
    }
  };

  const reset = () => { setFile(null); setStatus('idle'); setResult(null); setError(''); setPollCount(0); };

  return (
    <Layout title="Upload Call Recording">
      <div className="max-w-2xl mx-auto">
        {status === 'idle' && (
          <div className="card card-glow animate-fade-in">
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Upload a Sales Call</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              Supported formats: MP3, WAV, M4A, OGG, FLAC · Max 100MB
            </p>

            {/* Drop zone */}
            <div
              onClick={() => inputRef.current.click()}
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              className="cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-all"
              style={{ borderColor: drag ? 'var(--accent-blue)' : 'var(--border)', background: drag ? 'rgba(59,130,246,0.05)' : 'transparent' }}>
              <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.ogg,.flac" className="hidden" onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])} />
              <Upload size={40} className="mx-auto mb-4" style={{ color: drag ? 'var(--accent-blue)' : 'var(--text-muted)' }} />
              <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                {drag ? 'Drop it here!' : 'Drag & drop or click to browse'}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Audio files only</p>
            </div>

            {/* Selected file */}
            {file && (
              <div className="mt-4 flex items-center gap-3 p-4 rounded-xl" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
                <FileAudio size={24} style={{ color: 'var(--accent-blue)', flexShrink: 0 }} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{file.name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button onClick={() => setFile(null)} className="btn btn-ghost p-1"><XCircle size={18} style={{ color: 'var(--text-muted)' }} /></button>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 rounded-xl flex items-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: 'var(--accent-red)' }}>
                <AlertTriangle size={16} /> {error}
              </div>
            )}

            <button className="btn btn-primary w-full justify-center mt-4" disabled={!file} onClick={handleUpload}>
              <Upload size={16} /> Start Analysis
            </button>
          </div>
        )}

        {(status === 'uploading' || status === 'processing') && (
          <div className="card card-glow text-center animate-fade-in">
            <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center animate-pulse-glow" style={{ background: 'rgba(59,130,246,0.15)' }}>
              <Loader size={36} className="animate-spin" style={{ color: 'var(--accent-blue)' }} />
            </div>
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>{STATUSES[status]}</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              {status === 'processing' ? `AI pipeline running... (check ${pollCount + 1})` : 'Uploading your recording...'}
            </p>
            {status === 'processing' && (
              <div className="space-y-3 text-left max-w-xs mx-auto">
                {['Transcribing audio', 'Identifying speakers', 'Cleaning & redacting PII', 'Running LLM analysis', 'Storing results'].map((step, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--accent-blue)', border: '1px solid rgba(59,130,246,0.3)' }}>
                      {i + 1}
                    </div>
                    <span style={{ color: 'var(--text-secondary)' }}>{step}</span>
                  </div>
                ))}
                <p className="text-xs mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
                  This takes 30–60 seconds depending on call length
                </p>
              </div>
            )}
          </div>
        )}

        {status === 'completed' && (
          <div className="card text-center animate-fade-in">
            <CheckCircle size={64} className="mx-auto mb-4" style={{ color: 'var(--accent-green)' }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Analysis Complete!</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>Your call has been transcribed, scored, and stored.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={reset} className="btn btn-secondary">Upload Another</button>
              {result && <a href={`/calls/${result._id}`} className="btn btn-primary">View Results</a>}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="card text-center animate-fade-in">
            <XCircle size={64} className="mx-auto mb-4" style={{ color: 'var(--accent-red)' }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Processing Failed</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>{error}</p>
            <button onClick={reset} className="btn btn-primary">Try Again</button>
          </div>
        )}

        {/* Info */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          {[
            { label: 'Transcription', desc: 'Faster Whisper STT' },
            { label: 'Speaker Labels', desc: 'Advisor vs Customer' },
            { label: 'AI Analysis', desc: 'Scores + Issue flags' },
          ].map((item) => (
            <div key={item.label} className="card text-center" style={{ padding: '16px' }}>
              <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{item.label}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
