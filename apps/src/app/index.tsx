import { AppProviders } from './provider';
import { AppRouter } from './router';
import { AppStartup, StartupInitializer } from './startup';

const initializeApp: StartupInitializer = () =>
  import.meta.env.DEV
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
  </AppStartup>
);
