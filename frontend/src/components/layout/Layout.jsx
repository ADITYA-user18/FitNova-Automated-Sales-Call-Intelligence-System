import Sidebar from './Sidebar';
import Topbar from './Topbar';

export default function Layout({ title, children }) {
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      <Sidebar />
      <Topbar title={title} />
      <main className="ml-64 pt-16 p-8 min-h-screen">
        <div className="animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
