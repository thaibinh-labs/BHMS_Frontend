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
    <label htmlFor={`audit-${name}`} className="text-sm font-medium">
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
  options?: { code: string; label: string }[];
  type: 'actions' | 'resourceTypes';
  error?: string;
  unavailable: boolean;
  loading?: boolean;
}) => (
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
        ? 'Gợi ý chưa khả dụng. Tải lại để chọn giá trị khác.'
        : undefined
    }
    options={[
      { value: '', label: 'Tất cả' },
      ...options.map((option) => ({
        value: option.code,
        label: auditLabel({ [type]: options }, type, option.code),
        keywords: [option.code],
      })),
      ...(value && !options.some((option) => option.code === value)
        ? [{ value, label: auditLabel(undefined, type, value) }]
        : []),
    ]}
  />
);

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
  effectiveDates?: { fromUtc: string | null; toUtc: string };
  appliedFilters?: (editResourceId: () => void) => React.ReactNode;
  resourceSelection?: AuditResourceSelection;
}) => {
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
    extra: { maxLength?: number } = {},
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
      aria-label="Bộ lọc nhật ký"
      className="space-y-4 [&_input]:text-base sm:[&_input]:text-sm"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (busy || !dirty) return;

        try {
          const next = auditDraftLocation(draft, location.propertyId);
          setErrors({});
          apply(next);
        } catch (failure) {
          const issues = failure instanceof z.ZodError ? failure.issues : [];
          const mapped: Record<string, string[]> = {};

          for (const issue of issues) {
            const field = String(issue.path[0] ?? 'filters');
            const name =
              field === 'fromUtc'
                ? 'from'
                : field === 'toUtc'
                  ? 'until'
                  : field;
            const message =
              issue.code === 'custom'
                ? issue.message
                : ['actorId', 'resourceId'].includes(field)
                  ? 'Nhập ID UUID hợp lệ.'
                  : ['fromUtc', 'toUtc'].includes(field)
                    ? 'Nhập thời điểm hợp lệ.'
                    : issue.code === 'too_big'
                      ? 'Giá trị vượt quá giới hạn cho phép.'
                      : 'Kiểm tra lại giá trị của trường này.';
            mapped[name] = [...(mapped[name] ?? []), message];
          }

          setErrors(
            Object.keys(mapped).length
              ? mapped
              : { filters: ['Kiểm tra lại bộ lọc.'] },
          );
          setFocusErrors((value) => value + 1);
        }
      }}
    >
      <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Choice
          label="Khoảng thời gian"
          name="period"
          value={draft.period}
          change={(value) => change('period', value as AuditDraft['period'])}
          options={[
            ['recent', '7 ngày gần đây'],
            ['month', '30 ngày gần đây'],
            ['custom', 'Khoảng tùy chọn'],
            ...(draft.resourceId || draft.workflowReference
              ? [['history', 'Toàn bộ lịch sử đã ghi nhận'] as const]
              : []),
          ]}
        />
        <CodeChoice
          name="action"
          type="actions"
          label="Hành động"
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
          label="Kết quả"
          name="outcome"
          value={draft.outcome}
          change={(value) => change('outcome', value)}
          options={[
            ['', 'Tất cả kết quả'],
            ['Succeeded', auditLabel(metadata, 'outcomes', 'Succeeded')],
            ['Denied', auditLabel(metadata, 'outcomes', 'Denied')],
          ]}
          error={error('outcome')}
        />
      </div>
      {draft.period === 'custom' && (
        <fieldset
          aria-label="Khoảng thời gian tùy chọn"
          className="grid gap-3 sm:grid-cols-2"
        >
          <DateTimePicker
            timeZone="Asia/Ho_Chi_Minh"
            label="Từ thời điểm"
            name="from"
            value={draft.from}
            onValueChange={(value) => change('from', value)}
            error={error('from') || error('fromUtc')}
          />
          <DateTimePicker
            timeZone="Asia/Ho_Chi_Minh"
            label="Đến trước thời điểm"
            name="until"
            value={draft.until}
            onValueChange={(value) => change('until', value)}
            error={error('until') || error('toUtc')}
          />
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Giờ Việt Nam (UTC+07:00)
          </p>
        </fieldset>
      )}
      <Card className="min-w-0">
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            'h-auto min-h-11 w-full justify-start whitespace-normal rounded-card bg-muted/40 px-3 py-3 text-left sm:px-4',
          )}
          aria-expanded={advanced}
          aria-controls="audit-advanced-filters"
          id="audit-advanced-toggle"
          onClick={() => setAdvanced((old) => !old)}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
          <span>Bộ lọc nâng cao</span>
          {advancedCount > 0 && (
            <span
              className="rounded-supporting bg-secondary px-2 py-0.5 text-xs"
              aria-label={`${advancedCount} bộ lọc nâng cao đã chọn`}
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
              label="Loại tài nguyên"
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
                    ? auditLabel(metadata, 'resourceTypes', draft.resourceType)
                    : 'Tài nguyên'
                }
                onEdit={editResourceId}
              />
            )}
            <Choice
              label="Loại tác nhân"
              name="actorKind"
              value={draft.actorKind}
              change={(value) => change('actorKind', value)}
              options={[
                ['', 'Tất cả tác nhân'],
                ['User', auditLabel(metadata, 'actorKinds', 'User')],
                ['System', auditLabel(metadata, 'actorKinds', 'System')],
              ]}
              error={error('actorKind')}
            />
            {input('reasonCode', 'Mã lý do')}
            {uuidSchema.safeParse(draft.workflowReference).success &&
            !technical ? (
              <div className="grid content-start gap-2 text-sm">
                <span className="font-medium">Mã luồng</span>
                <span className="text-muted-foreground">Luồng đã chọn</span>
              </div>
            ) : (
              !technical && input('workflowReference', 'Mã luồng')
            )}
            <Choice
              label="Số sự kiện mỗi lượt"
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
                buttonVariants({ variant: 'ghost' }),
                'h-auto min-h-11 w-full justify-start whitespace-normal bg-muted/20 px-3 py-3 text-left sm:px-4',
              )}
              aria-expanded={technical}
              aria-controls="audit-technical-filters"
              id="audit-technical-toggle"
              onClick={() => setTechnical((old) => !old)}
            >
              <Fingerprint aria-hidden="true" className="size-4 shrink-0" />
              <span>Nhập ID chính xác</span>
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
                  {input('resourceId', 'ID tài nguyên', { maxLength: 36 })}
                  <InputField
                    label="ID tác nhân chính xác"
                    name="actorId"
                    maxLength={36}
                    value={draft.actorId}
                    disabled={draft.actorKind === 'System'}
                    onChange={(event) => change('actorId', event.target.value)}
                    error={error('actorId')}
                    className="min-h-11"
                  />
                  {input('workflowReference', 'Mã luồng')}
                </>
              )}
            </div>
          </Card>
        </div>
      </Card>
      {metadataError && (
        <div className="flex flex-wrap items-center gap-2 text-sm" role="alert">
          <p>
            Chưa tải được gợi ý. Tải lại để chọn hành động và loại tài nguyên.
          </p>
          <Button
            type="button"
            variant="outline"
            icon={<RefreshCw aria-hidden="true" className="size-4" />}
            onClick={retryMetadata}
            className="min-h-11"
          >
            Tải lại gợi ý
          </Button>
        </div>
      )}
      {error('filters') && <p role="alert">{error('filters')}</p>}
      {appliedFilters?.(editResourceId)}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p role="status" className="text-sm text-muted-foreground">
          {dirty ? 'Có thay đổi chưa áp dụng' : ''}
        </p>
        <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 sm:flex sm:w-auto">
          <Button
            type="submit"
            className="min-h-11"
            icon={<Filter aria-hidden="true" className="size-4" />}
            isLoading={busy}
            disabled={!dirty}
          >
            Áp dụng bộ lọc
          </Button>
          <Button
            type="button"
            variant="outline"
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
            Xóa bộ lọc
          </Button>
        </div>
      </div>
    </form>
  );
};
