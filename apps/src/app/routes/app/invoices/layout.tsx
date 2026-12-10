import { invoicesHref } from '@/features/invoices/lib/invoice-links';

import { PropertyScopedLayout } from '../property-scoped-layout';

const InvoicesLayout = () => (
  <PropertyScopedLayout
    copy={{
      title: 'invoices:invoices',
      chooseTitle: 'invoices:chooseAProperty',
      chooseDescription: 'invoices:chooseAPropertyToWorkWithInvoices',
      notFoundTitle: 'invoices:recordNotFound',
      notFoundDescription: 'invoices:theRecordIsInvalidOrOutsideThisProperty',
    }}
    idParam={['invoiceId', 'paymentId']}
    listHref={(propertyId) => invoicesHref(propertyId)}
  />
);

export default InvoicesLayout;
