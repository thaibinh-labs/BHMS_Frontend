import { useNavigate } from 'react-router';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslate } from '@/lib/i18n/instance';

import { metersHref, servicesHref } from '../lib/billing-links';

export type BillingView = 'meters' | 'services';

/** The views of the module. Each keeps its own filters in its own URL. */
export const BillingViewTabs = ({
  propertyId,
  view,
}: {
  propertyId: string;
  view: BillingView;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();

  return (
    <Tabs
      value={view}
      onValueChange={(next) =>
        navigate(
          next === 'meters' ? metersHref(propertyId) : servicesHref(propertyId),
        )
      }
    >
      <TabsList aria-label={t('billing:billingViews')}>
        <TabsTrigger value="meters">{t('billing:meters')}</TabsTrigger>
        <TabsTrigger value="services">
          {t('billing:servicesAndPrices')}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
};
