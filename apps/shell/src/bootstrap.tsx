import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerRemotes } from '@module-federation/runtime';
import { _setSession } from '@advancedfrontend/auth-session/internal';
import { App } from './App';
import { fetchManifest } from './manifest';
import '@advancedfrontend/ui/tokens.css';
import './styles.css';

async function main() {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Root container #root not found');
  }

  const manifest = await fetchManifest();
  registerRemotes(
    manifest.microfrontends.map((mf) => ({ name: mf.name, entry: mf.entry })),
  );

  // Placeholder session write to prove the shared singleton works end to
  // end. Step 5 replaces this with a real login form and a mocked auth call.
  _setSession({ id: 'temp-1', name: 'Temp Admin', roles: ['admin'] });

  createRoot(container).render(
    <StrictMode>
      <BrowserRouter>
        <App microfrontends={manifest.microfrontends} />
      </BrowserRouter>
    </StrictMode>,
  );
}

main();
