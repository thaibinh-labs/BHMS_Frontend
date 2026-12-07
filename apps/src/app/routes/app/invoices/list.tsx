import { InvoiceList } from '@/features/invoices/components/invoice-list';

import { usePropertyScope } from '../property-scoped-layout';

const InvoicesPage = () => {
  const { propertyId } = usePropertyScope();

  return <InvoiceList key={propertyId} propertyId={propertyId} />;
};

export default InvoicesPage;
