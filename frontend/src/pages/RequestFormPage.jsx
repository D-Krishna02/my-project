import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requests } from '../api/endpoints.js';
import Field from '../components/Field.jsx';
import { useToast } from '../components/Toast.jsx';
import { ACCESS_LEVELS } from '../utils/format.js';

const EMPTY = { resourceName: '', accessLevel: 'READ', justification: '' };

/** Mirrors CreateAccessRequestDto validation rules for instant feedback; server validates again. */
function validate(form) {
  const e = {};
  const resource = form.resourceName.trim();
  const justification = form.justification.trim();
  if (!resource) e.resourceName = 'Resource name is required';
  else if (resource.length > 100) e.resourceName = 'Resource name must be at most 100 characters';

  if (!ACCESS_LEVELS.includes(form.accessLevel)) {
    e.accessLevel = 'Access level is required (READ, WRITE or ADMIN)';
  }

  if (!justification) e.justification = 'Justification is required';
  else if (justification.length < 10 || justification.length > 500) {
    e.justification = 'Justification must be 10 to 500 characters';
  }
  return e;
}

export default function RequestFormPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [existingPending, setExistingPending] = useState(null);

  useEffect(() => {
    requests
      .my()
      .then((res) => {
        const pending = (res.data || []).find((r) => r.status === 'PENDING');
        if (pending) setExistingPending(pending);
      })
      .catch(() => {});
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      const res = await requests.create({
        resourceName: form.resourceName.trim(),
        accessLevel: form.accessLevel,
        justification: form.justification.trim(),
      });
      toast.show(`Access request ${res.data.requestNo} submitted.`);
      navigate(`/requests/${res.data.id}`);
    } catch (err) {
      setErrors(err.fieldErrors());
      if (!err.hasFieldErrors()) toast.show(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="narrow">
      <div className="page-head">
        <h1>New access request</h1>
      </div>

      {existingPending && (
        <div className="alert alert-warn">
          You already have a pending request (
          <Link to={`/requests/${existingPending.id}`}>
            <code>{existingPending.requestNo}</code> — {existingPending.resourceName}
          </Link>
          ). Wait until it is approved or rejected before submitting a new one.
        </div>
      )}

      <form className="card form" onSubmit={onSubmit} noValidate>
        <Field
          label="Resource name"
          error={errors.resourceName}
          hint="System, repository, database, or environment you need access to (max 100 chars)"
        >
          <input
            placeholder="e.g. AWS Production Console, Analytics DB, GitHub Repo"
            value={form.resourceName}
            onChange={set('resourceName')}
            maxLength={100}
            autoFocus
          />
        </Field>

        <Field
          label="Access level"
          error={errors.accessLevel}
          hint="Choose the minimum level of access required"
        >
          <select value={form.accessLevel} onChange={set('accessLevel')}>
            {ACCESS_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Justification"
          error={errors.justification}
          hint={`${form.justification.trim().length}/500 characters (minimum 10)`}
        >
          <textarea
            rows={5}
            placeholder="Explain why you need this access and how long you expect to use it…"
            value={form.justification}
            onChange={set('justification')}
            maxLength={500}
          />
        </Field>

        <div className="form-actions">
          <Link className="btn btn-ghost" to="/requests">
            Cancel
          </Link>
          <button className="btn btn-primary" disabled={busy || Boolean(existingPending)}>
            {busy ? 'Submitting…' : 'Submit request'}
          </button>
        </div>
      </form>
    </div>
  );
}
