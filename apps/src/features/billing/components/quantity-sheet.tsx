import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import * as React from 'react';

import { StatusBadge, TableActionButton } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isApiError, type ApiError } from '@/lib/api-error';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm } from '@/lib/unsaved-changes';
import { cn } from '@/utils/cn';

import { chargesApi, servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import type { ChargeLine, PeriodCharges } from '../api/charge-contracts';
import type { Period } from '../api/period-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { quantityRows, type QuantityRow } from '../lib/quantity-rows';
import { useBillingFormat } from '../lib/use-billing-format';

import { UsageDialog } from './charge-dialogs';

/**
 * The month's quantities, such as loads of laundry, typed beside the meter readings so the
 * month's figures are entered in one place. The server takes one quantity per request, so
 * the rows are sent one after another and each failure stays on its row.
 */
export const QuantitySheet = ({
  propertyId,
  period,
  charges,
  canWrite,
}: {
  propertyId: string;
  period: Period;
  charges: PeriodCharges;
  canWrite: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const { actor } = useSession();
  const command = useBillingWriteCommand(propertyId);
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saved, setSaved] = React.useState<number>();
  const [correcting, setCorrecting] = React.useState<QuantityRow>();
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const nameOf = (line: ChargeLine) =>
    services.data?.find((service) => service.id === line.serviceId)?.name ??
    line.serviceCode;

  const rows = quantityRows(charges);
  const writable = (row: QuantityRow) =>
    canWrite && period.status === 'open' && !row.contract.finalized;
  const typed = rows.filter(
    (row) => !row.usage && writable(row) && drafts[row.key]?.trim(),
  );
  useDirtyForm(typed.length > 0, command.busy);

  if (rows.length === 0) return null;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const local: Record<string, string> = {};
    const send = typed.filter((row) => {
      if (/^\d+$/.test(drafts[row.key]!.trim())) return true;
      local[row.key] = t('billing:enterAWholeQuantity');

      return false;
    });
    setErrors(local);
    setSaved(undefined);
    if (!send.length) return;

    const outcome = await command.exec(async () => {
      const failed: Record<string, ApiError> = {};
      const done: string[] = [];

      for (const row of send) {
        try {
          await chargesApi.recordUsage(propertyId, period.id, {
            contractId: row.contract.contractId,
            serviceId: row.line.serviceId,
            quantity: drafts[row.key]!.trim(),
          });
          done.push(row.key);
        } catch (cause) {
          if (!isApiError(cause)) throw cause;
          failed[row.key] = cause;
        }
      }

      return { done, failed };
    });
    if (!outcome?.result) return;
    const { done, failed } = outcome.result;
    setErrors({
      ...local,
      ...Object.fromEntries(
        Object.entries(failed).map(([key, error]) => [
          key,
          error.fieldErrors.Quantity?.[0] ??
            (error.kind === 'duplicate-conflict'
              ? t('billing:quantityAlreadyRecorded')
              : error.detail ?? error.title),
        ]),
      ),
    });
    setDrafts((current) => {
      const next = { ...current };
      for (const key of done) delete next[key];

      return next;
    });
    setSaved(done.length);
  };

  return (
    <div className="space-y-form border-t pt-section">
      <div>
        <h2 className="text-section-title">{t('billing:serviceQuantities')}</h2>
        <p className="text-body text-muted-foreground">
          {t('billing:serviceQuantitiesHelp')}
        </p>
      </div>
      {saved !== undefined && (
        <p
          role="status"
          className={cn(
            'text-body',
            Object.keys(errors).length ? 'text-warning' : 'text-success',
          )}
        >
          {t('billing:quantitiesSaved', { count: saved })}
        </p>
      )}
      <form noValidate onSubmit={(event) => void save(event)}>
        <div
          className="overflow-x-auto rounded-card border"
          role="region"
          aria-label={t('billing:serviceQuantities')}
        >
          <table className="w-full min-w-[44rem] text-body">
            <caption className="sr-only">
              {t('billing:serviceQuantities')}
            </caption>
            <thead className="bg-muted text-left text-metadata uppercase text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2">
                  {t('billing:room')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('billing:service')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('billing:unitPrice')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('billing:quantity')}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t('billing:amount')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('common:status')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const name = nameOf(row.line);
                const draft = drafts[row.key]?.trim() ?? '';
                const price = row.line.unitPrice;
                const amount = row.usage
                  ? row.line.amount
                  : /^\d+$/.test(draft) && price !== null
                    ? String(BigInt(draft) * BigInt(price))
                    : null;
                const errorId = `${row.key}-error`;

                return (
                  <tr key={row.key} className="border-t align-top">
                    <td className="px-3 py-2">
                      <span className="font-medium">
                        {row.contract.roomCode}
                      </span>
                      <p className="text-metadata text-muted-foreground">
                        {row.contract.contractCode}
                      </p>
                    </td>
                    <td className="px-3 py-2">{name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {price === null ? '—' : formatRent(price, language)}
                    </td>
                    <td className="px-3 py-2">
                      {row.usage ? (
                        <div className="flex items-center gap-1">
                          <span className="tabular-nums">
                            {format.reading(row.usage.quantity)}
                          </span>
                          {writable(row) && (
                            <TableActionButton
                              icon={Pencil}
                              label={t('billing:correctQuantityOf', {
                                service: `${name} · ${row.contract.roomCode}`,
                              })}
                              tooltip={t('billing:correctQuantity')}
                              onClick={() => setCorrecting(row)}
                            />
                          )}
                        </div>
                      ) : writable(row) ? (
                        <div className="min-w-28 space-y-1">
                          <Input
                            aria-label={t('billing:quantityFor', {
                              service: name,
                              room: row.contract.roomCode,
                            })}
                            aria-invalid={Boolean(errors[row.key]) || undefined}
                            aria-describedby={
                              errors[row.key] ? errorId : undefined
                            }
                            inputMode="numeric"
                            maxLength={18}
                            className="text-right tabular-nums"
                            value={drafts[row.key] ?? ''}
                            onChange={(event) => {
                              const value = event.target.value;
                              setDrafts((current) => ({
                                ...current,
                                [row.key]: value,
                              }));
                              setErrors((current) => {
                                const next = { ...current };
                                delete next[row.key];

                                return next;
                              });
                            }}
                          />
                          {errors[row.key] && (
                            <p
                              id={errorId}
                              className="text-metadata text-destructive"
                            >
                              {errors[row.key]}
                            </p>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {amount === null ? '—' : formatRent(amount, language)}
                    </td>
                    <td className="px-3 py-2">
                      {row.contract.finalized ? (
                        <StatusBadge label={t('billing:final')} />
                      ) : row.usage ? (
                        <StatusBadge
                          label={t('billing:recorded')}
                          tone="success"
                        />
                      ) : (
                        <StatusBadge
                          label={t('billing:notEntered')}
                          tone="warning"
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {canWrite && period.status === 'open' && (
          <div className="mt-form flex flex-wrap items-center justify-end gap-toolbar">
            <span className="text-body text-muted-foreground">
              {t('billing:quantitiesTyped', { count: typed.length })}
            </span>
            <Button
              type="submit"
              isLoading={command.busy}
              disabled={command.busy || command.forbidden || !typed.length}
            >
              {t('billing:saveQuantities')}
            </Button>
          </div>
        )}
      </form>
      {correcting && (
        <UsageDialog
          propertyId={propertyId}
          period={period}
          contract={correcting.contract}
          line={correcting.line}
          serviceName={nameOf(correcting.line)}
          close={() => setCorrecting(undefined)}
        />
      )}
    </div>
  );
};
