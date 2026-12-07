import { ModuleViewTabs } from '@/components/layouts';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { invoicesHref, paymentsHref } from '../lib/invoice-links';

export type InvoicesView = 'invoices' | 'payments';

/** The views of the module; Payments shows only to those who can record one. */
export const InvoicesViewTabs = ({
  propertyId,
  view,
}: {
  propertyId: string;
  view: InvoicesView;
}) => {
  const t = useTranslate();
  const { can } = usePropertyContext();

  if (!can('payment.record')) return null;

  return (
    <ModuleViewTabs
      label={t('invoices:invoiceViews')}
      view={view}
      views={[
        {
          value: 'invoices',
          label: t('invoices:invoices'),
          href: invoicesHref(propertyId),
        },
        {
          value: 'payments',
          label: t('invoices:payments'),
          href: paymentsHref(propertyId),
        },
      ]}
    />
  );
};
