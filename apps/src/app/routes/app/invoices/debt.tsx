import { DebtList } from '@/features/invoices/components/debt-list';

import { usePropertyScope } from '../property-scoped-layout';

const DebtPage = () => {
  const { propertyId } = usePropertyScope();

  return <DebtList key={propertyId} propertyId={propertyId} />;
};

export default DebtPage;
