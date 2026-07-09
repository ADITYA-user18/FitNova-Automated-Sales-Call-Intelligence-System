import { Construction } from 'lucide-react';
import Layout from '../../components/layout/Layout';

export default function ComingSoon({ title }) {
  return (
    <Layout title={title}>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: 'rgba(59,130,246,0.1)' }}>
          <Construction size={48} style={{ color: 'var(--accent-blue)' }} />
        </div>
        <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--text-primary)' }}>{title} Module</h2>
        <p className="max-w-md" style={{ color: 'var(--text-muted)' }}>
          This module is part of the FitNova enterprise roadmap and is currently under development. 
          For the hackathon submission, the focus is exclusively on the Call Intelligence pipeline.
        </p>
      </div>
    </Layout>
  );
}
