import { useParams } from 'react-router';

import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { FinancialReport } from '@/features/reports/components/financial-report';
import { OperationalReport } from '@/features/reports/components/operational-report';
import { useReportFilters } from '@/features/reports/hooks/use-report-filters';
import {
  dashboardHref,
  isFinancialReport,
  isOperationalReport,
} from '@/features/reports/lib/report-filters';
import { useTranslate } from '@/lib/i18n/instance';

const titles = {
  rooms: 'reports:reportRooms',
  contracts: 'reports:reportContracts',
  occupants: 'reports:reportOccupants',
  revenue: 'reports:reportRevenue',
  debt: 'reports:reportDebt',
  deposits: 'reports:reportDeposits',
} as const;

/** One drilldown report; the dashboard's filters ride along in the URL and in the way back. */
const ReportPage = () => {
  const t = useTranslate();
  const { report = '' } = useParams();
  const { filters } = useReportFilters();
  const known = isOperationalReport(report) || isFinancialReport(report);

  return (
    <PageShell
      title={known ? t(titles[report]) : t('reports:reportNotFound')}
      contentWidth="fluid"
      headingPresentation="compact"
      breadcrumbs={[
        {
          label: t('app:overviewAndReports'),
          href: dashboardHref(filters),
        },
        { label: known ? t(titles[report]) : t('reports:reports') },
      ]}
    >
      <PageContent>
        {known ? (
          isFinancialReport(report) ? (
            <FinancialReport report={report} />
          ) : (
            <OperationalReport report={report} />
          )
        ) : (
          <EmptyState
            title={t('reports:reportNotFound')}
            description={t('reports:reportNotFoundHint')}
          />
        )}
      </PageContent>
    </PageShell>
  );
};

export default ReportPage;
