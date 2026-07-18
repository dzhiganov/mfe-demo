import { NavLink, Route, Routes } from 'react-router-dom';
import { useSession } from '@advancedfrontend/auth-session';
import type { ManifestEntry } from './manifest';
import { RemoteMount } from './RemoteMount';

export function App({ microfrontends }: { microfrontends: ManifestEntry[] }) {
  const { user } = useSession();
  return (
    <div className="app">
      <header className="header">
        <span className="logo">Backoffice</span>
        <span className="env-badge">local</span>
        <span className="spacer" />
        <span className="profile">{user ? user.name : 'Not signed in'}</span>
      </header>
      <div className="body">
        <nav className="sidebar">
          {microfrontends.map((mf) => (
            <NavLink
              key={mf.name}
              to={mf.route}
              className={({ isActive }) => `sidebar-link${isActive ? ' sidebar-link--active' : ''}`}
            >
              {mf.navLabel}
            </NavLink>
          ))}
        </nav>
        <main className="content">
          <Routes>
            <Route
              path="/"
              element={<p>Select a section from the sidebar.</p>}
            />
            {microfrontends.map((mf) => (
              <Route
                key={mf.name}
                path={`${mf.route}/*`}
                element={<RemoteMount remoteName={mf.name} />}
              />
            ))}
          </Routes>
        </main>
      </div>
    </div>
  );
}
