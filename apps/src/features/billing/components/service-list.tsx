import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { servicesApi } from '../api/billing';
import {
  chargeTimingValues,
  serviceCategoryValues,
  serviceCreateSchema,
  type ChargeTiming,
  type Service,
  type ServiceCategory,
} from '../api/billing-contracts';
import { billingKeys } from '../api/billing-keys';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import {
  categoryLabel,
  chargeFlow,
  chargeFlowLabel,
  chargeFlowValues,
  monthOf,
  timingHelp,
  timingLabel,
  versionInEffect,
} from '../lib/billing-labels';
import { serviceDetailHref } from '../lib/billing-links';

import { Labelled, OptionCards, WriteProblem } from './billing-fields';
import { BillingViewTabs } from './billing-view-tabs';
import { ServicePrice } from './service-price';

/** Electricity and water are one per Property, so their usual name and code come first. */
const suggested: Partial<Record<ServiceCategory, { code: string }>> = {
  electricity: { code: 'DIEN' },
  water: { code: 'NUOC' },
};

type Field = 'code' | 'name' | 'seriesName';
const serverFields: Record<string, Field> = {
  Code: 'code',
  Name: 'name',
  SeriesName: 'seriesName',
};

const CreateServiceDialog = ({
  propertyId,
  services,
  close,
}: {
  propertyId: string;
  services: readonly Service[];
  close: () => void;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const command = useBillingCreateCommand(propertyId);
  const taken = (category: ServiceCategory) =>
    category !== 'other' &&
    services.some((service) => service.category === category);
  const first = serviceCategoryValues.find((value) => !taken(value)) ?? 'other';
  const [category, setCategory] = React.useState<ServiceCategory>(first);
  const [name, setName] = React.useState(
    first === 'other' ? '' : categoryLabel(first, t),
  );
  const [code, setCode] = React.useState(suggested[first]?.code ?? '');
  const [timing, setTiming] = React.useState<ChargeTiming>('arrears');
  const [seriesName, setSeriesName] = React.useState(
    t('billing:defaultSeriesName'),
  );
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>(
    {},
  );

  const pick = (next: ServiceCategory) => {
    setCategory(next);
    // Fill only what the user has not typed, so a choice never erases their words.
    if (!name || name === categoryLabel(category, t))
      setName(next === 'other' ? '' : categoryLabel(next, t));
    if (!code || code === suggested[category]?.code)
      setCode(suggested[next]?.code ?? '');
  };

  const send = async () => {
    const input = { code, name, category, seriesName, timing };
    const outcome = command.locked
      ? await command.resend<{ serviceId: string }>()
      : await command.create(() => servicesApi.create(propertyId, input));
    if (outcome?.result)
      navigate(serviceDetailHref(propertyId, outcome.result.serviceId));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = serviceCreateSchema.safeParse({
      code,
      name,
      category,
      seriesName,
      timing,
    });

    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues)
        next[issue.path[0] as Field] ??= formatValidationIssue(issue, t);
      setErrors(next);

      return;
    }

    setErrors({});
    void send();
  };

  const server = (field: Field) =>
    Object.entries(serverFields)
      .filter(([, value]) => value === field)
      .map(([key]) => command.error?.fieldErrors[key]?.[0])
      .find(Boolean);

  return (
    <FormDialog
      title={t('billing:addService')}
      busy={command.busy}
      close={close}
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={submit}
      >
        <FormDialogBody>
          <OptionCards
            legend={t('billing:serviceCategory')}
            name="category"
            columns={3}
            value={category}
            onChange={pick}
            options={serviceCategoryValues.map((value) => ({
              value,
              label: categoryLabel(value, t),
              disabledReason: taken(value)
                ? t('billing:propertyAlreadyHasThisService')
                : undefined,
            }))}
          />
          <div className="grid gap-form sm:grid-cols-2">
            <Labelled
              label={t('billing:serviceName')}
              error={errors.name ?? server('name')}
            >
              <Input
                maxLength={100}
                value={name}
                aria-invalid={Boolean(errors.name) || undefined}
                onChange={(event) => setName(event.target.value)}
              />
            </Labelled>
            <Labelled
              label={t('billing:serviceCode')}
              hint={t('billing:serviceCodeHint')}
              error={
                errors.code ??
                server('code') ??
                (command.error?.kind === 'duplicate-conflict'
                  ? t('billing:serviceCodeTaken')
                  : undefined)
              }
            >
              <Input
                maxLength={32}
                value={code}
                aria-invalid={Boolean(errors.code) || undefined}
                onChange={(event) => setCode(event.target.value)}
              />
            </Labelled>
          </div>
          <OptionCards
            legend={t('billing:chargeTiming')}
            name="timing"
            value={timing}
            onChange={setTiming}
            options={chargeTimingValues.map((value) => ({
              value,
              label: timingLabel(value, t),
              help: timingHelp(value, t),
            }))}
          />
          <Labelled
            label={t('billing:seriesName')}
            hint={t('billing:seriesNameHint')}
            error={errors.seriesName ?? server('seriesName')}
          >
            <Input
              maxLength={100}
              value={seriesName}
              aria-invalid={Boolean(errors.seriesName) || undefined}
              onChange={(event) => setSeriesName(event.target.value)}
            />
          </Labelled>
          {command.locked && command.phase === 'uncertain' && (
            <p role="status" className="text-metadata text-warning">
              {t('billing:outcomeUnknownCheckAgain')}
            </p>
          )}
          <WriteProblem
            title={t('billing:serviceNotCreated')}
            error={
              command.error?.kind === 'duplicate-conflict'
                ? undefined
                : command.error
            }
            fields={Object.keys(serverFields)}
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
            {command.phase === 'uncertain'
              ? t('billing:checkAgain')
              : t('billing:addService')}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/**
 * The services of one Property with the price each charges this month. Few rows, so no
 * filter. Creating a service creates its default price series; its first price is added
 * on the detail.
 */
export const ServiceList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [creating, setCreating] = React.useState(false);
  const canManage = can('billing.manage');
  const month = monthOf(businessToday());

  const priceOf = (service: Service) => {
    const series = service.series.find((item) => item.isDefault);

    return { series, version: series && versionInEffect(series, month) };
  };

  const flowOf = (service: Service) => {
    const { series, version } = priceOf(service);

    return series && chargeFlow(series.timing, version?.method);
  };

  // Grouped by where the charge goes, so the month's inputs come first; no price goes last.
  const rank = (service: Service) => {
    const flow = flowOf(service);

    return flow ? chargeFlowValues.indexOf(flow) : chargeFlowValues.length;
  };

  const query = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
    enabled: can('billing.read'),
  });

  const columns: DataTableColumn<Service>[] = [
    {
      id: 'name',
      header: t('billing:service'),
      cell: (service) => (
        <div className="min-w-0">
          <TablePrimaryLink href={serviceDetailHref(propertyId, service.id)}>
            <span className="break-words font-medium">{service.name}</span>
          </TablePrimaryLink>
          <p className="text-metadata text-muted-foreground">{service.code}</p>
        </div>
      ),
    },
    {
      id: 'category',
      header: t('billing:serviceCategory'),
      cell: (service) => categoryLabel(service.category, t),
    },
    {
      id: 'flow',
      header: t('billing:chargedWhere'),
      cell: (service) => {
        const { series } = priceOf(service);
        const flow = flowOf(service);

        return series ? (
          <div className="min-w-0">
            <span>{flow ? chargeFlowLabel(flow, t) : '—'}</span>
            <p className="text-metadata text-muted-foreground">
              {timingLabel(series.timing, t)}
            </p>
          </div>
        ) : (
          '—'
        );
      },
    },
    {
      id: 'price',
      header: t('billing:currentPrice'),
      cell: (service) => {
        const { version } = priceOf(service);

        return version ? (
          <ServicePrice version={version} category={service.category} />
        ) : (
          <StatusBadge label={t('billing:noPriceYet')} tone="warning" />
        );
      },
    },
    {
      id: 'series',
      header: t('billing:priceSeriesCount'),
      cell: (service) => (
        <span className="tabular-nums">{service.series.length}</span>
      ),
    },
  ];

  return (
    <PageShell
      title={t('billing:servicesAndPrices')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:servicesAndPrices') },
      ]}
      actions={
        canManage
          ? [
              {
                id: 'create-service',
                kind: 'command' as const,
                label: t('billing:addService'),
                shortLabel: t('billing:addService'),
                icon: <Plus aria-hidden="true" />,
                priority: 'primary' as const,
                disabledReason: query.data
                  ? undefined
                  : t('billing:waitForTheList'),
                onSelect: () => setCreating(true),
              },
            ]
          : []
      }
    >
      <BillingViewTabs propertyId={propertyId} view="services" />
      <PageContent>
        <QueryList
          query={query}
          items={(data) => [...data].sort((a, b) => rank(a) - rank(b))}
          empty={
            <EmptyState
              title={t('billing:noServicesYet')}
              description={t('billing:noServicesYetHelp')}
              action={
                canManage ? (
                  <Button onClick={() => setCreating(true)}>
                    {t('billing:addService')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items) => (
            <DataTable
              label={t('billing:serviceList')}
              data={items}
              columns={columns}
              getRowId={(service) => service.id}
            />
          )}
        </QueryList>
      </PageContent>
      {creating && query.data && (
        <CreateServiceDialog
          propertyId={propertyId}
          services={query.data}
          close={() => setCreating(false)}
        />
      )}
    </PageShell>
  );
};
