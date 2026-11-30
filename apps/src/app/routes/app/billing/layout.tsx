import { servicesHref } from '@/features/billing/lib/billing-links';

import { PropertyScopedLayout } from '../property-scoped-layout';

const BillingLayout = () => (
  <PropertyScopedLayout
    copy={{
      title: 'common:utilitiesAndServices',
      chooseTitle: 'billing:chooseAProperty',
      chooseDescription: 'billing:chooseAPropertyToWorkWithBilling',
      notFoundTitle: 'billing:recordNotFound',
      notFoundDescription: 'billing:theRecordIsInvalidOrOutsideThisProperty',
    }}
    idParam={['serviceId', 'meterId']}
    listHref={(propertyId) => servicesHref(propertyId)}
  />
);

export default BillingLayout;
