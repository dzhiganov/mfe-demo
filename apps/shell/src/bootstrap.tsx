import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerRemotes } from '@module-federation/runtime';
import { App } from './App';
import { fetchManifest } from './manifest';
import { restoreSession } from './auth/login';
import { worker } from './mocks/browser';
import '@advancedfrontend/ui/tokens.css';
import './styles.css';

async function main() {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Root container #root not found');
  }

  // No real backend in this demo, so the mock API worker always runs
  // (RFC §3: auth is mocked in the browser with MSW).
  await worker.start({ onUnhandledRequest: 'bypass' });

  const manifest = await fetchManifest();
  registerRemotes(
    manifest.microfrontends.map((mf) => ({ name: mf.name, entry: mf.entry })),
  );

  // Restore the session before any microfrontend mounts (RFC §7).
  await restoreSession();

  createRoot(container).render(
    <StrictMode>
      <BrowserRouter>
        <App microfrontends={manifest.microfrontends} />
      </BrowserRouter>
    </StrictMode>,
  );
}

main();
