import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerRemotes } from '@module-federation/runtime';
import { App } from './App';
import { fetchManifest } from './manifest';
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

  createRoot(container).render(
    <StrictMode>
      <BrowserRouter>
        <App microfrontends={manifest.microfrontends} />
      </BrowserRouter>
    </StrictMode>,
  );
}

main();
