import { useParams } from 'react-router';

import { PaymentDetail } from '@/features/invoices/components/payment-detail';

import { usePropertyScope } from '../property-scoped-layout';

const PaymentDetailPage = () => {
  const { propertyId } = usePropertyScope();
  const paymentId = useParams().paymentId!;

  return (
    <PaymentDetail
      key={`${propertyId}:${paymentId}`}
      propertyId={propertyId}
      paymentId={paymentId}
    />
  );
};

export default PaymentDetailPage;
