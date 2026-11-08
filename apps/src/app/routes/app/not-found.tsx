import { getDedicatedPageContracts } from '@/app/page-catalog';
import { PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';

// An unknown /app path keeps the shell, so the user can navigate away normally.
const AppNotFoundRoute = () => {
  const t = useTranslate();
  const { title } = getDedicatedPageContracts(t).notFound;

  return (
    <PageShell title={title} headingPresentation="compact">
      <EmptyState
        title={title}
        description={t('app:message404ThisAddressDoesNotExistInBHMS')}
        action={<Link to={paths.app.root.getHref()}>{t('app:goToHome')}</Link>}
      />
    </PageShell>
  );
};

export default AppNotFoundRoute;
