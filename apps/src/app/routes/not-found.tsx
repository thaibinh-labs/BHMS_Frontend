import { getDedicatedPageContracts } from '@/app/page-catalog';
import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Link } from '@/components/ui/link';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';

const NotFoundRoute = () => {
  const t = useTranslate();

  return (
    <RecoveryLayout title={getDedicatedPageContracts(t).notFound.title}>
      <p>{t('app:message404ThisAddressDoesNotExistInBHMS')}</p>
      <Link to={paths.home.getHref()} replace>
        {t('app:goToSignIn')}
      </Link>
    </RecoveryLayout>
  );
};

export default NotFoundRoute;
