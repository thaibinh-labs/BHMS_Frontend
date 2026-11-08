import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';

import { appI18n, initializeLanguage } from '@/lib/i18n/instance';

// Self-hosted Inter: no third-party font request, so the CSP stays first-party.
import '@fontsource-variable/inter';

import './index.css';
import { App } from './app';

// Ignore legacy dark preferences for the approved single light theme.
document.documentElement.classList.remove('dark');

initializeLanguage();

const root = document.getElementById('root');
if (!root) throw new Error('No root element found');

createRoot(root).render(
  <React.StrictMode>
    <I18nextProvider i18n={appI18n}>
      <App />
    </I18nextProvider>
  </React.StrictMode>,
);
