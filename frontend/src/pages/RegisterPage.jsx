import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../api/endpoints.js';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';

function validate(form) {
  const e = {};
  if (!form.name.trim()) e.name = 'Name is required';
  else if (form.name.trim().length > 100) e.name = 'Name must be at most 100 characters';

  if (!form.email.trim()) e.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Email is not valid';

  if (!form.password) e.password = 'Password is required';
  else if (form.password.length < 8 || form.password.length > 100) {
    e.password = 'Password must be 8 to 100 characters';
  }
  return e;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    setError(null);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      const res = await auth.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.show(res.message || 'Registration successful. Please log in.');
      navigate('/login');
    } catch (err) {
      setErrors(err.fieldErrors());
      if (!err.hasFieldErrors()) setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h2>Create an account</h2>
        <p className="muted">Public registration creates a Requester account.</p>
        {error && <div className="alert alert-error">{error}</div>}
        <Field label="Full name" error={errors.name}>
          <input value={form.name} onChange={set('name')} maxLength={100} autoFocus />
        </Field>
        <Field label="Email" error={errors.email}>
          <input type="email" value={form.email} onChange={set('email')} maxLength={180} />
        </Field>
        <Field label="Password" error={errors.password} hint="8 to 100 characters">
          <input type="password" value={form.password} onChange={set('password')} maxLength={100} />
        </Field>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating…' : 'Register'}
        </button>
        <p className="muted small">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
