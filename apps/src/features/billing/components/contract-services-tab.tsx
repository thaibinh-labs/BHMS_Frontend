import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  TableActionButton,
  type DataTableColumn,
} from '@/components/data-display';
import { QueryState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { contractServicesApi, servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  assignmentSetSchema,
  type AssignmentChoice,
  type ResolvedService,
} from '../api/contract-service-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  chargeFlow,
  chargeFlowLabel,
  monthLabel,
  monthOf,
  timingLabel,
} from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import {
  Labelled,
  MonthSelect,
  OptionCards,
  WriteProblem,
} from './billing-fields';
import { ServicePrice } from './service-price';

const shiftMonth = (month: string, delta: number) => {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + number - 1 + delta;

  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

/** A choice is a series of the service, "not charged" or "back to the default". */
type Choice = `series:${string}` | 'not_applicable' | 'default';

const ChangeDialog = ({
  propertyId,
  contractId,
  service,
  month,
  close,
}: {
  propertyId: string;
  contractId: string;
  service: ResolvedService;
  month: string;
  close: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const command = useBillingWriteCommand(propertyId);
  const [startMonth, setStartMonth] = React.useState(month);
  const [choice, setChoice] = React.useState<Choice>();
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<'choice' | 'reason' | 'startMonth', string>>
  >({});
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const series =
    services.data?.find((item) => item.id === service.serviceId)?.series ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!choice) {
      setErrors({ choice: t('billing:chooseAnOption') });

      return;
    }

    const kind: AssignmentChoice = choice.startsWith('series:')
      ? 'series'
      : (choice as AssignmentChoice);
    const input = {
      serviceId: service.serviceId,
      startMonth,
      choice: kind,
      reason,
      seriesId: kind === 'series' ? choice.slice('series:'.length) : null,
    };
    const parsed = assignmentSetSchema.safeParse(input);

    if (!parsed.success) {
      const next: Partial<Record<'choice' | 'reason' | 'startMonth', string>> =
        {};
      for (const issue of parsed.error.issues)
        next[issue.path?.[0] as 'reason' | 'startMonth'] ??=
          formatValidationIssue(issue, t);
      setErrors(next);

      return;
    }

    setErrors({});
    const outcome = await command.exec(() =>
      contractServicesApi.assign(propertyId, contractId, input),
    );
    if (outcome?.result) close();
  };

  return (
    <FormDialog
      title={t('billing:changeServiceOf', { service: service.serviceName })}
      description={t('billing:changeServiceHelp')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <MonthSelect
            label={t('billing:fromMonth')}
            value={startMonth}
            around={month}
            onChange={setStartMonth}
            error={
              errors.startMonth ?? command.error?.fieldErrors.StartMonth?.[0]
            }
          />
          <OptionCards
            legend={t('billing:chargeWith')}
            name="choice"
            columns={1}
            value={choice}
            onChange={setChoice}
            error={errors.choice}
            options={[
              // The default series is reached through "back to the default", which also
              // follows a later change of default; pinning it here would not.
              ...series
                .filter((item) => !item.isDefault)
                .map((item) => ({
                  value: `series:${item.id}` as Choice,
                  label: item.name,
                  help: timingLabel(item.timing, t),
                })),
              {
                value: 'not_applicable' as Choice,
                label: t('billing:doNotCharge'),
                help: t('billing:doNotChargeHelp'),
              },
              {
                value: 'default' as Choice,
                label: t('billing:followDefault', {
                  series: series.find((item) => item.isDefault)?.name ?? '',
                }),
                help: t('billing:backToDefaultHelp'),
              },
            ]}
          />
          <Labelled
            label={t('billing:reason')}
            error={errors.reason ?? command.error?.fieldErrors.Reason?.[0]}
          >
            <Input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </Labelled>
          <WriteProblem
            title={t('billing:changeNotSaved')}
            error={command.error}
            fields={['StartMonth', 'Reason', 'Choice', 'SeriesId']}
          />
        </FormDialogBody>
        <FormDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={command.busy}
            onClick={close}
          >
            {t('common:cancel')}
          </Button>
          <Button
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {t('common:save')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * What a Contract pays for each service in a month, and every change of series it had.
 * A change starts from a month and never edits an earlier one; the server refuses a month
 * whose charges are final.
 */
export const ContractServicesTab = ({
  propertyId,
  contractId,
  editable,
}: {
  propertyId: string;
  contractId: string;
  /** The Contract is not ended or cancelled. */
  editable: boolean;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [month, setMonth] = React.useState(monthOf(businessToday()));
  const [changing, setChanging] = React.useState<ResolvedService>();
  const [history, setHistory] = React.useState(false);
  const canChange = editable && can('billing.manage');

  const query = useQuery({
    queryKey: billingKeys.contractServices(
      actor,
      propertyId,
      contractId,
      month,
    ),
    queryFn: ({ signal }) =>
      contractServicesApi.get(propertyId, contractId, month, signal),
    enabled: can('billing.read'),
  });
  const data = query.data;

  const columns: DataTableColumn<ResolvedService>[] = [
    {
      id: 'service',
      header: t('billing:service'),
      cell: (service) => (
        <div>
          <span className="font-medium">{service.serviceName}</span>
          <p className="text-metadata text-muted-foreground">
            {service.serviceCode}
          </p>
        </div>
      ),
    },
    {
      id: 'series',
      header: t('billing:priceSeries'),
      cell: (service) =>
        service.applies ? (
          <span className="flex flex-wrap items-center gap-2">
            {service.seriesName}
            <Badge
              variant={
                service.source === 'assignment' ? 'information' : 'secondary'
              }
            >
              {service.source === 'assignment'
                ? t('billing:ownSeries')
                : t('billing:defaultSeries')}
            </Badge>
          </span>
        ) : (
          <StatusBadge label={t('billing:notCharged')} />
        ),
    },
    {
      id: 'flow',
      header: t('billing:chargedWhere'),
      cell: (service) => {
        const flow =
          service.applies && service.timing
            ? chargeFlow(service.timing, service.version?.method)
            : undefined;

        return service.timing ? (
          <div className="min-w-0">
            <span>{flow ? chargeFlowLabel(flow, t) : '—'}</span>
            <p className="text-metadata text-muted-foreground">
              {timingLabel(service.timing, t)}
            </p>
          </div>
        ) : (
          '—'
        );
      },
    },
    {
      id: 'price',
      header: t('billing:priceThisMonth'),
      cell: (service) =>
        !service.applies ? (
          '—'
        ) : service.version ? (
          <ServicePrice version={service.version} category={service.category} />
        ) : (
          <StatusBadge label={t('billing:noPriceYet')} tone="warning" />
        ),
    },
  ];

  return (
    <div className="space-y-section">
      <div className="flex flex-wrap items-center gap-toolbar">
        <Button
          variant="outline"
          size="icon"
          aria-label={t('billing:previousMonth')}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>
        <h2 className="text-section-title tabular-nums" aria-live="polite">
          {t('billing:monthIs', { month: monthLabel(month) })}
        </h2>
        <Button
          variant="outline"
          size="icon"
          aria-label={t('billing:nextMonth')}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {data && (
        <DataTable
          label={t('billing:servicesOfContract')}
          data={data.services}
          columns={columns}
          getRowId={(service) => service.serviceId}
          rowActions={
            canChange
              ? (service) => (
                  <TableActionButton
                    icon={Pencil}
                    label={t('billing:changeServiceOf', {
                      service: service.serviceName,
                    })}
                    tooltip={t('billing:change')}
                    onClick={() => setChanging(service)}
                  />
                )
              : undefined
          }
        />
      )}
      {data && data.assignments.length > 0 && (
        <Card className="space-y-form p-card">
          <Button
            variant="link"
            className="h-auto p-0"
            aria-expanded={history}
            onClick={() => setHistory((current) => !current)}
          >
            {t('billing:changeHistory', { count: data.assignments.length })}
          </Button>
          {history && (
            <ul className="space-y-2">
              {[...data.assignments].reverse().map((assignment) => {
                const name =
                  data.services.find(
                    (service) => service.serviceId === assignment.serviceId,
                  )?.serviceName ?? '';

                return (
                  <li
                    key={assignment.id}
                    className="rounded-md border p-3 text-body"
                  >
                    <p className="font-medium">
                      {t('billing:assignmentLine', {
                        service: name,
                        month: monthLabel(assignment.startMonth),
                        choice:
                          assignment.choice === 'series'
                            ? assignment.seriesName ?? ''
                            : assignment.choice === 'not_applicable'
                              ? t('billing:doNotCharge')
                              : t('billing:backToDefault'),
                      })}
                    </p>
                    <p className="text-metadata text-muted-foreground">
                      {assignment.reason} ·{' '}
                      {format.instant(assignment.createdAt)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
      {changing && (
        <ChangeDialog
          propertyId={propertyId}
          contractId={contractId}
          service={changing}
          month={month}
          close={() => setChanging(undefined)}
        />
      )}
    </div>
  );
};
