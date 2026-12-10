import { ModuleViewTabs } from '@/components/layouts';
import { useTranslate } from '@/lib/i18n/instance';

import {
  contractsTabHref,
  depositsHref,
  type ContractsView,
} from '../lib/contract-links';

/** The two lists of the module. Each keeps its own filters in its own URL. */
export const ContractsViewTabs = ({
  propertyId,
  view,
}: {
  propertyId: string;
  view: ContractsView;
}) => {
  const t = useTranslate();

  return (
    <ModuleViewTabs
      label={t('contracts:contractsModuleViews')}
      view={view}
      replace
      views={[
        {
          value: 'contracts',
          label: t('contracts:contracts'),
          href: contractsTabHref(propertyId),
        },
        {
          value: 'deposits',
          label: t('contracts:deposits'),
          href: depositsHref(propertyId),
        },
      ]}
    />
  );
};
