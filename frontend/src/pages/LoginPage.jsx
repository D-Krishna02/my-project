import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { health } from '../api/endpoints.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Field from '../components/Field.jsx';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverStatus, setServerStatus] = useState(null);

  useEffect(() => {
    health
      .check()
      .then((res) => setServerStatus(res))
      .catch(() => setServerStatus({ status: 'DOWN' }));
  }, []);

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await login(email.trim(), password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fieldErrors?.() || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <div className="brand brand-lg">
          Access<span>Portal</span>
        </div>
        <p className="muted">Access Request Management Portal</p>
        {error && <div className="alert alert-error">{error}</div>}
        <Field label="Email" error={fieldErrors.email}>
          <input
            type="email"
            autoComplete="username"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </Field>
        <Field label="Password" error={fieldErrors.password}>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Log in'}
        </button>
        <p className="muted small">
          No account? <Link to="/register">Register as a Requester</Link>
        </p>

        <div className="demo-accounts">
          <div className="small muted">
            New sign-ups get the <strong>REQUESTER</strong> role. <strong>APPROVER</strong> accounts
            are seeded via backend environment variables (<code>APPROVER_EMAIL</code> /{' '}
            <code>APPROVER_PASSWORD</code>).
          </div>
          {serverStatus && (
            <div className="health-row small">
              <span
                className={`health-dot ${serverStatus.status === 'UP' && serverStatus.database === 'UP' ? 'up' : 'down'}`}
              />
              <span className="muted">
                {serverStatus.status === 'UP'
                  ? `API online · DB ${serverStatus.database || 'UP'}`
                  : 'API unreachable (Render free tier may be waking up)'}
              </span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
