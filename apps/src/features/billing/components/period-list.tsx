import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, CheckCircle2, Circle } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';

import {
  DataTable,
  StatusBadge,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { QueryList, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-icons';
import { Card } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-time-picker';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import { metersApi } from '../api/meters';
import { periodFirstOpenSchema, type Period } from '../api/period-contracts';
import { periodsApi } from '../api/periods';
import { servicesApi } from '../api/services';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import {
  monthEnd,
  monthLabel,
  nextDay,
  periodStatusLabel,
  periodStatusTone,
} from '../lib/billing-labels';
import {
  metersHref,
  periodDetailHref,
  servicesHref,
} from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { WriteProblem } from './billing-fields';
import { BillingControl, BillingForm, useBillingForm } from './billing-form';
import { BillingViewTabs } from './billing-view-tabs';

const pageSize = 12;

/** The month the next period covers: the first one from a chosen date, the rest month by month. */
const nextPeriod = (latest: Period | undefined) => {
  if (!latest) return undefined;
  const startDate = nextDay(latest.endDate);

  return {
    startDate,
    endDate: monthEnd(startDate),
    code: startDate.slice(0, 7),
  };
};

const OpenPeriodDialog = ({
  propertyId,
  next,
  close,
}: {
  propertyId: string;
  /** Undefined for the first period, which takes a start date. */
  next?: { startDate: string; endDate: string; code: string };
  close: () => void;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const navigate = useNavigate();
  const command = useBillingCreateCommand(propertyId);
  const today = businessToday();
  const form = useBillingForm({
    // The first period needs a day that has come; the later ones take no field.
    schema: next ? z.object({}) : periodFirstOpenSchema,
    defaultValues: { startDate: `${today.slice(0, 7)}-01` },
    error: command.error,
    serverFields: { StartDate: 'startDate' },
  });

  const submit = async ({ startDate }: { startDate: string }) => {
    const outcome = command.locked
      ? await command.resend<Period>()
      : await command.create(() =>
          periodsApi.open(propertyId, next ? undefined : startDate),
        );
    if (outcome?.result)
      navigate(periodDetailHref(propertyId, outcome.result.id));
  };

  return (
    <FormDialog
      title={
        next
          ? t('billing:openPeriodOf', { month: monthLabel(next.code) })
          : t('billing:openFirstPeriod')
      }
      busy={command.busy}
      close={close}
      size="sm"
    >
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
            {next ? (
              <p className="text-body">
                {t('billing:openPeriodFromTo', {
                  from: format.date(next.startDate),
                  to: format.date(next.endDate),
                })}
              </p>
            ) : (
              <>
                <BillingControl name="startDate">
                  {(field, error) => (
                    <DatePicker
                      label={t('billing:firstPeriodStart')}
                      name={field.name}
                      value={field.value}
                      max={today}
                      timeZone="Asia/Ho_Chi_Minh"
                      description={t('billing:firstPeriodHelp')}
                      error={error}
                      onValueChange={field.onChange}
                    />
                  )}
                </BillingControl>
              </>
            )}
          </fieldset>
          <WriteProblem
            title={t('billing:periodNotOpened')}
            uncertain={command.phase === 'uncertain'}
            error={command.error}
            fields={['StartDate']}
          />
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
            icon={buttonIcons.confirm}
            type="submit"
            isLoading={command.busy}
            disabled={command.busy || command.forbidden}
          >
            {command.phase === 'uncertain'
              ? t('billing:checkAgain')
              : t('billing:openPeriod')}
          </Button>
        </FormDialogFooter>
      </BillingForm>
    </FormDialog>
  );
};

/** The open period to work on now, with what is left and the one next step. */
const CurrentWorkCard = ({
  propertyId,
  period,
}: {
  propertyId: string;
  period: Period;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const sheet = useQuery({
    queryKey: billingKeys.sheet(actor, propertyId, period.id),
    queryFn: ({ signal }) => periodsApi.sheet(propertyId, period.id, signal),
  });
  const today = businessToday();
  const missing = sheet.data?.missingCount ?? 0;
  const href = periodDetailHref(propertyId, period.id);

  return (
    <Card className="space-y-2 p-card">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-section-title">
          {t('billing:periodOf', { month: monthLabel(period.code) })}
        </h2>
        <StatusBadge
          label={periodStatusLabel(period.status, t)}
          tone={periodStatusTone(period.status)}
        />
      </div>
      <p className="text-body text-muted-foreground">
        {t('billing:readingWindowFromTo', {
          from: format.date(period.readingWindowStart),
          to: format.date(period.readingWindowEnd),
        })}
      </p>
      <QueryState
        pending={sheet.isPending}
        error={sheet.error}
        retry={() => void sheet.refetch()}
        notificationOnly
      />
      {sheet.data && (
        <div className="flex flex-wrap items-center justify-between gap-toolbar">
          <p className="text-body">
            {missing > 0
              ? t('billing:readingsMissing', { count: missing })
              : t('billing:noReadingMissing')}
          </p>
          {today < period.readingWindowStart ? (
            <p className="text-metadata text-muted-foreground">
              {t('billing:readingWindowOpensOn', {
                date: format.date(period.readingWindowStart),
              })}
            </p>
          ) : (
            <Button asChild>
              <Link to={href}>
                {missing > 0
                  ? t('billing:recordReadings')
                  : t('billing:reviewPeriod')}
              </Link>
            </Button>
          )}
        </div>
      )}
    </Card>
  );
};

/** What a Property needs before its first period, each step linked to its view. */
const FirstRunSteps = ({
  propertyId,
  canOpen,
  open,
}: {
  propertyId: string;
  canOpen: boolean;
  open: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const meters = useQuery({
    queryKey: billingKeys.meterSearch(actor, propertyId, {
      criteria: 'any',
      page: 1,
    }),
    queryFn: ({ signal }) =>
      metersApi.search(propertyId, { page: 1, pageSize: 1 }, signal),
  });

  const steps = [
    {
      key: 'services',
      done: (services.data?.length ?? 0) > 0,
      title: t('billing:stepServices'),
      help: t('billing:stepServicesHelp'),
      href: servicesHref(propertyId),
    },
    {
      key: 'meters',
      done: (meters.data?.totalCount ?? 0) > 0,
      title: t('billing:stepMeters'),
      help: t('billing:stepMetersHelp'),
      href: metersHref(propertyId),
    },
  ];

  return (
    <Card className="space-y-form p-card">
      <div className="space-y-1">
        <h2 className="text-section-title">{t('billing:noPeriodsYet')}</h2>
        <p className="text-body text-muted-foreground">
          {t('billing:noPeriodsYetHelp')}
        </p>
      </div>
      <ol className="space-y-2">
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex min-w-0 items-start gap-2 rounded-md border p-3"
          >
            {step.done ? (
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-success"
              />
            ) : (
              <Circle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
            )}
            <div className="min-w-0 flex-1">
              <Link
                className="font-medium text-primary underline-offset-4 hover:underline"
                to={step.href}
              >
                {step.title}
              </Link>
              <p className="text-metadata text-muted-foreground">
                {step.done ? t('billing:stepDone') : step.help}
              </p>
            </div>
          </li>
        ))}
        <li className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border p-3">
          <span className="font-medium">{t('billing:stepFirstPeriod')}</span>
          {canOpen && (
            <Button onClick={open}>{t('billing:openFirstPeriod')}</Button>
          )}
        </li>
      </ol>
    </Card>
  );
};

/**
 * The billing periods of a Property, newest first, with the open one to work on above them.
 * A next period opens only once its first day has come.
 */
export const PeriodList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [params, setParams] = useSearchParams();
  const [opening, setOpening] = React.useState(false);
  const canManage = can('billing.manage');
  const page = Math.max(1, Number(params.get('page')) || 1);

  const query = useQuery({
    queryKey: billingKeys.periods(actor, propertyId, page),
    queryFn: ({ signal }) =>
      periodsApi.list(propertyId, page, pageSize, signal),
    enabled: can('billing.read'),
  });
  const items = query.data?.items ?? [];
  const latest = page === 1 ? items[0] : undefined;
  const next = nextPeriod(latest);
  const today = businessToday();
  const current = [...items]
    .filter((period) => period.status === 'open')
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const first = page === 1 && query.data?.totalCount === 0;

  const openReason = !query.data
    ? t('billing:waitForTheList')
    : next && today < next.startDate
      ? t('billing:nextPeriodOpensOn', { date: format.date(next.startDate) })
      : undefined;

  const columns: DataTableColumn<Period>[] = [
    {
      id: 'code',
      header: t('billing:period'),
      cell: (period) => (
        <TablePrimaryLink href={periodDetailHref(propertyId, period.id)}>
          <span className="font-medium">
            {t('billing:periodOf', { month: monthLabel(period.code) })}
          </span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'dates',
      header: t('billing:dates'),
      cell: (period) =>
        `${format.date(period.startDate)} – ${format.date(period.endDate)}`,
    },
    {
      id: 'window',
      header: t('billing:readingWindow'),
      cell: (period) =>
        `${format.date(period.readingWindowStart)} – ${format.date(period.readingWindowEnd)}`,
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (period) => (
        <StatusBadge
          label={periodStatusLabel(period.status, t)}
          tone={periodStatusTone(period.status)}
        />
      ),
    },
  ];

  return (
    <PageShell
      title={t('billing:periods')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:periods') },
      ]}
      actions={
        canManage && !first
          ? [
              {
                id: 'open-period',
                kind: 'command' as const,
                label: next
                  ? t('billing:openPeriodOf', { month: monthLabel(next.code) })
                  : t('billing:openPeriod'),
                shortLabel: t('billing:openPeriod'),
                icon: <CalendarPlus aria-hidden="true" />,
                priority: 'primary' as const,
                disabledReason: openReason,
                onSelect: () => setOpening(true),
              },
            ]
          : []
      }
    >
      <BillingViewTabs propertyId={propertyId} view="periods" />
      <PageContent>
        {current && (
          <CurrentWorkCard propertyId={propertyId} period={current} />
        )}
        {first ? (
          <FirstRunSteps
            propertyId={propertyId}
            canOpen={canManage}
            open={() => setOpening(true)}
          />
        ) : (
          <QueryList query={query} items={(data) => data.items} empty={null}>
            {(rows, data) => (
              <DataTable
                label={t('billing:periodList')}
                data={rows}
                columns={columns}
                getRowId={(period) => period.id}
                pagination={{
                  page,
                  pageSize,
                  totalRecords: data.totalCount,
                  totalPages: Math.max(
                    1,
                    Math.ceil(data.totalCount / pageSize),
                  ),
                }}
                onPageChange={(next) =>
                  setParams(
                    (copy) => {
                      if (next > 1) copy.set('page', String(next));
                      else copy.delete('page');

                      return copy;
                    },
                    { replace: true },
                  )
                }
              />
            )}
          </QueryList>
        )}
      </PageContent>
      {opening && (
        <OpenPeriodDialog
          propertyId={propertyId}
          next={first ? undefined : next}
          close={() => setOpening(false)}
        />
      )}
    </PageShell>
  );
};
