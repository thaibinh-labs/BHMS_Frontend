import {
  ChevronDown,
  Filter,
  FilterX,
  Fingerprint,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import * as React from 'react';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { AuditLocation } from '@/config/audit-navigation';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { businessTimeZone } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { cn } from '@/utils/cn';

import type { AuditActor, AuditFilterOptions } from '../api/audit-contracts';
import {
  auditDraft,
  auditDraftLocation,
  auditActorDates,
  auditEntryFilters,
  type AuditDraft,
} from '../lib/audit-filters';
import { auditLabel } from '../lib/audit-presentation';
import type { AuditResourceSelection } from '../lib/audit-resource-selection';

import { AuditActorPicker } from './audit-actor-picker';
import { AuditResourceIdentity } from './audit-resource-identity';

const mapAuditFilterErrors = (
  issues: z.ZodIssue[],
  t: Translate,
): Record<string, string[]> => {
  const mapped: Record<string, string[]> = {};

  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'filters');
    const name =
      field === 'fromUtc' ? 'from' : field === 'toUtc' ? 'until' : field;
    let message: string;

    if (issue.code === 'custom') {
      message = issue.message;
    } else if (['actorId', 'resourceId'].includes(field)) {
      message = t('audit:enterAValidUUID');
    } else if (['fromUtc', 'toUtc'].includes(field)) {
      message = t('audit:enterAValidTime');
    } else if (issue.code === 'too_big') {
      message = t('audit:theValueExceedsTheAllowedLimit');
    } else {
      message = t('audit:checkThisFieldSValue');
    }

    mapped[name] = [...(mapped[name] ?? []), message];
  }

  return Object.keys(mapped).length
    ? mapped
    : { filters: [t('audit:checkTheFilters')] };
};

const Choice = ({
  label,
  name,
  value,
  change,
  options,
  error,
}: {
  label: string;
  name: string;
  value: string;
  change: (value: string) => void;
  options: readonly (readonly [string, string])[];
  error?: string;
}) => (
  <div className="grid min-w-0 content-start gap-2">
    <label htmlFor={`audit-${name}`} className="text-body font-medium">
      {label}
    </label>
    <Select
      value={value || '__all'}
      onValueChange={(next) => change(next === '__all' ? '' : next)}
    >
      <SelectTrigger
        id={`audit-${name}`}
        className="min-h-11"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `audit-${name}-error` : undefined}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([key, text]) => (
          <SelectItem key={key || '__all'} value={key || '__all'}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    <FieldError id={`audit-${name}-error`} message={error} />
  </div>
);

const CodeChoice = ({
  label,
  name,
  value,
  change,
  options = [],
  type,
  error,
  unavailable,
  loading,
}: {
  label: string;
  name: string;
  value: string;
  change: (value: string) => void;
  options?: {
    code: string;
    label: string;
  }[];
  type: 'actions' | 'resourceTypes';
  error?: string;
  unavailable: boolean;
  loading?: boolean;
}) => {
  const t = useTranslate();

  return (
    <SearchableSelect
      id={`audit-${name}`}
      mode="single"
      label={label}
      value={value || ''}
      onValueChange={(next) => change(next ?? '')}
      error={error}
      loading={loading}
      helperText={
        unavailable
          ? t('audit:suggestionsUnavailableReloadToSelectAnotherValue')
          : undefined
      }
      options={[
        { value: '', label: t('common:all') },
        ...options.map((option) => ({
          value: option.code,
          label: auditLabel({ [type]: options }, type, option.code, t),
          keywords: [option.code],
        })),
        ...(value && !options.some((option) => option.code === value)
          ? [{ value, label: auditLabel(undefined, type, value, t) }]
          : []),
      ]}
    />
  );
};

export const AuditFilters = ({
  location,
  apply,
  reset,
  resetBaseline,
  metadata,
  metadataError,
  metadataLoading,
  retryMetadata,
  busy,
  serverErrors,
  actorNames,
  rememberActor,
  deny,
  effectiveDates,
  appliedFilters,
  resourceSelection,
}: {
  location: AuditLocation;
  apply: (location: AuditLocation) => void;
  reset: () => AuditLocation;
  resetBaseline?: AuditLocation;
  metadata?: AuditFilterOptions;
  metadataError: boolean;
  metadataLoading: boolean;
  retryMetadata: () => void;
  busy: boolean;
  serverErrors: Record<string, string[]>;
  actorNames: Record<string, string>;
  rememberActor: (actor: AuditActor) => void;
  deny: (error: ApiError) => void;
  effectiveDates?: {
    fromUtc: string | null;
    toUtc: string;
  };
  appliedFilters?: (editResourceId: () => void) => React.ReactNode;
  resourceSelection?: AuditResourceSelection;
}) => {
  const t = useTranslate();

  const [draft, setDraft] = React.useState(() => auditDraft(location));
  const [errors, setErrors] = React.useState<Record<string, string[]>>({});
  const [advanced, setAdvanced] = React.useState(false);
  const [technical, setTechnical] = React.useState(false);
  const [ignoreServerErrors, setIgnoreServerErrors] = React.useState(false);
  const [focusErrors, setFocusErrors] = React.useState(0);
  const [focusResourceId, setFocusResourceId] = React.useState(0);
  const form = React.useRef<HTMLFormElement>(null);

  const editResourceId = () => {
    setAdvanced(true);
    setTechnical(true);
    setFocusResourceId((value) => value + 1);
  };

  React.useEffect(() => {
    if (focusResourceId)
      form.current
        ?.querySelector<HTMLInputElement>('input[name="resourceId"]')
        ?.focus();
  }, [focusResourceId]);

  const selectedResource =
    resourceSelection?.type === draft.resourceType &&
    resourceSelection.id === draft.resourceId
      ? resourceSelection
      : { type: draft.resourceType, id: draft.resourceId, currentLabel: null };
  const combined = { ...(ignoreServerErrors ? {} : serverErrors), ...errors };

  React.useEffect(() => {
    setIgnoreServerErrors(false);
  }, [serverErrors]);

  const technicalError = ['actorId', 'resourceId'].some(
    (key) => combined[key]?.length,
  );
  const baseline = auditDraft(location);
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  const resetDraft = auditDraft(resetBaseline ?? auditEntryFilters(location));
  const canReset =
    JSON.stringify(draft) !== JSON.stringify(resetDraft) ||
    JSON.stringify(baseline) !== JSON.stringify(resetDraft) ||
    Object.keys(combined).length > 0;
  const advancedCount = [
    Boolean(draft.resourceType),
    Boolean(draft.resourceId),
    Boolean(draft.actorKind && !(draft.actorKind === 'User' && draft.actorId)),
    Boolean(draft.reasonCode),
    Boolean(draft.workflowReference),
    draft.limit !== '50',
  ].filter(Boolean).length;
  const advancedError = [
    'resourceType',
    'resourceId',
    'actorKind',
    'actorId',
    'reasonCode',
    'workflowReference',
    'limit',
  ].some((key) => combined[key]?.length);

  React.useEffect(() => {
    if (advancedError) setAdvanced(true);
    if (technicalError) setTechnical(true);
  }, [advancedError, technicalError]);

  React.useEffect(() => {
    if (focusErrors || Object.keys(serverErrors).length)
      form.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [focusErrors, serverErrors, advanced, technical]);

  const change = <K extends keyof AuditDraft>(
    field: K,
    value: AuditDraft[K],
  ) => {
    setDraft((old) => ({
      ...old,
      [field]: value,
      ...(field === 'actorKind' && value === 'System' ? { actorId: '' } : {}),
    }));
    setErrors({});
  };

  const error = (name: string) => combined[name]?.join(' ');

  const input = (
    name: keyof AuditDraft,
    label: string,
    extra: {
      maxLength?: number;
    } = {},
  ) => (
    <InputField
      key={name}
      label={label}
      name={name}
      value={draft[name]}
      onChange={(event) => change(name, event.target.value)}
      error={error(name)}
      maxLength={128}
      className="min-h-11"
      {...extra}
    />
  );

  const dates =
    draft.period === 'recent' &&
    location.range === 'recent' &&
    effectiveDates?.fromUtc
      ? { fromUtc: effectiveDates.fromUtc, toUtc: effectiveDates.toUtc }
      : auditActorDates(draft);

  return (
    <form
      ref={form}
      aria-label={t('audit:auditFilters')}
      className="space-y-4 [&_input]:text-base sm:[&_input]:text-sm"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || !dirty) return;

        try {
          const next = auditDraftLocation(
            draft,
            location.propertyId,
            undefined,
            t,
          );
          setErrors({});
          apply(next);
        } catch (failure) {
          const issues = failure instanceof z.ZodError ? failure.issues : [];
          setErrors(mapAuditFilterErrors(issues, t));
          setFocusErrors((value) => value + 1);
        }
      }}
    >
      <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Choice
          label={t('audit:timeRange')}
          name="period"
          value={draft.period}
          change={(value) => change('period', value as AuditDraft['period'])}
          options={[
            ['recent', t('audit:last7Days')],
            ['month', t('audit:last30Days')],
            ['custom', t('audit:customRange')],
            ...(draft.resourceId || draft.workflowReference
              ? [['history', t('audit:allRecordedHistory')] as const]
              : []),
          ]}
        />
        <CodeChoice
          name="action"
          type="actions"
          label={t('audit:action')}
          value={draft.action}
          change={(value) => change('action', value)}
          options={metadata?.actions}
          error={error('action')}
          unavailable={metadataError}
          loading={metadataLoading}
        />
        <AuditActorPicker
          propertyId={location.propertyId}
          dates={dates}
          selected={draft.actorId}
          name={actorNames[draft.actorId]}
          choose={(actor) => {
            rememberActor(actor);
            change('actorId', actor.id);
            change('actorKind', 'User');
          }}
          deny={deny}
          disabled={draft.actorKind === 'System'}
        />
        <Choice
          label={t('audit:outcome')}
          name="outcome"
          value={draft.outcome}
          change={(value) => change('outcome', value)}
          options={[
            ['', t('audit:allOutcomes')],
            ['Succeeded', auditLabel(metadata, 'outcomes', 'Succeeded', t)],
            ['Denied', auditLabel(metadata, 'outcomes', 'Denied', t)],
          ]}
          error={error('outcome')}
        />
      </div>
      {draft.period === 'custom' && (
        <fieldset
          aria-label={t('audit:customTimeRange')}
          className="grid gap-3 sm:grid-cols-2"
        >
          <DateTimePicker
            timeZone={businessTimeZone}
            label={t('audit:fromTime')}
            name="from"
            value={draft.from}
            onValueChange={(value) => change('from', value)}
            error={error('from') || error('fromUtc')}
          />
          <DateTimePicker
            timeZone={businessTimeZone}
            label={t('audit:beforeTime')}
            name="until"
            value={draft.until}
            onValueChange={(value) => change('until', value)}
            error={error('until') || error('toUtc')}
          />
          <p className="text-sm text-muted-foreground sm:col-span-2">
            {t('audit:vietnamTimeUTC0700')}
          </p>
        </fieldset>
      )}
      <Card className="min-w-0">
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: 'tertiary' }),
            'h-auto min-h-11 w-full justify-start whitespace-normal rounded-card bg-muted/40 px-3 py-3 text-left sm:px-4',
          )}
          aria-expanded={advanced}
          aria-controls="audit-advanced-filters"
          id="audit-advanced-toggle"
          onClick={() => setAdvanced((old) => !old)}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
          <span>{t('audit:advancedFilters')}</span>
          {advancedCount > 0 && (
            <span
              className="rounded-supporting bg-secondary px-2 py-0.5 text-xs"
              aria-label={t('audit:valueAdvancedFiltersSelected', {
                count: advancedCount,
              })}
            >
              {advancedCount}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className={`ml-auto size-4 shrink-0 motion-safe:transition-transform ${advanced ? 'rotate-180' : ''}`}
          />
        </button>
        <div
          id="audit-advanced-filters"
          role="region"
          aria-labelledby="audit-advanced-toggle"
          hidden={!advanced}
          className="space-y-4 border-t p-3 sm:p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <CodeChoice
              name="resourceType"
              type="resourceTypes"
              label={t('audit:resourceType')}
              value={draft.resourceType}
              change={(value) => change('resourceType', value)}
              options={metadata?.resourceTypes}
              error={error('resourceType')}
              unavailable={metadataError}
              loading={metadataLoading}
            />
            {draft.resourceId && (
              <AuditResourceIdentity
                key={`${draft.resourceType}:${draft.resourceId}`}
                selection={selectedResource}
                typeLabel={
                  draft.resourceType
                    ? auditLabel(
                        metadata,
                        'resourceTypes',
                        draft.resourceType,
                        t,
                      )
                    : t('audit:resource')
                }
                onEdit={editResourceId}
              />
            )}
            <Choice
              label={t('audit:actorType')}
              name="actorKind"
              value={draft.actorKind}
              change={(value) => change('actorKind', value)}
              options={[
                ['', t('audit:allActors')],
                ['User', auditLabel(metadata, 'actorKinds', 'User', t)],
                ['System', auditLabel(metadata, 'actorKinds', 'System', t)],
              ]}
              error={error('actorKind')}
            />
            {input('reasonCode', t('audit:reasonCode'))}
            {uuidSchema.safeParse(draft.workflowReference).success &&
            !technical ? (
              <div className="grid content-start gap-2 text-sm">
                <span className="font-medium">
                  {t('audit:workflowReference')}
                </span>
                <span className="text-muted-foreground">
                  {t('audit:selectedWorkflow')}
                </span>
              </div>
            ) : (
              !technical &&
              input('workflowReference', t('audit:workflowReference'))
            )}
            <Choice
              label={t('audit:eventsPerPage')}
              name="limit"
              value={draft.limit}
              change={(value) => change('limit', value)}
              options={[
                ...(!['25', '50', '100'].includes(draft.limit)
                  ? [[draft.limit, draft.limit] as const]
                  : []),
                ['25', '25'],
                ['50', '50'],
                ['100', '100'],
              ]}
              error={error('limit')}
            />
          </div>
          <Card className="min-w-0 rounded-control">
            <button
              type="button"
              className={cn(
                buttonVariants({ variant: 'tertiary' }),
                'h-auto min-h-11 w-full justify-start whitespace-normal bg-muted/20 px-3 py-3 text-left sm:px-4',
              )}
              aria-expanded={technical}
              aria-controls="audit-technical-filters"
              id="audit-technical-toggle"
              onClick={() => setTechnical((old) => !old)}
            >
              <Fingerprint aria-hidden="true" className="size-4 shrink-0" />
              <span>{t('audit:enterExactID')}</span>
              <ChevronDown
                aria-hidden="true"
                className={`ml-auto size-4 shrink-0 motion-safe:transition-transform ${technical ? 'rotate-180' : ''}`}
              />
            </button>
            <div
              id="audit-technical-filters"
              role="region"
              aria-labelledby="audit-technical-toggle"
              hidden={!technical}
              className={
                technical
                  ? 'grid gap-3 border-t p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3'
                  : 'hidden'
              }
            >
              {technical && (
                <>
                  {input('resourceId', t('audit:resourceID'), {
                    maxLength: 36,
                  })}
                  <InputField
                    label={t('audit:exactActorID')}
                    name="actorId"
                    maxLength={36}
                    value={draft.actorId}
                    disabled={draft.actorKind === 'System'}
                    onChange={(event) => change('actorId', event.target.value)}
                    error={error('actorId')}
                    className="min-h-11"
                  />
                  {input('workflowReference', t('audit:workflowReference'))}
                </>
              )}
            </div>
          </Card>
        </div>
      </Card>
      {metadataError && (
        <Alert
          variant="destructive"
          size="compact"
          className="flex flex-wrap items-center gap-2"
        >
          <p>
            {t('audit:suggestionsCouldNotBeLoadedReloadToSelectActionsAnd')}
          </p>
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw aria-hidden="true" className="size-4" />}
            onClick={retryMetadata}
            className="min-h-11"
          >
            {t('audit:reloadSuggestions')}
          </Button>
        </Alert>
      )}
      <FieldError message={error('filters')} />
      {appliedFilters?.(editResourceId)}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p role="status" className="text-sm text-muted-foreground">
          {dirty ? t('audit:unappliedChanges') : ''}
        </p>
        <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 sm:flex sm:w-auto">
          <Button
            type="submit"
            className="min-h-11"
            icon={<Filter aria-hidden="true" className="size-4" />}
            isLoading={busy}
            disabled={!dirty}
          >
            {t('audit:applyFilters')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="min-h-11"
            icon={<FilterX className="size-4" aria-hidden="true" />}
            onClick={() => {
              setDraft(auditDraft(reset()));
              setErrors({});
              setIgnoreServerErrors(true);
              setTechnical(false);
            }}
            disabled={busy || !canReset}
          >
            {t('common:clearFilters2')}
          </Button>
        </div>
      </div>
    </form>
  );
};
