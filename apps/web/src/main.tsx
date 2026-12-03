import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/router.js';
import './i18n/index.js';
import './index.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element #root was not found');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
