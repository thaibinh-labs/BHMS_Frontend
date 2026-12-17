import { appPageCatalog } from '@/app/page-catalog';
import type { AppRouteMetadata } from '@/app/route-catalog';

/**
 * Setup for a workflow test file: the module's pages are imported first, so the first
 * navigation does not spend a query timeout on a cold import.
 */
export const setupWorkflowTests = (routeId?: AppRouteMetadata['id']) => {
  if (routeId)
    beforeAll(async () => {
      await Promise.all(
        appPageCatalog
          .filter((page) => page.routeId === routeId)
          .map((page) => page.load()),
      );
    });
};
