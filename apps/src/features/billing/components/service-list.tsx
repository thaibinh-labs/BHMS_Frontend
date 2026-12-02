import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import type { Path } from 'react-hook-form';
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
import { buttonIcons } from '@/components/ui/button/button-icons';
import { FormDialogBody, FormDialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import {
  chargeTimingValues,
  methodsFor,
  serviceCreateSchema,
  type CalculationMethod,
  type ChargeTiming,
  type Service,
  type ServiceCategory,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingCreateCommand } from '../hooks/use-billing-command';
import {
  categoryLabel,
  monthOf,
  timingHelp,
  timingLabel,
  versionInEffect,
} from '../lib/billing-labels';
import { serviceDetailHref } from '../lib/billing-links';

import { PriceFields, WriteProblem } from './billing-fields';
import {
  BillingControl,
  BillingField,
  BillingForm,
  useBillingForm,
} from './billing-form';
import { BillingViewTabs } from './billing-view-tabs';
import { ServicePrice } from './service-price';

/** Electricity and water are one per Property, so each has its own row. */
const utilities = ['electricity', 'water'] as const;

/** The usual code of a utility, offered when it is set up. */
const suggested: Partial<Record<ServiceCategory, { code: string }>> = {
  electricity: { code: 'DIEN' },
  water: { code: 'NUOC' },
};

type CreateValues = {
  code: string;
  name: string;
  category: ServiceCategory;
  seriesName: string;
  timing: ChargeTiming;
  initialPrice: {
    startMonth: string;
    method: CalculationMethod;
    unitPrice: string;
    fixedAmount: string;
  };
};

const serverFields: Record<string, Path<CreateValues>> = {
  Code: 'code',
  Name: 'name',
  'InitialPrice.Method': 'initialPrice.method',
  'InitialPrice.UnitPrice': 'initialPrice.unitPrice',
  'InitialPrice.StartMonth': 'initialPrice.startMonth',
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
  const title =
    category === 'other'
      ? t('billing:addService')
      : t('billing:setUpServiceOf', { service: categoryLabel(category, t) });
  const form = useBillingForm<CreateValues>({
    schema: serviceCreateSchema,
    defaultValues: {
      code: suggested[category]?.code ?? '',
      name: category === 'other' ? '' : categoryLabel(category, t),
      category,
      seriesName: t('billing:defaultSeriesName'),
      timing: 'arrears',
      initialPrice: {
        startMonth: today,
        method: methodsFor(category, 'arrears').filter(
          (candidate) => candidate !== 'not_applicable',
        )[0],
        unitPrice: '',
        fixedAmount: '',
      },
    },
    error: command.error,
    serverFields,
    duplicate: { path: 'code', message: t('billing:serviceCodeTaken') },
  });
  const { timing, initialPrice } = form.watch();
  const errors = form.formState.errors.initialPrice;

  // A first price that stops the service makes no sense, so that method is not offered.
  const methods = methodsFor(category, timing).filter(
    (candidate) => candidate !== 'not_applicable',
  );
  // A timing that does not offer the picked method falls back to the first one it does.
  const method = methods.includes(initialPrice.method)
    ? initialPrice.method
    : methods[0];

  const submit = async (input: CreateValues) => {
    const sent = { ...input, initialPrice: { ...input.initialPrice, method } };
    const outcome = command.locked
      ? await command.resend<{ serviceId: string }>()
      : await command.create(() => servicesApi.create(propertyId, sent));
    if (outcome?.result)
      navigate(serviceDetailHref(propertyId, outcome.result.serviceId));
  };

  return (
    <FormDialog title={title} busy={command.busy} close={close} size="lg">
      <BillingForm form={form} onSubmit={submit}>
        <FormDialogBody>
          {/* Locked while a resend of the same request is pending. */}
          <fieldset disabled={command.locked} className="contents">
            <div className="grid gap-form sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <BillingField name="name" label={t('billing:serviceName')}>
                {(field) => (
                  <Input maxLength={100} className="min-h-11" {...field} />
                )}
              </BillingField>
              <BillingField
                name="code"
                label={t('billing:serviceCode')}
                hint={t('billing:serviceCodeHint')}
              >
                {(field) => (
                  <Input maxLength={32} className="min-h-11" {...field} />
                )}
              </BillingField>
            </div>
            <BillingControl name="timing">
              {(field, error) => (
                <SegmentedControl
                  legend={t('billing:chargeTiming')}
                  name="timing"
                  value={field.value}
                  onChange={field.onChange}
                  error={error}
                  hint={timingHelp(field.value, t)}
                  options={chargeTimingValues.map((value) => ({
                    value,
                    label: timingLabel(value, t),
                  }))}
                />
              )}
            </BillingControl>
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
                onMethod={(next) => form.setValue('initialPrice.method', next)}
                price={initialPrice.unitPrice}
                onPrice={(next) => {
                  form.setValue('initialPrice.unitPrice', next);
                  form.setValue('initialPrice.fixedAmount', next);
                }}
                startMonth={initialPrice.startMonth}
                onStartMonth={(next) =>
                  form.setValue('initialPrice.startMonth', next)
                }
                aroundMonth={today}
                errors={{
                  method: errors?.method?.message,
                  price:
                    errors?.unitPrice?.message ?? errors?.fixedAmount?.message,
                  startMonth: errors?.startMonth?.message,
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
            {command.phase === 'uncertain' ? t('billing:checkAgain') : title}
          </Button>
        </FormDialogFooter>
      </BillingForm>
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
