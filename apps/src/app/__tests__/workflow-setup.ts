import { appPageCatalog } from '@/app/page-catalog';
import type { AppRouteMetadata } from '@/app/route-catalog';

/**
 * Setup for a workflow test file. A flow through several pages takes seconds under a
 * loaded runner, and the module's pages are imported first so the first navigation does
 * not spend a query timeout on a cold import.
 */
export const setupWorkflowTests = (routeId?: AppRouteMetadata['id']) => {
  vi.setConfig({ testTimeout: 15_000 });

  if (routeId)
    beforeAll(async () => {
      await Promise.all(
        appPageCatalog
          .filter((page) => page.routeId === routeId)
          .map((page) => page.load()),
      );
    });
};
