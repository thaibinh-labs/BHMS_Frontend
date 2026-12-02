import { useQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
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
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { contractServicesApi, servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  assignmentSetSchema,
  type Assignment,
  type AssignmentChoice,
  type ResolvedService,
} from '../api/contract-service-contracts';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import { monthLabel, monthOf, timingLabel } from '../lib/billing-labels';
import { useBillingFormat } from '../lib/use-billing-format';

import {
  ChoiceSelect,
  Labelled,
  fieldIssues,
  MonthSelect,
  WriteProblem,
} from './billing-fields';
import { ServicePrice } from './service-price';

/** What an assignment sets the service to, as the user reads it. */
const choiceLabel = (assignment: Assignment, t: Translate) =>
  assignment.choice === 'series'
    ? assignment.seriesName ?? ''
    : assignment.choice === 'not_applicable'
      ? t('billing:doNotCharge')
      : t('billing:backToDefault');

type Standing = 'current' | 'upcoming' | 'replaced';

/**
 * Where each assignment stands in a month, by the server's rule: per service, the latest start
 * month not after it applies, and of two with the same start month the later one wins.
 */
export const assignmentStanding = (
  assignments: readonly Assignment[],
  month: string,
) => {
  const standing = new Map<string, Standing>();
  const latest = new Map<string, Assignment>();
  const ordered = [...assignments].sort(
    (a, b) =>
      a.startMonth.localeCompare(b.startMonth) ||
      a.createdAt.localeCompare(b.createdAt),
  );

  for (const assignment of ordered) {
    if (assignment.startMonth > month) {
      standing.set(assignment.id, 'upcoming');
      continue;
    }

    const before = latest.get(assignment.serviceId);
    if (before) standing.set(before.id, 'replaced');
    standing.set(assignment.id, 'current');
    latest.set(assignment.serviceId, assignment);
  }

  // A later change for the same start month replaces an upcoming one too.
  for (const [index, assignment] of ordered.entries())
    if (
      ordered
        .slice(index + 1)
        .some(
          (other) =>
            other.serviceId === assignment.serviceId &&
            other.startMonth === assignment.startMonth,
        )
    )
      standing.set(assignment.id, 'replaced');

  return standing;
};

const standingTone = {
  current: 'success',
  upcoming: 'information',
  replaced: 'secondary',
} as const;

const standingLabel = {
  current: (t: Translate) => t('billing:standingCurrent'),
  upcoming: (t: Translate) => t('billing:standingUpcoming'),
  replaced: (t: Translate) => t('billing:standingReplaced'),
};

/** A choice is a series of the service, "not charged" or "back to the default". */
type Choice = `series:${string}` | 'not_applicable' | 'default';

/** What the Contract has now, so the dialog opens on it. */
const currentChoice = (service: ResolvedService): Choice =>
  service.source === 'default'
    ? 'default'
    : service.seriesId
      ? `series:${service.seriesId}`
      : 'not_applicable';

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
  const current = currentChoice(service);
  const [choice, setChoice] = React.useState<Choice>(current);
  const [reason, setReason] = React.useState('');
  const [errors, setErrors] = React.useState<
    Partial<Record<'reason' | 'startMonth', string>>
  >({});
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const series =
    services.data?.find((item) => item.id === service.serviceId)?.series ?? [];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    // Nothing to record when the Contract already has this from this month.
    if (choice === current && startMonth === month) {
      close();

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
      setErrors(fieldIssues<'reason' | 'startMonth'>(parsed.error, t));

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
          <ChoiceSelect
            label={t('billing:chargeWith')}
            value={choice}
            onChange={setChoice}
            options={[
              // The default series is reached through "back to the default", which also
              // follows a later change of default; pinning it here would not.
              ...series
                .filter(
                  (item) => !item.isDefault || `series:${item.id}` === current,
                )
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
 * What a Contract pays for each service now, the changes it has scheduled, and every change
 * of series it had. A change starts from a month and never edits an earlier one; the server
 * refuses a month whose charges are final.
 */
export const ContractServicesTab = ({
  propertyId,
  contractId,
  startDate,
  editable,
}: {
  propertyId: string;
  contractId: string;
  /** A Contract that has not started yet is shown as of its first month. */
  startDate: string;
  /** The Contract is not ended or cancelled. */
  editable: boolean;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const today = monthOf(businessToday());
  const first = monthOf(startDate);
  const month = first > today ? first : today;
  const [changing, setChanging] = React.useState<ResolvedService>();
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
  const standing = assignmentStanding(data?.assignments ?? [], month);
  /** The first scheduled change of a service, if any. */
  const nextChange = (serviceId: string) =>
    data?.assignments
      .filter(
        (assignment) =>
          assignment.serviceId === serviceId &&
          standing.get(assignment.id) === 'upcoming',
      )
      .sort((a, b) => a.startMonth.localeCompare(b.startMonth))[0];
  const serviceName = (serviceId: string) =>
    data?.services.find((service) => service.serviceId === serviceId)
      ?.serviceName ?? '';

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
      cell: (service) => {
        const next = nextChange(service.serviceId);

        return (
          <div className="space-y-1">
            {service.applies ? (
              <span className="flex flex-wrap items-center gap-2">
                {service.seriesName}
                <Badge
                  variant={
                    service.source === 'assignment'
                      ? 'information'
                      : 'secondary'
                  }
                >
                  {service.source === 'assignment'
                    ? t('billing:ownSeries')
                    : t('billing:defaultSeries')}
                </Badge>
              </span>
            ) : (
              <StatusBadge label={t('billing:notCharged')} />
            )}
            {next && (
              <p className="text-metadata text-information">
                {t('billing:nextChange', {
                  month: monthLabel(next.startMonth),
                  choice: choiceLabel(next, t),
                })}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: 'timing',
      header: t('billing:chargeTiming'),
      cell: (service) =>
        service.timing ? timingLabel(service.timing, t) : '—',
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

  const historyColumns: DataTableColumn<Assignment>[] = [
    {
      id: 'from',
      header: t('billing:fromMonth'),
      cell: (assignment) => (
        <span className="tabular-nums">
          {monthLabel(assignment.startMonth)}
        </span>
      ),
    },
    {
      id: 'service',
      header: t('billing:service'),
      cell: (assignment) => serviceName(assignment.serviceId),
    },
    {
      id: 'choice',
      header: t('billing:chargeWith'),
      cell: (assignment) => choiceLabel(assignment, t),
    },
    {
      id: 'reason',
      header: t('billing:reason'),
      cell: (assignment) => assignment.reason,
    },
    {
      id: 'recorded',
      header: t('billing:recordedAt'),
      cell: (assignment) => format.instant(assignment.createdAt),
    },
    {
      id: 'standing',
      header: t('common:status'),
      cell: (assignment) => {
        const value = standing.get(assignment.id) ?? 'replaced';

        return (
          <StatusBadge
            label={standingLabel[value](t)}
            tone={standingTone[value]}
          />
        );
      },
    },
  ];

  return (
    <div className="space-y-section">
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {data && (
        <section className="space-y-form">
          <div>
            <h2 className="text-section-title">
              {t('billing:servicesOfContract')}
            </h2>
            <p className="text-metadata text-muted-foreground">
              {t('billing:asOfMonth', { month: monthLabel(month) })}
            </p>
          </div>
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
        </section>
      )}
      {data && data.assignments.length > 0 && (
        <section className="space-y-form">
          <h2 className="text-section-title">{t('billing:changeHistory')}</h2>
          <DataTable
            label={t('billing:changeHistory')}
            data={[...data.assignments].sort(
              (a, b) =>
                b.startMonth.localeCompare(a.startMonth) ||
                b.createdAt.localeCompare(a.createdAt),
            )}
            columns={historyColumns}
            getRowId={(assignment) => assignment.id}
          />
        </section>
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
