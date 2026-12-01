import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TableActionButton,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { servicesApi } from '../api/billing';
import {
  chargeTimingValues,
  methodsFor,
  serviceCreateSchema,
  type CalculationMethod,
  type ChargeTiming,
  type Service,
  type ServiceCategory,
} from '../api/billing-contracts';
import { billingKeys } from '../api/billing-keys';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import {
  categoryLabel,
  monthOf,
  timingHelp,
  timingLabel,
  versionInEffect,
} from '../lib/billing-labels';
import { serviceDetailHref } from '../lib/billing-links';

import { Labelled, PriceFields, WriteProblem } from './billing-fields';
import { BillingViewTabs } from './billing-view-tabs';
import { ServicePrice } from './service-price';

/** Electricity and water are one per Property (DEC-091), so each has its own row. */
const utilities = ['electricity', 'water'] as const;

/** The usual code of a utility, offered when it is set up. */
const suggested: Partial<Record<ServiceCategory, { code: string }>> = {
  electricity: { code: 'DIEN' },
  water: { code: 'NUOC' },
};

type Field = 'code' | 'name' | 'method' | 'price' | 'startMonth';
const serverFields: Record<string, Field> = {
  Code: 'code',
  Name: 'name',
  Method: 'method',
  'InitialPrice.Method': 'method',
  'InitialPrice.UnitPrice': 'price',
  'InitialPrice.StartMonth': 'startMonth',
};

/**
 * A service with the price it charges from a month on, saved together so the service can be
 * charged at once: a utility set up from its row, or another service. Its default price list
 * takes the usual name; another list is added on the detail only when some Contracts pay
 * differently.
 */
const CreateServiceDialog = ({
  propertyId,
  category,
  close,
}: {
  propertyId: string;
  category: ServiceCategory;
  close: () => void;
}) => {
  const t = useTranslate();
  const navigate = useNavigate();
  const command = useBillingCreateCommand(propertyId);
  const today = monthOf(businessToday());
  const [name, setName] = React.useState(
    category === 'other' ? '' : categoryLabel(category, t),
  );
  const [code, setCode] = React.useState(suggested[category]?.code ?? '');
  const title =
    category === 'other'
      ? t('billing:addService')
      : t('billing:setUpServiceOf', { service: categoryLabel(category, t) });
  const [timing, setTiming] = React.useState<ChargeTiming>('arrears');
  const [picked, setPicked] = React.useState<CalculationMethod>();
  const [price, setPrice] = React.useState('');
  const [startMonth, setStartMonth] = React.useState(today);
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>(
    {},
  );

  // A first price that stops the service makes no sense, so that method is not offered.
  const methods = methodsFor(category, timing).filter(
    (method) => method !== 'not_applicable',
  );
  const method = picked && methods.includes(picked) ? picked : methods[0];

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      code,
      name,
      category,
      seriesName: t('billing:defaultSeriesName'),
      timing,
      initialPrice: {
        startMonth,
        method,
        unitPrice: price,
        fixedAmount: price,
      },
    };
    const parsed = serviceCreateSchema.safeParse(input);

    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};

      for (const issue of parsed.error.issues) {
        const [head, nested] = issue.path;
        const field = (
          head === 'initialPrice'
            ? nested === 'unitPrice' || nested === 'fixedAmount'
              ? 'price'
              : nested
            : head
        ) as Field;
        next[field] ??= formatValidationIssue(issue, t);
      }

      setErrors(next);

      return;
    }

    setErrors({});
    const outcome = command.locked
      ? await command.resend<{ serviceId: string }>()
      : await command.create(() => servicesApi.create(propertyId, input));
    if (outcome?.result)
      navigate(serviceDetailHref(propertyId, outcome.result.serviceId));
  };

  const server = (field: Field) =>
    Object.entries(serverFields)
      .filter(([, value]) => value === field)
      .map(([key]) => command.error?.fieldErrors[key]?.[0])
      .find(Boolean);
  const problem = (field: Field) => errors[field] ?? server(field);

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="lg">
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
            <div className="grid gap-form sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Labelled
                label={t('billing:serviceName')}
                error={problem('name')}
              >
                <Input
                  maxLength={100}
                  className="min-h-11"
                  value={name}
                  aria-invalid={Boolean(problem('name')) || undefined}
                  onChange={(event) => setName(event.target.value)}
                />
              </Labelled>
              <Labelled
                label={t('billing:serviceCode')}
                hint={t('billing:serviceCodeHint')}
                error={
                  problem('code') ??
                  (command.error?.kind === 'duplicate-conflict'
                    ? t('billing:serviceCodeTaken')
                    : undefined)
                }
              >
                <Input
                  maxLength={32}
                  className="min-h-11"
                  value={code}
                  aria-invalid={Boolean(problem('code')) || undefined}
                  onChange={(event) => setCode(event.target.value)}
                />
              </Labelled>
            </div>
            <SegmentedControl
              legend={t('billing:chargeTiming')}
              name="timing"
              value={timing}
              onChange={setTiming}
              hint={timingHelp(timing, t)}
              options={chargeTimingValues.map((value) => ({
                value,
                label: timingLabel(value, t),
              }))}
            />
            <section
              className="space-y-form border-t pt-form"
              aria-labelledby="first-price"
            >
              <h3 id="first-price" className="text-body font-medium">
                {t('billing:firstPrice')}
              </h3>
              <PriceFields
                category={category}
                methods={methods}
                method={method}
                onMethod={setPicked}
                price={price}
                onPrice={setPrice}
                startMonth={startMonth}
                onStartMonth={setStartMonth}
                aroundMonth={today}
                errors={{
                  method: problem('method'),
                  price: problem('price'),
                  startMonth: problem('startMonth'),
                }}
              />
            </section>
          </fieldset>
          <WriteProblem
            title={t('billing:serviceNotCreated')}
            uncertain={command.phase === 'uncertain'}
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
            {command.phase === 'uncertain' ? t('billing:checkAgain') : title}
          </Button>
        </FormDialogFooter>
      </form>
    </FormDialog>
  );
};

/** One table row: a service, or a utility the Property has not set up yet. */
type Row = { category: ServiceCategory; service: Service | undefined };

/** Electricity and water first, set up or not, then every other service as listed. */
const rowsOf = (services: readonly Service[]): Row[] => [
  ...utilities.map((category) => ({
    category,
    service: services.find((service) => service.category === category),
  })),
  ...services
    .filter((service) => service.category === 'other')
    .map((service) => ({ category: service.category, service })),
];

/**
 * The services of one Property with the price each charges this month. Electricity and water
 * always have a row, so a missing one is set up from where it shows. Few rows, so no filter.
 */
export const ServiceList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [creating, setCreating] = React.useState<ServiceCategory>();
  const canManage = can('billing.manage');
  const month = monthOf(businessToday());

  const query = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
    enabled: can('billing.read'),
  });
  const none = <span className="text-muted-foreground">—</span>;
  const defaultSeries = (service: Service) =>
    service.series.find((item) => item.isDefault);

  const columns: DataTableColumn<Row>[] = [
    {
      id: 'name',
      header: t('billing:service'),
      cell: ({ category, service }) =>
        service ? (
          <div className="min-w-0">
            <TablePrimaryLink href={serviceDetailHref(propertyId, service.id)}>
              <span className="break-words font-medium">{service.name}</span>
            </TablePrimaryLink>
            <p className="text-metadata text-muted-foreground">
              {service.code}
            </p>
          </div>
        ) : (
          <span className="break-words font-medium text-muted-foreground">
            {categoryLabel(category, t)}
          </span>
        ),
    },
    {
      id: 'category',
      header: t('billing:serviceCategory'),
      cell: ({ category }) => categoryLabel(category, t),
    },
    {
      id: 'timing',
      header: t('billing:chargeTiming'),
      cell: ({ service }) => {
        const series = service && defaultSeries(service);

        return series ? timingLabel(series.timing, t) : none;
      },
    },
    {
      id: 'price',
      header: t('billing:currentPrice'),
      cell: ({ service }) => {
        if (!service)
          return <StatusBadge label={t('billing:notSetUp')} tone="warning" />;
        const series = defaultSeries(service);
        const version = series && versionInEffect(series, month);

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
      cell: ({ service }) =>
        service ? (
          <span className="tabular-nums">{service.series.length}</span>
        ) : (
          none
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
                onSelect: () => setCreating('other'),
              },
            ]
          : []
      }
    >
      <BillingViewTabs propertyId={propertyId} view="services" />
      <PageContent>
        {/* The utility rows are always there, so the list is never empty. */}
        <QueryList query={query} items={rowsOf} empty={null}>
          {(rows) => (
            <DataTable
              label={t('billing:serviceList')}
              data={rows}
              columns={columns}
              getRowId={(row) => row.service?.id ?? row.category}
              rowActions={({ category, service }) => {
                const name = service?.name ?? categoryLabel(category, t);

                if (service)
                  return (
                    <TableDetailLink
                      to={serviceDetailHref(propertyId, service.id)}
                      label={t('billing:viewServiceOf', { service: name })}
                    />
                  );

                return canManage ? (
                  <TableActionButton
                    icon={Plus}
                    label={t('billing:setUpServiceOf', { service: name })}
                    tooltip={t('billing:setUp')}
                    onClick={() => setCreating(category)}
                  />
                ) : null;
              }}
            />
          )}
        </QueryList>
      </PageContent>
      {creating && (
        <CreateServiceDialog
          propertyId={propertyId}
          category={creating}
          close={() => setCreating(undefined)}
        />
      )}
    </PageShell>
  );
};
