import * as React from 'react';
import { useNavigate } from 'react-router';

import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Textarea } from '@/components/ui/textarea';
import { useTranslate } from '@/lib/i18n/instance';

import { tenantEndLinkSchema } from '../api/tenant-contracts';
import { useTenantLinkCommand } from '../hooks/use-tenant-link-command';
import { tenantsHref } from '../lib/tenant-links';

/**
 * Ends this Property's link with an optional reason. The Tenant then leaves this Property's
 * list, so a saved unlink returns to the list. The last active link can't be ended.
 */
export const TenantUnlinkDialog = ({
  propertyId,
  tenantId,
  version,
  close,
  reload,
}: {
  propertyId: string;
  tenantId: string;
  version: number;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const command = useTenantLinkCommand(propertyId);
  const [reason, setReason] = React.useState('');
  const [tooLong, setTooLong] = React.useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = tenantEndLinkSchema.safeParse({ version, reason });
    setTooLong(!parsed.success);
    if (!parsed.success) return;

    const outcome = await command.endLink(tenantId, parsed.data);

    if (outcome?.done) {
      close();
      navigate(tenantsHref(propertyId), { replace: true });
    }
  };

  const error = command.error;
  const stale = error?.kind === 'concurrency-conflict';

  return (
    <FormDialog
      title={t('tenants:endLinkTitle')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <ImpactNote notices={[t('tenants:endLinkHelp')]} />
          <label className="block space-y-1 text-body">
            <span>{t('tenants:reasonOptional')}</span>
            <Textarea
              rows={3}
              maxLength={500}
              value={reason}
              aria-invalid={tooLong || undefined}
              onChange={(event) => {
                setReason(event.target.value);
                setTooLong(false);
                command.reset();
              }}
            />
          </label>
          {tooLong && (
            <p role="alert" className="text-metadata text-destructive">
              {t('tenants:reasonTooLong')}
            </p>
          )}
          {error && (
            <Alert
              variant={error.kind === 'forbidden' ? 'destructive' : 'warning'}
            >
              <AlertTitle>{t('tenants:linkNotEnded')}</AlertTitle>
              <AlertDescription>
                {error.kind === 'lifecycle-conflict'
                  ? t('tenants:lastLinkCannotBeEnded')
                  : stale
                    ? t('tenants:tenantChangedElsewhereDescription')
                    : error.kind === 'forbidden'
                      ? t('tenants:noLongerAllowedToEditTenants')
                      : t('tenants:reviewTheFormAndTryAgain')}
              </AlertDescription>
              {stale && (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={() => {
                    close();
                    reload();
                  }}
                >
                  {t('tenants:reloadTenant')}
                </Button>
              )}
            </Alert>
          )}
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            icon={buttonIcons.cancel}
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            icon={buttonIcons.remove}
            type="submit"
            variant="destructive"
            isLoading={command.busy}
            disabled={command.busy || stale || command.phase === 'forbidden'}
          >
            {t('tenants:endLink')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
