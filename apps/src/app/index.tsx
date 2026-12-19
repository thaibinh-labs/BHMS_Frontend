import { DemoBanner } from './demo-banner';
import { AppProviders } from './provider';
import { AppRouter } from './router';
import { AppStartup, StartupInitializer } from './startup';

// The demo build (`vite build --mode demo`) runs on MSW like the dev server.
const initializeApp: StartupInitializer = () =>
  import.meta.env.DEV || import.meta.env.MODE === 'demo'
    ? import('../testing/mocks').then(({ enableMocking }) => enableMocking())
    : Promise.resolve();

export const App = ({
  initialize = initializeApp,
}: {
  initialize?: StartupInitializer;
}) => (
  <AppStartup initialize={initialize}>
    <AppProviders>
      <AppRouter />
    </AppProviders>
    {import.meta.env.MODE === 'demo' ? <DemoBanner /> : null}
  </AppStartup>
);
