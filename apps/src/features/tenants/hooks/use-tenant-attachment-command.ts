import type { AttachmentSide } from '../api/tenant-contracts';
import { tenantsApi } from '../api/tenants';

import { useTenantWrite } from './use-tenant-write';

/** Add, replace and remove identity-document files, on top of the shared Tenant write. */
export const useTenantAttachmentCommand = (
  propertyId: string,
  tenantId: string,
) => {
  const write = useTenantWrite(propertyId, 'tenants:attachment');

  return {
    error: write.error,
    busy: write.busy,
    reset: write.reset,
    /** Files are written again and again on one page, so a saved write is settled after use. */
    settle: write.settle,
    upload: (side: AttachmentSide, file: File, version: number) =>
      write.run({ sensitive: true }, () =>
        tenantsApi.uploadAttachment(propertyId, tenantId, side, file, version),
      ),
    remove: (side: AttachmentSide, version: number) =>
      write.run({ sensitive: true }, () =>
        tenantsApi.removeAttachment(propertyId, tenantId, side, version),
      ),
  };
};
