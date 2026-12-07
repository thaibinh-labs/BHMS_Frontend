import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useFieldArray, useForm, type Path } from 'react-hook-form';
import { useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-display';
import {
  FormActionBar,
  PageSection,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  ChoiceSelect,
  DialogControl,
  DialogField,
  FieldFrame,
  FormProvider,
} from '@/components/ui/form';
import { Input, MoneyInput } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { monthLabel } from '@/lib/business-date';
import { useRHFFormChanges } from '@/lib/form-changes';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  draftSaveSchema,
  manualKindValues,
  maxManualLines,
  type Invoice,
  type InvoiceLine,
  type ManualKind,
} from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import { useInvoiceWriteCommand } from '../hooks/use-invoice-command';
import { lineKindLabel } from '../lib/invoice-labels';
import { invoiceDetailHref, invoicesHref } from '../lib/invoice-links';

type LineValues = {
  kind: ManualKind;
  description: string;
  amount: string;
  reason: string;
};
type DraftValues = {
  dueDate: string;
  note: string;
  lines: LineValues[];
  version: number;
};

const isManual = (line: InvoiceLine) =>
  (manualKindValues as readonly string[]).includes(line.kind);

const formValues = (invoice: Invoice): DraftValues => ({
  dueDate: invoice.dueDate,
  note: invoice.note ?? '',
  lines: invoice.lines.filter(isManual).map((line) => ({
    kind: line.kind as ManualKind,
    description: line.description ?? '',
    // A discount is stored negative; the form always takes a positive amount.
    amount: line.amount.replace('-', ''),
    reason: line.reason ?? '',
  })),
  version: invoice.version,
});

/** `Lines[2].Amount` from the server is `lines.2.amount` in the form. */
const fieldOf = (name: string): Path<DraftValues> | undefined => {
  const line = /^Lines\[(\d+)\]\.(Kind|Description|Amount|Reason)$/.exec(name);
  if (line)
    return `lines.${Number(line[1])}.${line[2]!.toLowerCase()}` as Path<DraftValues>;

  return (
    { DueDate: 'dueDate', Note: 'note' } as Record<string, Path<DraftValues>>
  )[name];
};

const DraftForm = ({
  propertyId,
  invoice,
  reload,
}: {
  propertyId: string;
  invoice: Invoice;
  reload: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = useInvoiceWriteCommand(propertyId);

  const form = useForm<DraftValues>({
    defaultValues: formValues(invoice),
    resolver: localizedResolver(draftSaveSchema, t) as never,
  });
  useLocalizedFormErrors(form, draftSaveSchema);
  const lines = useFieldArray({ control: form.control, name: 'lines' });
  const changes = useRHFFormChanges(form, (values) => values);
  useDirtyForm(changes.changed && command.phase !== 'saved', command.busy);
  const [formErrors, setFormErrors] = React.useState<string[]>([]);

  const back = () => navigate(invoiceDetailHref(propertyId, invoice.id));

  const save = async (values: DraftValues) => {
    setFormErrors([]);
    const outcome = await command.exec('invoice.manage', () =>
      invoicesApi.saveDraft(propertyId, invoice.id, values),
    );

    if (outcome?.result) {
      const go = () =>
        navigate(invoiceDetailHref(propertyId, invoice.id), { replace: true });
      if (guard) guard.approved(go);
      else go();

      return;
    }

    const error = outcome?.error;
    if (!error) return;
    const unmapped: string[] = [];

    for (const [name, messages] of Object.entries(error.fieldErrors)) {
      const path = fieldOf(name);
      if (path) form.setError(path, { type: 'server', message: messages[0] });
      else unmapped.push(...messages);
    }

    setFormErrors(unmapped);
  };

  const generated = invoice.lines.filter((line) => !isManual(line));
  const generatedColumns: DataTableColumn<InvoiceLine>[] = [
    {
      id: 'kind',
      header: t('invoices:lineKind'),
      cell: (line) => lineKindLabel(line.kind, t),
    },
    {
      id: 'description',
      header: t('invoices:description'),
      cell: (line) =>
        `${line.label ?? line.description ?? '—'} · ${monthLabel(line.month)}`,
    },
    {
      id: 'amount',
      header: t('invoices:amount'),
      cell: (line) => (
        <span className="block text-right tabular-nums">
          {formatMoney(line.amount, language)}
        </span>
      ),
    },
  ];

  const error = command.error;
  const stale =
    error?.kind === 'concurrency-conflict' ||
    error?.kind === 'lifecycle-conflict';

  return (
    <FormProvider {...form}>
      <form
        className="space-y-section"
        noValidate
        onSubmit={handleSubmitWithFeedback(form, save, undefined, t)}
      >
        <fieldset
          disabled={command.busy || stale}
          className="min-w-0 space-y-section"
        >
          <PageSection title={t('invoices:generatedLines')}>
            <DataTable
              label={t('invoices:generatedLines')}
              data={generated}
              columns={generatedColumns}
              getRowId={(line) => line.id}
            />
          </PageSection>

          <PageSection
            title={t('invoices:manualLines')}
            description={t('invoices:manualLinesHelp')}
          >
            <div className="space-y-form">
              {lines.fields.map((line, index) => (
                <fieldset
                  key={line.id}
                  aria-label={t('invoices:manualLineNumber', {
                    number: index + 1,
                  })}
                  className="grid gap-form rounded-control border p-4 sm:grid-cols-2"
                >
                  <DialogControl name={`lines.${index}.kind`}>
                    {(field, fieldError) => (
                      <ChoiceSelect
                        label={t('invoices:lineKind')}
                        value={field.value as ManualKind}
                        error={fieldError}
                        onChange={field.onChange}
                        options={manualKindValues.map((kind) => ({
                          value: kind,
                          label: lineKindLabel(kind, t),
                        }))}
                      />
                    )}
                  </DialogControl>
                  <DialogControl name={`lines.${index}.amount`}>
                    {(field, fieldError) => (
                      <FieldFrame
                        label={t('invoices:amount')}
                        error={fieldError}
                      >
                        <MoneyInput
                          maxLength={20}
                          className="min-h-11"
                          value={field.value as string}
                          aria-invalid={Boolean(fieldError) || undefined}
                          onValueChange={field.onChange}
                        />
                      </FieldFrame>
                    )}
                  </DialogControl>
                  <DialogField
                    name={`lines.${index}.description`}
                    label={t('invoices:description')}
                  >
                    {(field) => <Input maxLength={200} {...field} />}
                  </DialogField>
                  <DialogField
                    name={`lines.${index}.reason`}
                    label={t('invoices:reason')}
                  >
                    {(field) => (
                      <Textarea maxLength={500} rows={1} {...field} />
                    )}
                  </DialogField>
                  <div className="sm:col-span-2">
                    <Button
                      action="remove"
                      type="button"
                      onClick={() => lines.remove(index)}
                    >
                      {t('invoices:removeLine')}
                    </Button>
                  </div>
                </fieldset>
              ))}
              {lines.fields.length < maxManualLines && (
                <Button
                  action="add"
                  type="button"
                  onClick={() =>
                    lines.append({
                      kind: 'manual_charge',
                      description: '',
                      amount: '',
                      reason: '',
                    })
                  }
                >
                  {t('invoices:addLine')}
                </Button>
              )}
            </div>
          </PageSection>

          <PageSection title={t('invoices:dueDateAndNote')}>
            <div className="grid gap-form sm:grid-cols-2">
              <DialogControl name="dueDate">
                {(field, fieldError) => (
                  <DatePicker
                    label={t('invoices:dueDate')}
                    name={field.name}
                    value={field.value as string}
                    timeZone="Asia/Ho_Chi_Minh"
                    error={fieldError}
                    onValueChange={field.onChange}
                  />
                )}
              </DialogControl>
              <DialogField name="note" label={t('invoices:noteOptional')}>
                {(field) => <Textarea maxLength={1000} rows={2} {...field} />}
              </DialogField>
            </div>
          </PageSection>
        </fieldset>

        {stale && (
          <Alert variant="warning">
            <AlertTitle>{t('invoices:invoiceChangedTitle')}</AlertTitle>
            <AlertDescription>
              <p>
                {error.kind === 'lifecycle-conflict'
                  ? error.detail ?? error.title
                  : t('invoices:invoiceChangedDescription')}
              </p>
              <Button
                action="reload"
                type="button"
                className="mt-2"
                onClick={reload}
              />
            </AlertDescription>
          </Alert>
        )}
        {formErrors.length > 0 && (
          <Alert variant="destructive">
            <AlertTitle>{t('invoices:draftNotSaved')}</AlertTitle>
            <AlertDescription>
              <ul className="list-disc space-y-1 pl-5">
                {formErrors.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <FormActionBar
          submitLabel={t('invoices:saveDraft')}
          pending={command.busy}
          unchanged={!changes.changed}
          onCancel={back}
        />
      </form>
    </FormProvider>
  );
};

/** The draft's due date, note and manual lines. Generated lines are read-only. */
export const DraftEdit = ({
  propertyId,
  invoiceId,
}: {
  propertyId: string;
  invoiceId: string;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const query = useQuery({
    queryKey: invoiceKeys.invoice(actor, propertyId, invoiceId),
    queryFn: ({ signal }) => invoicesApi.detail(propertyId, invoiceId, signal),
    enabled: can('invoice.read'),
  });
  const invoice = query.isError ? undefined : query.data;
  const detail = invoiceDetailHref(propertyId, invoiceId);

  return (
    <PageShell
      title={t('invoices:editDraft')}
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:invoices'), href: invoicesHref(propertyId) },
        { label: t('invoices:draftInvoice'), href: detail },
        { label: t('invoices:editDraft') },
      ]}
      actions={[backToListAction(detail, t)]}
    >
      {!can('invoice.manage') ? (
        <ForbiddenState />
      ) : (
        <>
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {invoice &&
            (invoice.status === 'draft' ? (
              // A new version remounts the form, so a reload starts from the stored values.
              <DraftForm
                key={invoice.version}
                propertyId={propertyId}
                invoice={invoice}
                reload={() => void query.refetch()}
              />
            ) : (
              <Alert variant="warning">
                <AlertTitle>{t('invoices:onlyDraftsChange')}</AlertTitle>
                <AlertDescription>
                  {t('invoices:onlyDraftsChangeHelp')}
                </AlertDescription>
              </Alert>
            ))}
        </>
      )}
    </PageShell>
  );
};
