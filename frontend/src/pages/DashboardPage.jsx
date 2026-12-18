import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requests } from '../api/endpoints.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { AccessLevelBadge, StatusBadge } from '../components/Badges.jsx';
import Spinner from '../components/Spinner.jsx';
import { STATUSES, formatDateTime, titleCase } from '../utils/format.js';

/**
 * Role-aware dashboard:
 *  - APPROVER: calls GET /api/requests/stats + GET /api/requests?status=PENDING
 *  - REQUESTER: calls GET /api/requests/my and computes personal counts + active pending check
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [pendingItem, setPendingItem] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    if (user.role === 'APPROVER') {
      Promise.all([requests.stats(), requests.all('PENDING')])
        .then(([statsRes, pendingRes]) => {
          setStats(statsRes.data);
          setRecent((pendingRes.data || []).slice(0, 5));
        })
        .catch((err) => setError(err.message));
    } else {
      requests
        .my()
        .then((res) => {
          const list = res.data || [];
          const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0, TOTAL: list.length };
          for (const item of list) {
            if (counts[item.status] !== undefined) counts[item.status] += 1;
          }
          setStats(counts);
          setPendingItem(list.find((r) => r.status === 'PENDING') || null);
          setRecent(list.slice(0, 5));
        })
        .catch((err) => setError(err.message));
    }
  }, [user.role]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <Spinner />;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">
            {user.role === 'APPROVER'
              ? 'Overview of all access requests across the portal'
              : 'Track your submitted access requests and approvals'}
          </p>
        </div>
        <div className="actions">
          {user.role === 'REQUESTER' && !pendingItem && (
            <Link className="btn btn-primary" to="/requests/new">
              + New request
            </Link>
          )}
          {user.role === 'REQUESTER' && pendingItem && (
            <Link className="btn btn-ghost" to={`/requests/${pendingItem.id}`}>
              View pending request ({pendingItem.requestNo})
            </Link>
          )}
          {user.role === 'APPROVER' && (
            <Link className="btn btn-primary" to="/requests?status=PENDING">
              Open pending queue ({stats.PENDING || 0})
            </Link>
          )}
        </div>
      </div>

      {user.role === 'REQUESTER' && pendingItem && (
        <div className="alert alert-info">
          You currently have a <strong>PENDING</strong> request (
          <Link to={`/requests/${pendingItem.id}`}>
            <code>{pendingItem.requestNo}</code> — {pendingItem.resourceName}
          </Link>
          ). Only one pending request is allowed at a time until an approver decides it.
        </div>
      )}

      <div className="tiles">
        <Tile label="Total requests" value={stats.TOTAL ?? 0} />
        <Tile
          label="Pending"
          value={stats.PENDING ?? 0}
          tone={user.role === 'APPROVER' && stats.PENDING > 0 ? 'warn' : undefined}
        />
        <Tile label="Approved" value={stats.APPROVED ?? 0} tone="success" />
        <Tile label="Rejected" value={stats.REJECTED ?? 0} tone="danger" />
      </div>

      <div className="grid-2">
        <Bars
          title="By status"
          data={stats}
          order={STATUSES}
          link={(k) => `/requests?status=${k}`}
        />

        <div className="card">
          <div className="card-head-row">
            <h3>{user.role === 'APPROVER' ? 'Pending review' : 'Recent requests'}</h3>
            <Link className="small" to={user.role === 'APPROVER' ? '/requests?status=PENDING' : '/requests'}>
              View all →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted small">
              {user.role === 'APPROVER'
                ? 'No pending requests waiting right now.'
                : 'You have not submitted any access requests yet.'}
            </p>
          ) : (
            <ul className="compact-list">
              {recent.map((r) => (
                <li key={r.id} onClick={() => navigate(`/requests/${r.id}`)}>
                  <div>
                    <div className="compact-title">
                      <span className="mono muted">{r.requestNo}</span> · {r.resourceName}
                    </div>
                    <div className="muted small">
                      {user.role === 'APPROVER' ? `${r.requesterName} · ` : ''}
                      {formatDateTime(r.createdAt)}
                    </div>
                  </div>
                  <div className="badges compact-badges">
                    <AccessLevelBadge level={r.accessLevel} />
                    <StatusBadge status={r.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, tone }) {
  return (
    <div className={`card tile${tone ? ` tile-${tone}` : ''}`}>
      <div className="tile-value">{value}</div>
      <div className="tile-label">{label}</div>
    </div>
  );
}

function Bars({ title, data, order, link }) {
  const max = Math.max(1, ...order.map((k) => data[k] || 0));
  return (
    <div className="card">
      <h3>{title}</h3>
      {order.map((key) => (
        <Link key={key} to={link(key)} className="bar-row">
          <span className="bar-label">{titleCase(key)}</span>
          <span className="bar-track">
            <span
              className={`bar-fill status-${key.toLowerCase()}`}
              style={{ width: `${((data[key] || 0) / max) * 100}%` }}
            />
          </span>
          <span className="bar-value">{data[key] || 0}</span>
        </Link>
      ))}
    </div>
  );
}
