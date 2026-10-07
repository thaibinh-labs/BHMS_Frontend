import * as React from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';
import { App } from './app';

// Ignore legacy dark preferences for the approved single light theme.
document.documentElement.classList.remove('dark');

const root = document.getElementById('root');
if (!root) throw new Error('No root element found');

createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
