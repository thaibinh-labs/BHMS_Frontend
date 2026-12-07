import { useParams } from 'react-router';

import { DraftEdit } from '@/features/invoices/components/draft-edit';

import { usePropertyScope } from '../property-scoped-layout';

const DraftEditPage = () => {
  const { propertyId } = usePropertyScope();
  const invoiceId = useParams().invoiceId!;

  return (
    <DraftEdit
      key={`${propertyId}:${invoiceId}`}
      propertyId={propertyId}
      invoiceId={invoiceId}
    />
  );
};

export default DraftEditPage;
