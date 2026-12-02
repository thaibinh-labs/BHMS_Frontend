import * as React from 'react';

import { ImpactNote } from '@/components/data-display';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';

import { tenantStatusChangeSchema } from '../api/tenant-contracts';
import { useTenantStatusCommand } from '../hooks/use-tenant-status-command';

/**
 * Retires a Tenant from new work, or brings it back, with a one-line reason. The server
 * refuses a deactivation while the Tenant is in an active Contract or lives in a Room, and
 * answers a repeat with a success that changes nothing.
 */
export const TenantStatusDialog = ({
  propertyId,
  tenantId,
  version,
  mode,
  onSeeContracts,
  close,
  reload,
}: {
  propertyId: string;
  tenantId: string;
  version: number;
  mode: 'deactivate' | 'reactivate';
  /** Opens the Contracts tab, where the Tenant's roles are listed. */
  onSeeContracts: () => void;
  close: () => void;
  reload: () => void;
}) => {
  const t = useTranslate();
  const command = useTenantStatusCommand(propertyId);
  const [reason, setReason] = React.useState('');
  const [problem, setProblem] = React.useState<string>();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = tenantStatusChangeSchema.safeParse({ reason, version });

    if (!parsed.success) {
      setProblem(formatValidationIssue(parsed.error.issues[0], t));

      return;
    }

    setProblem(undefined);

    const outcome = await command[mode](tenantId, parsed.data);
    if (outcome?.done) close();
  };

  const error = command.error;
  const stale = error?.kind === 'concurrency-conflict';
  const blocked = error?.kind === 'lifecycle-conflict';
  const deactivating = mode === 'deactivate';

  return (
    <FormDialog
      title={
        deactivating
          ? t('tenants:deactivateTenantTitle')
          : t('tenants:reactivateTenantTitle')
      }
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <ImpactNote
            changes={[
              {
                subject: t('tenants:subjectTenant'),
                from: deactivating
                  ? { label: t('tenants:statusActive'), tone: 'success' }
                  : { label: t('tenants:statusInactive') },
                to: deactivating
                  ? { label: t('tenants:statusInactive') }
                  : { label: t('tenants:statusActive'), tone: 'success' },
              },
            ]}
            notices={[
              deactivating
                ? t('tenants:deactivateTenantHelp')
                : t('tenants:reactivateTenantHelp'),
            ]}
          />
          <label className="block space-y-1 text-body">
            <span>{t('tenants:reason')}</span>
            <Input
              maxLength={500}
              aria-label={t('tenants:reason')}
              value={reason}
              aria-invalid={Boolean(problem) || undefined}
              onChange={(event) => {
                setReason(event.target.value);
                setProblem(undefined);
                command.reset();
              }}
            />
          </label>
          {problem && (
            <p role="alert" className="text-metadata text-destructive">
              {problem}
            </p>
          )}
          {error && error.kind !== 'validation' && (
            <Alert
              variant={error.kind === 'forbidden' ? 'destructive' : 'warning'}
            >
              <AlertTitle>
                {deactivating
                  ? t('tenants:tenantNotDeactivated')
                  : t('tenants:tenantNotReactivated')}
              </AlertTitle>
              <AlertDescription>
                {blocked
                  ? t('tenants:tenantIsInAnActiveContractOrLivesInARoom')
                  : stale
                    ? t('tenants:tenantChangedElsewhereDescription')
                    : error.kind === 'forbidden'
                      ? t('tenants:noLongerAllowedToEditTenants')
                      : t('tenants:reviewTheFormAndTryAgain')}
              </AlertDescription>
              {blocked && (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
                  onClick={() => {
                    close();
                    onSeeContracts();
                  }}
                >
                  {t('tenants:seeContractRoles')}
                </Button>
              )}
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
            icon={deactivating ? buttonIcons.remove : buttonIcons.confirm}
            type="submit"
            variant={deactivating ? 'destructive' : 'default'}
            isLoading={command.busy}
            disabled={command.busy || stale || command.phase === 'forbidden'}
          >
            {deactivating
              ? t('tenants:deactivateTenant')
              : t('tenants:reactivateTenant')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};
