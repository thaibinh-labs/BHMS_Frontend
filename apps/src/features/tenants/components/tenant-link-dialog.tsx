import * as React from 'react';
import { useNavigate } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { isApiError, type ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import {
  tenantScopeSearchSchema,
  type TenantSummary,
} from '../api/tenant-contracts';
import { tenantsApi } from '../api/tenants';
import { useTenantLinkCommand } from '../hooks/use-tenant-link-command';
import { tenantDetailHref } from '../lib/tenant-links';

type Draft = { fullName: string; phone: string; documentNumber: string };

const blankDraft: Draft = { fullName: '', phone: '', documentNumber: '' };

/**
 * Owner only: searches the whole scope, then links the chosen Tenant to this Property.
 * Criteria are personal data, so they stay in this component and never enter a URL or a key.
 */
export const TenantLinkDialog = ({
  propertyId,
  close,
}: {
  propertyId: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const command = useTenantLinkCommand(propertyId);
  const [draft, setDraft] = React.useState<Draft>(blankDraft);
  const [results, setResults] = React.useState<readonly TenantSummary[]>();
  const [searching, setSearching] = React.useState(false);
  const [failure, setFailure] = React.useState<ApiError>();
  const [invalid, setInvalid] = React.useState(false);

  const change = (field: keyof Draft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setInvalid(false);
  };

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = tenantScopeSearchSchema.safeParse(draft);
    setFailure(undefined);

    if (!parsed.success) {
      setInvalid(true);
      setResults(undefined);

      return;
    }

    setSearching(true);

    try {
      setResults((await tenantsApi.searchScope(parsed.data)).items);
    } catch (cause) {
      // Only an ApiError is an expected search failure.
      if (!isApiError(cause)) throw cause;
      setResults(undefined);
      setFailure(cause);
    } finally {
      setSearching(false);
    }
  };

  const link = async (tenant: TenantSummary) => {
    const outcome = await command.link(tenant.id, tenant.version);

    if (outcome?.done) {
      close();
      navigate(tenantDetailHref(propertyId, tenant.id));
    }
  };

  const linkError = command.error;
  const stale = linkError?.kind === 'concurrency-conflict';
  const message =
    failure?.kind === 'rate-limited'
      ? t('tenants:tooManySearchesTryLater')
      : failure
        ? failure.title
        : undefined;

  return (
    <FormDialog
      title={t('tenants:linkExistingTenant')}
      description={t('tenants:linkExistingTenantHelp')}
      busy={command.busy}
      close={close}
      className="sm:max-w-xl"
    >
      <div className="min-h-0 space-y-form overflow-y-auto px-card pb-card">
        <form
          role="search"
          aria-label={t('tenants:searchAllTenants')}
          noValidate
          className="grid gap-x-form gap-y-2 sm:grid-cols-2"
          onSubmit={(event) => void search(event)}
        >
          <label className="space-y-1 text-body">
            <span>{t('tenants:fullName')}</span>
            <Input
              autoComplete="off"
              maxLength={200}
              value={draft.fullName}
              onChange={(event) => change('fullName', event.target.value)}
            />
          </label>
          <label className="space-y-1 text-body">
            <span>{t('tenants:phone')}</span>
            <Input
              autoComplete="off"
              type="tel"
              maxLength={50}
              value={draft.phone}
              onChange={(event) => change('phone', event.target.value)}
            />
          </label>
          <label className="space-y-1 text-body sm:col-span-2">
            <span>{t('tenants:documentNumber')}</span>
            <Input
              autoComplete="off"
              maxLength={100}
              value={draft.documentNumber}
              onChange={(event) => change('documentNumber', event.target.value)}
            />
          </label>
          {invalid && (
            <p
              role="alert"
              className="text-metadata text-destructive sm:col-span-2"
            >
              {t('tenants:enterASearchCriterion')}
            </p>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" isLoading={searching} disabled={searching}>
              {t('common:search')}
            </Button>
          </div>
        </form>

        {message && (
          <Alert variant="warning">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}

        {results?.length === 0 && (
          <p className="text-body text-muted-foreground">
            {t('tenants:noTenantFoundInTheScope')}
          </p>
        )}
        {results && results.length > 0 && (
          <ul
            aria-label={t('tenants:searchResults')}
            className="divide-y rounded-md border"
          >
            {results.map((tenant) => (
              <li
                key={tenant.id}
                className="flex min-w-0 items-center justify-between gap-form p-3"
              >
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="block font-medium">{tenant.fullName}</span>
                  <span className="block text-metadata text-muted-foreground">
                    {tenant.phone ?? t('tenants:notProvided')}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={command.busy || stale}
                  aria-label={t('tenants:linkTenantValueToThisProperty', {
                    v0: tenant.fullName,
                  })}
                  onClick={() => void link(tenant)}
                >
                  {t('tenants:link')}
                </Button>
              </li>
            ))}
          </ul>
        )}

        {linkError && (
          <Alert
            variant={linkError.kind === 'forbidden' ? 'destructive' : 'warning'}
          >
            <AlertTitle>{t('tenants:tenantNotLinked')}</AlertTitle>
            <AlertDescription>
              {stale
                ? t('tenants:tenantChangedSearchAgain')
                : linkError.kind === 'lifecycle-conflict'
                  ? t('tenants:tenantAlreadyLinkedHere')
                  : linkError.kind === 'forbidden'
                    ? t('tenants:onlyTheOwnerCanLinkTenants')
                    : t('tenants:reviewTheFormAndTryAgain')}
            </AlertDescription>
          </Alert>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
        </DialogFooter>
      </div>
    </FormDialog>
  );
};
