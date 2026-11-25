import { useNavigate } from 'react-router';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  const navigate = useNavigate();

  return (
    <Tabs
      value={view}
      onValueChange={(next) =>
        navigate(
          next === 'deposits'
            ? depositsHref(propertyId)
            : contractsTabHref(propertyId),
          { replace: true },
        )
      }
    >
      <TabsList aria-label={t('contracts:contractsModuleViews')}>
        <TabsTrigger value="contracts">{t('contracts:contracts')}</TabsTrigger>
        <TabsTrigger value="deposits">{t('contracts:deposits')}</TabsTrigger>
      </TabsList>
    </Tabs>
  );
};
