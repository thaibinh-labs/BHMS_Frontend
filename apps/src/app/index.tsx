import { AppProviders } from './provider';
import { AppRouter } from './router';
import { AppStartup, StartupInitializer } from './startup';
import { enableMocking } from '../testing/mocks';

export const App = ({
  initialize = enableMocking,
}: {
  initialize?: StartupInitializer;
}) => (
  <AppStartup initialize={initialize}>
    <AppProviders>
      <AppRouter />
    </AppProviders>
  </AppStartup>
);
