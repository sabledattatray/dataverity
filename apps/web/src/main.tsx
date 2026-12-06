import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.js';
import './index.css';

const rootEl = document.getElementById('root')!;

// Hydrate pre-rendered public routes in-place (zero flash); use createRoot for SPA /workspace & dev.
if (rootEl.hasChildNodes() && !rootEl.hasAttribute('data-spa-only')) {
  ReactDOM.hydrateRoot(
    rootEl,
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
