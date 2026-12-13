import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';

import { AppShell } from '@/app/shell/app-shell';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createFixtureSessionPort } from '@/lib/session/fixture-session-port';
import { SessionProvider } from '@/lib/session/session-provider';

import '../index.css';
import { PageSystemExample } from './page-system-example';

/** Vite-only foundation test host; no application route or business API is added. */
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter>
      <SessionProvider port={createFixtureSessionPort(fixtureActors.Owner)}>
        <AppShell>
          <PageSystemExample />
        </AppShell>
      </SessionProvider>
    </MemoryRouter>
  </QueryClientProvider>,
);
