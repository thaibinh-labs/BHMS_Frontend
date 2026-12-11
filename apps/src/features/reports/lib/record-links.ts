import { useLocation } from 'react-router';

import { appHref } from '@/config/paths';
import type { CapabilityKey } from '@/lib/capabilities';
import { withReportReturn } from '@/lib/report-return';
import { can } from '@/lib/session/session-contract';
import { useSession } from '@/lib/session/session-provider';

/**
 * Where a report row opens: the page of the module that owns the record, inside the row's own
 * Property, so the header switches to that Property and every action works as it does from the menu.
 * The report page travels along, so the back button returns to it with the same filters. A link is
 * null for a caller who certainly cannot open the page; the page itself still decides the rest.
 */
export const useRecordLinks = () => {
  const { pathname, search } = useLocation();
  const { actor } = useSession();
  const from = `${pathname}${search}`;
  // Capabilities held only at some Properties are not on the actor, so only a caller with
  // reach everywhere and without the capability is certain to be refused.
  const link = (capability: CapabilityKey, href: string) =>
    actor?.hasGlobalPropertyAccess && !can(actor, capability)
      ? null
      : withReportReturn(href, from);

  return {
    room: (propertyId: string, roomId: string) =>
      link(
        'property.read',
        appHref('room', { propertyId, roomId }, { propertyId }),
      ),
    contract: (propertyId: string, contractId: string, tab?: string) =>
      link(
        'contract.read',
        appHref('contract', { contractId }, { propertyId, tab }),
      ),
    invoice: (propertyId: string, invoiceId: string) =>
      link('invoice.read', appHref('invoice', { invoiceId }, { propertyId })),
    payment: (propertyId: string, paymentId: string) =>
      link('invoice.read', appHref('payment', { paymentId }, { propertyId })),
    tenant: (propertyId: string, tenantId: string) =>
      link('tenant.read', appHref('tenant', { tenantId }, { propertyId })),
  };
};
