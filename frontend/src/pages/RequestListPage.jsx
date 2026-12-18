import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { requests } from '../api/endpoints.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { AccessLevelBadge, StatusBadge } from '../components/Badges.jsx';
import Pagination from '../components/Pagination.jsx';
import Spinner from '../components/Spinner.jsx';
import { ACCESS_LEVELS, STATUSES, formatDateTime, titleCase } from '../utils/format.js';

const PAGE_SIZE = 10;

/**
 * Request list with URL-synced filters (?status=PENDING&level=ADMIN&q=...&page=0).
 *  - APPROVER: calls GET /api/requests (with server-side ?status= filter when chosen)
 *  - REQUESTER: calls GET /api/requests/my
 */
export default function RequestListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(params.get('q') || '');

  const statusFilter = params.get('status') || '';
  const levelFilter = params.get('level') || '';
  const pageIndex = Math.max(0, Number.parseInt(params.get('page') || '0', 10) || 0);

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === '' || value == null) next.delete(key);
    else next.set(key, String(value));
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get('q') || '') !== q.trim()) update('q', q.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setError(null);
    const loader =
      user.role === 'APPROVER'
        ? requests.all(statusFilter || undefined)
        : requests.my();

    loader
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err.message));
  }, [user.role, statusFilter]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const term = (params.get('q') || '').toLowerCase();
    return items.filter((r) => {
      if (user.role === 'REQUESTER' && statusFilter && r.status !== statusFilter) return false;
      if (levelFilter && r.accessLevel !== levelFilter) return false;
      if (term) {
        const hay = `${r.requestNo} ${r.resourceName} ${r.requesterName} ${r.requesterEmail} ${r.justification}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [items, user.role, statusFilter, levelFilter, params]);

  const hasPending = useMemo(
    () => user.role === 'REQUESTER' && Array.isArray(items) && items.some((r) => r.status === 'PENDING'),
    [user.role, items],
  );

  const totalElements = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const pageMeta = {
    page: safePage,
    totalPages,
    totalElements,
    first: safePage === 0,
    last: safePage >= totalPages - 1,
  };

  return (
    <div>
      <div className="page-head">
        <h1>{user.role === 'APPROVER' ? 'All access requests' : 'My access requests'}</h1>
        {user.role === 'REQUESTER' && (
          <Link
            className={`btn ${hasPending ? 'btn-ghost' : 'btn-primary'}`}
            to="/requests/new"
            title={hasPending ? 'You already have a pending request' : undefined}
          >
            + New request
          </Link>
        )}
      </div>

      <div className="card filters">
        <input
          className="grow"
          placeholder="Search request no., resource, requester, or justification…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => update('status', e.target.value)}>
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {titleCase(s)}
            </option>
          ))}
        </select>
        <select value={levelFilter} onChange={(e) => update('level', e.target.value)}>
          <option value="">Any access level</option>
          {ACCESS_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {!items && !error && <Spinner />}
      {items && (
        <div className="card table-card">
          {pageItems.length === 0 ? (
            <div className="empty">
              <p className="muted">No access requests match these filters.</p>
            </div>
          ) : (
            <table className="table clickable">
              <thead>
                <tr>
                  <th>Request No.</th>
                  <th>Resource</th>
                  <th>Access Level</th>
                  <th>Status</th>
                  {user.role === 'APPROVER' && <th>Requester</th>}
                  <th>Decided By</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((r) => (
                  <tr key={r.id} onClick={() => navigate(`/requests/${r.id}`)}>
                    <td className="mono">{r.requestNo}</td>
                    <td>
                      {r.resourceName}
                      {user.role === 'APPROVER' && r.status === 'PENDING' && (
                        <span className="todo">needs review</span>
                      )}
                    </td>
                    <td>
                      <AccessLevelBadge level={r.accessLevel} />
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    {user.role === 'APPROVER' && <td>{r.requesterName}</td>}
                    <td className="muted">{r.decidedByName || '—'}</td>
                    <td className="muted nowrap">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Pagination page={pageMeta} onChange={(p) => update('page', p)} />
        </div>
      )}
    </div>
  );
}
