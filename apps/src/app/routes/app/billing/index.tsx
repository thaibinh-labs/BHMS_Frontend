import { Navigate } from 'react-router';

import { servicesHref } from '@/features/billing/lib/billing-links';

import { usePropertyScope } from '../property-scoped-layout';

// shortcut: the periods list is the module's base page; until it is built the base page opens the services.
const BillingPage = () => {
  const { propertyId } = usePropertyScope();

  return <Navigate replace to={servicesHref(propertyId)} />;
};

export default BillingPage;
