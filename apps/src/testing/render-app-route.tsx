import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { createAppRoutes } from '@/app/router';

import { render, waitFor } from './test-utils';

/** Exercises production lazy routes with the same QueryClient as AppProviders. */
export const renderAppRoute = async (path: string) => {
  let router!: ReturnType<typeof createMemoryRouter>;

  const RouteHost = () => {
    const client = useQueryClient();

    const [instance] = useState(() =>
      createMemoryRouter(createAppRoutes(client), { initialEntries: [path] }),
    );

    router = instance;

    return <RouterProvider router={instance} />;
  };

  const view = render(<RouteHost />);
  await waitFor(
    () => {
      if (!router.state.initialized)
        throw new Error('App routes are still loading.');
    },
    { timeout: 10000 },
  );

  return { ...view, router };
};
