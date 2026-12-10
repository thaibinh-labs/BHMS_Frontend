import { PaymentList } from '@/features/invoices/components/payment-list';

import { usePropertyScope } from '../property-scoped-layout';

const PaymentsPage = () => {
  const { propertyId } = usePropertyScope();

  return <PaymentList key={propertyId} propertyId={propertyId} />;
};

export default PaymentsPage;
