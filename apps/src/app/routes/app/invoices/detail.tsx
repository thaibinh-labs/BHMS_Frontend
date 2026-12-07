import { useParams } from 'react-router';

import { InvoiceDetail } from '@/features/invoices/components/invoice-detail';

import { usePropertyScope } from '../property-scoped-layout';

const InvoiceDetailPage = () => {
  const { propertyId } = usePropertyScope();
  const invoiceId = useParams().invoiceId!;

  return (
    <InvoiceDetail
      key={`${propertyId}:${invoiceId}`}
      propertyId={propertyId}
      invoiceId={invoiceId}
    />
  );
};

export default InvoiceDetailPage;
