export function App() {
  return (
    <div className="app">
      <header className="header">
        <span className="logo">Backoffice</span>
        <span className="env-badge">local</span>
        <span className="spacer" />
        <span className="profile">Not signed in</span>
      </header>
      <div className="body">
        <nav className="sidebar">
          {/* Sidebar is built from the manifest in a later step (RFC §6). */}
          <span className="sidebar-placeholder">Navigation</span>
        </nav>
        <main className="content">
          <h1>Hello, Backoffice 👋</h1>
          <p>
            This is the shell frame. Microfrontends will mount in this content
            area once the manifest and Module Federation are wired up.
          </p>
        </main>
      </div>
    </div>
  );
}
