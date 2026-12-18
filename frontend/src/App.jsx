import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './auth/RequireAuth.jsx';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import RequestListPage from './pages/RequestListPage.jsx';
import RequestFormPage from './pages/RequestFormPage.jsx';
import RequestDetailPage from './pages/RequestDetailPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/**
 * Routes. RequireAuth hides pages from the wrong role for a clean UI;
 * the Spring Boot backend enforces every role check again via SecurityConfig + @PreAuthorize.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="requests" element={<RequestListPage />} />
        <Route
          path="requests/new"
          element={<RequireAuth roles={['REQUESTER']}><RequestFormPage /></RequireAuth>}
        />
        <Route path="requests/:id" element={<RequestDetailPage />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
