import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { titleCase } from '../utils/format.js';

const NAV = {
  REQUESTER: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/requests', label: 'My requests' },
    { to: '/requests/new', label: 'New request' },
  ],
  APPROVER: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/requests?status=PENDING', label: 'Pending queue' },
    { to: '/requests', label: 'All requests' },
  ],
};

const NAV_QUERIES = new Set(
  Object.values(NAV)
    .flat()
    .filter((i) => i.to.includes('?'))
    .map((i) => `?${i.to.split('?')[1]}`),
);

function isActive(item, location) {
  const [path, query = ''] = item.to.split('?');
  if (item.end) return location.pathname === path;
  if (query) return location.pathname === path && location.search === `?${query}`;
  return location.pathname === path && (location.search === '' || !NAV_QUERIES.has(location.search));
}

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navItems = NAV[user.role] || [];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          Access<span>Portal</span>
        </div>
        <nav>
          {navItems.map((item) => (
            <Link key={item.label} to={item.to} className={isActive(item, location) ? 'active' : ''}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="who">
          <span className={`role-chip role-${user.role.toLowerCase()}`}>{titleCase(user.role)}</span>
          <span className="who-name">{user.name}</span>
          <button className="btn btn-ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
