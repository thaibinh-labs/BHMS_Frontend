import { useQuery } from '@tanstack/react-query';

import { PageContent, PageShell } from '@/components/layouts';
import { getProperties } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { Dashboard } from '@/features/reports/components/dashboard';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

const pageSize = 100;

/** The Properties the actor can reach, for the filter. Paged like the Property switcher's list. */
const usePropertyOptions = () => {
  const { actor } = useSession();

  return useQuery({
    queryKey: propertyKeys.propertyOptions(actor),
    queryFn: async ({ signal }) => {
      const first = await getProperties({ page: 1, pageSize }, signal);
      const items = [...first.items];
      for (let page = 2; (page - 1) * pageSize < first.totalCount; page++)
        items.push(...(await getProperties({ page, pageSize }, signal)).items);

      return [...new Map(items.map((item) => [item.id, item])).values()];
    },
    enabled: Boolean(actor),
    // A role that cannot list Properties still sees the dashboard, without the selector.
    meta: { feedback: 'silent' },
  });
};

const DashboardPage = () => {
  const t = useTranslate();
  const options = usePropertyOptions();

  return (
    <PageShell title={t('app:overviewAndReports')} contentWidth="fluid">
      <PageContent>
        <Dashboard properties={options.data ?? []} />
      </PageContent>
    </PageShell>
  );
};

export default DashboardPage;
