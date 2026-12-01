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
  serviceCategoryValues,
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

/** Electricity and water are one per Property, so their usual name and code come first. */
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
 * A new service with the price it charges from a month on, saved together so the service can
 * be charged at once. Its default price list takes the usual name; another list is added on
 * the detail only when some Contracts pay differently.
 */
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
  const today = monthOf(businessToday());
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

  const pick = (next: ServiceCategory) => {
    setCategory(next);
    // Fill only what the user has not typed, so a choice never erases their words.
    if (!name || name === categoryLabel(category, t))
      setName(next === 'other' ? '' : categoryLabel(next, t));
    if (!code || code === suggested[category]?.code)
      setCode(suggested[next]?.code ?? '');
  };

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
    <FormDialog
      title={t('billing:addService')}
      busy={command.busy}
      close={close}
      size="lg"
    >
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => void submit(event)}
      >
        <FormDialogBody>
          <SegmentedControl
            legend={t('billing:serviceCategory')}
            name="category"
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
          <div className="grid gap-form sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Labelled label={t('billing:serviceName')} error={problem('name')}>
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
            className="sm:max-w-sm"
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
 * filter. Creating a service creates its default price series with its first price.
 */
export const ServiceList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [creating, setCreating] = React.useState(false);
  const canManage = can('billing.manage');
  const month = monthOf(businessToday());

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
      id: 'timing',
      header: t('billing:chargeTiming'),
      cell: (service) => {
        const series = service.series.find((item) => item.isDefault);

        return series ? timingLabel(series.timing, t) : '—';
      },
    },
    {
      id: 'price',
      header: t('billing:currentPrice'),
      cell: (service) => {
        const series = service.series.find((item) => item.isDefault);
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
          items={(data) => data}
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
