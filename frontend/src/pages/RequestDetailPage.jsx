import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { requests } from '../api/endpoints.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { AccessLevelBadge, StatusBadge } from '../components/Badges.jsx';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatDateTime, titleCase } from '../utils/format.js';

export default function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState(null);
  const [dialog, setDialog] = useState(null); // 'approve' | 'reject'
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    requests
      .get(id)
      .then((res) => setRequest(res.data))
      .catch((err) => setError(err));
  }, [id]);

  useEffect(load, [load]);

  async function runDecision(action, fallbackLabel) {
    setBusy(true);
    try {
      const res = await action();
      toast.show(res.message || fallbackLabel);
      setDialog(null);
      setRequest(res.data);
      return null;
    } catch (err) {
      toast.show(err.message, 'error');
      if (err.status === 409) {
        setDialog(null);
        load(); // another approver already decided it
      }
      return err;
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className="card empty">
        <h2>
          {error.status === 403
            ? 'Not yours to see'
            : error.status === 404
              ? 'Request not found'
              : 'Something went wrong'}
        </h2>
        <p className="muted">{error.message}</p>
        <Link to="/requests">Back to requests</Link>
      </div>
    );
  }
  if (!request) return <Spinner />;

  const canDecide = user.role === 'APPROVER' && request.status === 'PENDING';

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="mono muted">{request.requestNo}</div>
          <h1>{request.resourceName}</h1>
          <div className="badges">
            <StatusBadge status={request.status} />
            <AccessLevelBadge level={request.accessLevel} />
          </div>
        </div>
        <div className="actions">
          <Link className="btn btn-ghost" to="/requests">
            ← Back to list
          </Link>
          {canDecide && (
            <>
              <button className="btn btn-success" disabled={busy} onClick={() => setDialog('approve')}>
                Approve
              </button>
              <button className="btn btn-danger" disabled={busy} onClick={() => setDialog('reject')}>
                Reject
              </button>
            </>
          )}
        </div>
      </div>

      {request.status === 'PENDING' && user.role === 'REQUESTER' && (
        <div className="alert alert-info">
          This request is waiting for an approver to review it. You can submit a new request once a
          decision is made.
        </div>
      )}

      <div className="grid-detail">
        <div className="card">
          <h3>Request details</h3>
          <p className="pre">{request.justification}</p>
          <dl className="facts">
            <dt>Requested by</dt>
            <dd>{request.requesterName}</dd>
            <dt>Email</dt>
            <dd>{request.requesterEmail}</dd>
            <dt>Resource</dt>
            <dd>{request.resourceName}</dd>
            <dt>Access level</dt>
            <dd>
              <AccessLevelBadge level={request.accessLevel} />
            </dd>
            <dt>Submitted</dt>
            <dd>{formatDateTime(request.createdAt)}</dd>
            <dt>Last updated</dt>
            <dd>{formatDateTime(request.updatedAt)}</dd>
          </dl>

          {request.status !== 'PENDING' && (
            <div className={`decision decision-${request.status.toLowerCase()}`}>
              <strong>{titleCase(request.status)}</strong> by {request.decidedByName || 'Approver'} ·{' '}
              {formatDateTime(request.decidedAt)}
              {request.decisionComment && <p>“{request.decisionComment}”</p>}
            </div>
          )}
        </div>

        <div className="card">
          <h3>Timeline</h3>
          <ol className="timeline">
            <li className="tl-submitted">
              <div className="tl-title">Request submitted</div>
              <div className="muted small">
                {request.requesterName} · {formatDateTime(request.createdAt)}
              </div>
              <div className="small muted">
                Requested {request.accessLevel} access to {request.resourceName}
              </div>
            </li>
            {request.status === 'PENDING' ? (
              <li className="tl-pending">
                <div className="tl-title">Awaiting approver review</div>
                <div className="muted small">Pending decision</div>
              </li>
            ) : (
              <li className={`tl-${request.status.toLowerCase()}`}>
                <div className="tl-title">
                  {titleCase(request.status)}
                  <span className="muted"> · Pending → {titleCase(request.status)}</span>
                </div>
                <div className="muted small">
                  {request.decidedByName || 'Approver'} · {formatDateTime(request.decidedAt)}
                </div>
                {request.decisionComment && <div className="small">“{request.decisionComment}”</div>}
              </li>
            )}
          </ol>
        </div>
      </div>

      {dialog === 'approve' && (
        <DecisionDialog
          title={`Approve ${request.requestNo}`}
          label="Comment (optional, max 500 characters)"
          confirm="Approve"
          tone="btn-success"
          required={false}
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={(comment) => runDecision(() => requests.approve(id, comment), 'Approved')}
        />
      )}

      {dialog === 'reject' && (
        <DecisionDialog
          title={`Reject ${request.requestNo}`}
          label="Rejection reason (required, max 500 characters)"
          confirm="Reject"
          tone="btn-danger"
          required
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={(comment) => runDecision(() => requests.reject(id, comment), 'Rejected')}
        />
      )}
    </div>
  );
}

function DecisionDialog({ title, label, confirm, tone, required, busy, onClose, onConfirm }) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);

  async function submit() {
    const trimmed = comment.trim();
    if (required && !trimmed) {
      setError('A comment explaining the rejection is required');
      return;
    }
    if (trimmed.length > 500) {
      setError('Comment must be at most 500 characters');
      return;
    }
    setError(null);
    const err = await onConfirm(trimmed);
    if (err) {
      const fields = err.fieldErrors?.() || {};
      if (fields.comment) setError(fields.comment);
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className={`btn ${tone}`} disabled={busy} onClick={submit}>
            {busy ? 'Saving…' : confirm}
          </button>
        </>
      }
    >
      <Field label={label} error={error} hint={`${comment.trim().length}/500`}>
        <textarea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          autoFocus
        />
      </Field>
    </Modal>
  );
}
