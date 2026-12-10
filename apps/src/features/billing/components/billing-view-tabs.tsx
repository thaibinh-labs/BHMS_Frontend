import { ModuleViewTabs } from '@/components/layouts';
import { useTranslate } from '@/lib/i18n/instance';

import { billingHref, metersHref, servicesHref } from '../lib/billing-links';

export type BillingView = 'periods' | 'meters' | 'services';

/** The views of the module. Each keeps its own filters in its own URL. */
export const BillingViewTabs = ({
  propertyId,
  view,
}: {
  propertyId: string;
  view: BillingView;
}) => {
  const t = useTranslate();

  return (
    <ModuleViewTabs
      label={t('billing:billingViews')}
      view={view}
      views={[
        {
          value: 'periods',
          label: t('billing:periods'),
          href: billingHref(propertyId),
        },
        {
          value: 'meters',
          label: t('billing:meters'),
          href: metersHref(propertyId),
        },
        {
          value: 'services',
          label: t('billing:servicesAndPrices'),
          href: servicesHref(propertyId),
        },
      ]}
    />
  );
};
