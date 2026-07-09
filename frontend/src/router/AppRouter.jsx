import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import Login from '../pages/Login';
import DirectorDashboard from '../pages/director/DirectorDashboard';
import LeaderDashboard from '../pages/leader/LeaderDashboard';
import AdvisorDashboard from '../pages/advisor/AdvisorDashboard';
import CallDetail from '../pages/advisor/CallDetail';
import CallsList from '../pages/CallsList';
import UploadPage from '../pages/shared/Upload';
import ContestList from '../pages/shared/ContestList';
import { useAuth } from '../context/AuthContext';
import ComingSoon from '../pages/shared/ComingSoon';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (user.role === 'director') return <Navigate to="/director" />;
  if (user.role === 'leader') return <Navigate to="/leader" />;
  return <Navigate to="/advisor" />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<HomeRedirect />} />

        {/* Director */}
        <Route element={<ProtectedRoute roles={['director']} />}>
          <Route path="/director" element={<DirectorDashboard />} />
          <Route path="/teams" element={<ComingSoon title="Teams Management" />} />
          <Route path="/analytics" element={<ComingSoon title="Advanced Analytics" />} />
        </Route>

        {/* Leader */}
        <Route element={<ProtectedRoute roles={['leader', 'director']} />}>
          <Route path="/leader" element={<LeaderDashboard />} />
          <Route path="/advisors" element={<ComingSoon title="Advisor Management" />} />
        </Route>

        {/* Advisor */}
        <Route element={<ProtectedRoute roles={['advisor', 'leader', 'director']} />}>
          <Route path="/advisor" element={<AdvisorDashboard />} />
        </Route>

        {/* Shared protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/calls" element={<CallsList />} />
          <Route path="/calls/:id" element={<CallDetail />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/contests" element={<ContestList />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
