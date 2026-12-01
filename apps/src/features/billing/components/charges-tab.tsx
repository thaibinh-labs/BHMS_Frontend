import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { appHref } from '@/config/paths';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { servicesApi } from '../api/billing';
import type { Service } from '../api/billing-contracts';
import { billingKeys } from '../api/billing-keys';
import type {
  ChargeLine,
  ContractCharges,
  PeriodCharges,
} from '../api/charge-contracts';
import type { Period } from '../api/period-contracts';
import { methodLabel, readingUnit } from '../lib/billing-labels';
import { serviceDetailHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { FinalizeContractDialog, UsageDialog } from './charge-dialogs';
import { CreateMeterDialog } from './meter-dialogs';

type Dialog =
  | { kind: 'usage'; contract: ContractCharges; line: ChargeLine }
  | { kind: 'finalize'; contract: ContractCharges }
  | { kind: 'meter'; contract: ContractCharges };

const Tile = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="min-w-0 rounded-card border p-3">
    <p className="text-metadata text-muted-foreground">{label}</p>
    <p className="text-section-title tabular-nums">{value}</p>
  </div>
);

/** How a line was reached, in the words of its method: "45 kWh × 3.500 ₫". */
const QuantityText = ({
  line,
  service,
}: {
  line: ChargeLine;
  service: Service | undefined;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const money = (value: string | null) =>
    value === null ? '' : formatRent(value, language);

  switch (line.method) {
    case 'metered_room':
      return (
        <>
          {format.reading(line.quantity)}{' '}
          {readingUnit(service?.category === 'water' ? 'water' : 'electricity')}{' '}
          × {money(line.unitPrice)}
        </>
      );
    case 'quantity':
      return (
        <>
          {format.reading(line.quantity)} × {money(line.unitPrice)}
        </>
      );
    case 'fixed_per_room':
      return (
        <>
          {t('billing:daysOfMonth', {
            days: line.chargeableDays,
            month: line.daysInMonth,
          })}{' '}
          × {money(line.fixedAmount)}
        </>
      );
    case 'fixed_per_person':
      return (
        <>
          {t('billing:personDaysOfMonth', {
            days: line.occupantDays,
            month: line.daysInMonth,
          })}{' '}
          × {money(line.fixedAmount)}
        </>
      );
    default:
      return <>{methodLabel(line.method, t)}</>;
  }
};

/**
 * The arrears charges of every Contract of the period, what blocks them and the way out of
 * each block. The server computes every amount; this only shows it and its breakdown.
 */
export const ChargesTab = ({
  propertyId,
  period,
  charges,
  canManage,
  openReadings,
}: {
  propertyId: string;
  period: Period;
  charges: PeriodCharges;
  canManage: boolean;
  /** Switches to the reading sheet filtered to one Room. */
  openReadings: (roomCode: string) => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const { actor } = useSession();
  const [open, setOpen] = React.useState<Set<string>>(new Set());
  const [dialog, setDialog] = React.useState<Dialog>();
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const serviceOf = (serviceId: string) =>
    services.data?.find((service) => service.id === serviceId);
  const writable = canManage && period.status === 'open';

  const blocked = charges.contracts.filter(
    (contract) => contract.blockers.length > 0,
  );
  const finalized = charges.contracts.filter((contract) => contract.finalized);

  const toggle = (contractId: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(contractId)) next.delete(contractId);
      else next.add(contractId);

      return next;
    });

  return (
    <div className="space-y-section">
      <div className="grid gap-form sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          label={t('billing:totalCharges')}
          value={formatRent(charges.total, language)}
        />
        <Tile
          label={t('billing:contractsInPeriod')}
          value={charges.contracts.length}
        />
        <Tile label={t('billing:contractsFinal')} value={finalized.length} />
        <Tile label={t('billing:blockers')} value={charges.blockerCount} />
      </div>
      <p className="text-body text-muted-foreground">
        {t('billing:periodScope')}
      </p>

      {blocked.length > 0 && (
        <Card className="space-y-form p-card">
          <h2 className="text-section-title">{t('billing:whatBlocks')}</h2>
          <ul className="space-y-2" aria-label={t('billing:whatBlocks')}>
            {blocked.flatMap((contract) =>
              contract.blockers.map((blocker) => {
                const service = serviceOf(blocker.serviceId);
                const name = service?.name ?? blocker.serviceCode;

                return (
                  <li
                    key={`${contract.contractId}:${blocker.serviceId}:${blocker.code}`}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border p-3"
                  >
                    <span className="min-w-0 text-body">
                      <span className="font-medium">{contract.roomCode}</span>
                      {' · '}
                      {name}:{' '}
                      {blocker.code === 'missing_reading'
                        ? t('billing:blockerMissingReading')
                        : blocker.code === 'no_meter'
                          ? t('billing:blockerNoMeter')
                          : t('billing:blockerNoVersion')}
                    </span>
                    {blocker.code === 'missing_reading' ? (
                      <Button
                        variant="outline"
                        onClick={() => openReadings(contract.roomCode)}
                      >
                        {t('billing:recordReadings')}
                      </Button>
                    ) : blocker.code === 'no_meter' ? (
                      canManage && (
                        <Button
                          variant="outline"
                          onClick={() => setDialog({ kind: 'meter', contract })}
                        >
                          {t('billing:addMeter')}
                        </Button>
                      )
                    ) : (
                      <Button asChild variant="outline">
                        <Link
                          to={serviceDetailHref(propertyId, blocker.serviceId)}
                        >
                          {t('billing:openPrices')}
                        </Link>
                      </Button>
                    )}
                  </li>
                );
              }),
            )}
          </ul>
        </Card>
      )}

      {charges.contracts.length === 0 ? (
        <p className="text-body text-muted-foreground">
          {t('billing:noContractsInPeriod')}
        </p>
      ) : (
        <ul className="space-y-2" aria-label={t('billing:chargesOfContracts')}>
          {charges.contracts.map((contract) => {
            const expanded = open.has(contract.contractId);
            const panelId = `charges-${contract.contractId}`;

            return (
              <li key={contract.contractId} className="rounded-card border">
                <div className="flex min-w-0 flex-wrap items-center gap-toolbar p-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    aria-label={t('billing:showChargesOf', {
                      contract: contract.contractCode,
                    })}
                    onClick={() => toggle(contract.contractId)}
                  >
                    {expanded ? (
                      <ChevronDown aria-hidden="true" className="size-4" />
                    ) : (
                      <ChevronRight aria-hidden="true" className="size-4" />
                    )}
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {t('billing:roomIs', { room: contract.roomCode })}
                    </p>
                    <Link
                      className="text-metadata text-primary underline-offset-4 hover:underline"
                      to={appHref(
                        'contract',
                        { contractId: contract.contractId },
                        { propertyId },
                      )}
                    >
                      {contract.contractCode}
                    </Link>
                    {contract.actualEndDate && (
                      <span className="text-metadata text-muted-foreground">
                        {' · '}
                        {t('billing:endedOn', {
                          date: format.date(contract.actualEndDate),
                        })}
                      </span>
                    )}
                  </div>
                  <span className="font-medium tabular-nums">
                    {formatRent(contract.total, language)}
                  </span>
                  {contract.finalized ? (
                    <StatusBadge label={t('billing:final')} tone="success" />
                  ) : contract.blockers.length ? (
                    <StatusBadge
                      label={t('billing:blockerCount', {
                        count: contract.blockers.length,
                      })}
                      tone="warning"
                    />
                  ) : (
                    <StatusBadge label={t('billing:notFinal')} />
                  )}
                  {writable &&
                    !contract.finalized &&
                    contract.actualEndDate !== null && (
                      <Button
                        variant="outline"
                        disabled={contract.blockers.length > 0}
                        onClick={() =>
                          setDialog({ kind: 'finalize', contract })
                        }
                      >
                        {t('billing:finalizeContract')}
                      </Button>
                    )}
                </div>
                {expanded && (
                  <div id={panelId} className="overflow-x-auto border-t">
                    <table className="w-full min-w-[40rem] text-body">
                      <caption className="sr-only">
                        {t('billing:chargesOf', {
                          contract: contract.contractCode,
                        })}
                      </caption>
                      <thead className="bg-muted text-left text-metadata uppercase text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-3 py-2">
                            {t('billing:service')}
                          </th>
                          <th scope="col" className="px-3 py-2">
                            {t('billing:calculationMethod')}
                          </th>
                          <th scope="col" className="px-3 py-2">
                            {t('billing:quantityAndPrice')}
                          </th>
                          <th scope="col" className="px-3 py-2 text-right">
                            {t('billing:amount')}
                          </th>
                          <th scope="col" className="px-3 py-2">
                            {t('billing:explanation')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {contract.charges.map((line) => {
                          const service = serviceOf(line.serviceId);
                          const name = service?.name ?? line.serviceCode;
                          const usage = contract.usages.find(
                            (item) => item.serviceId === line.serviceId,
                          );

                          return (
                            <tr
                              key={line.serviceId}
                              className="border-t align-top"
                            >
                              <td className="px-3 py-2">
                                <span className="font-medium">{name}</span>
                                <p className="text-metadata text-muted-foreground">
                                  {line.serviceCode}
                                </p>
                              </td>
                              <td className="px-3 py-2">
                                {methodLabel(line.method, t)}
                              </td>
                              <td className="px-3 py-2 tabular-nums">
                                <QuantityText line={line} service={service} />
                                {line.method === 'quantity' &&
                                  writable &&
                                  !contract.finalized && (
                                    <div>
                                      <Button
                                        variant="link"
                                        className="h-auto p-0"
                                        onClick={() =>
                                          setDialog({
                                            kind: 'usage',
                                            contract,
                                            line,
                                          })
                                        }
                                      >
                                        {usage
                                          ? t('billing:correctQuantityOf', {
                                              service: name,
                                            })
                                          : t('billing:enterQuantityOf', {
                                              service: name,
                                            })}
                                      </Button>
                                    </div>
                                  )}
                              </td>
                              <td className="px-3 py-2 text-right tabular-nums">
                                {formatRent(line.amount, language)}
                              </td>
                              <td className="px-3 py-2 text-metadata">
                                {line.explanation}
                                {line.segments.map((segment) => (
                                  <p
                                    key={segment.toReadingId}
                                    className="text-muted-foreground"
                                  >
                                    {t('billing:segment', {
                                      from: format.reading(segment.fromValue),
                                      to: format.reading(segment.toValue),
                                      units: format.reading(segment.units),
                                    })}
                                  </p>
                                ))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {dialog?.kind === 'usage' && (
        <UsageDialog
          propertyId={propertyId}
          period={period}
          contract={dialog.contract}
          line={dialog.line}
          serviceName={
            serviceOf(dialog.line.serviceId)?.name ?? dialog.line.serviceCode
          }
          close={() => setDialog(undefined)}
        />
      )}
      {dialog?.kind === 'finalize' && (
        <FinalizeContractDialog
          propertyId={propertyId}
          period={period}
          contract={dialog.contract}
          close={() => setDialog(undefined)}
        />
      )}
      {dialog?.kind === 'meter' && (
        <CreateMeterDialog
          propertyId={propertyId}
          room={{ id: dialog.contract.roomId, code: dialog.contract.roomCode }}
          close={() => setDialog(undefined)}
        />
      )}
    </div>
  );
};
