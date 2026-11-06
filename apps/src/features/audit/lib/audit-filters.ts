import { z } from 'zod';

import type { AuditLocation } from '@/config/audit-navigation';
import { auditFiltersSchema, type AuditFilters } from '@/lib/audit-search';
import { getLanguage, translate } from '@/lib/i18n/instance';
import { locales, type Language } from '@/lib/i18n/language';
import type { Translate } from '@/lib/i18n/resources';

export const auditTimezone = 'Asia/Ho_Chi_Minh';

export const auditDate = (value: string, language: Language = getLanguage()) =>
  new Intl.DateTimeFormat(locales[language], {
    timeZone: auditTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));

export const localAuditDate = (value?: string) =>
  value
    ? new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 16)
    : '';

const offsetDate = (value: string) =>
  value ? `${value}${value.length === 16 ? ':00' : ''}+07:00` : undefined;

export type AuditDraft = {
  period: 'recent' | 'month' | 'custom' | 'history';
  from: string;
  until: string;
  actorId: string;
  actorKind: string;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: string;
  reasonCode: string;
  workflowReference: string;
  limit: string;
};

export const auditActorDates = (draft: AuditDraft, now = new Date()) => {
  if (draft.period === 'custom')
    return {
      fromUtc: offsetDate(draft.from) ?? '',
      toUtc: offsetDate(draft.until) ?? '',
    };
  if (draft.period === 'month')
    return {
      fromUtc: new Date(now.getTime() - 30 * 86400000).toISOString(),
      toUtc: now.toISOString(),
    };

  return {};
};

export const auditDraft = (location: AuditLocation): AuditDraft => ({
  period: location.range,
  from: localAuditDate(location.filters.fromUtc),
  until: localAuditDate(location.filters.toUtc),
  actorId: location.filters.actorId ?? '',
  actorKind: location.filters.actorKind ?? '',
  action: location.filters.action ?? '',
  resourceType: location.filters.resourceType ?? '',
  resourceId: location.filters.resourceId ?? '',
  outcome: location.filters.outcome ?? '',
  reasonCode: location.filters.reasonCode ?? '',
  workflowReference: location.filters.workflowReference ?? '',
  limit: String(location.filters.limit ?? 50),
});

export const auditDraftLocation = (
  draft: AuditDraft,
  propertyId: string | null,
  now = new Date(),
  t: Translate = translate,
): AuditLocation => {
  const range = draft.period === 'month' ? 'custom' : draft.period;
  const filters = auditFiltersSchema.parse({
    propertyId: propertyId ?? undefined,
    actorId: draft.actorId.trim() || undefined,
    actorKind: draft.actorKind || undefined,
    action: draft.action,
    resourceType: draft.resourceType,
    resourceId: draft.resourceId.trim() || undefined,
    outcome: draft.outcome || undefined,
    reasonCode: draft.reasonCode,
    workflowReference: draft.workflowReference,
    limit: Number(draft.limit),
    fromUtc:
      draft.period === 'custom'
        ? offsetDate(draft.from)
        : draft.period === 'month'
          ? new Date(now.getTime() - 30 * 86400000).toISOString()
          : undefined,
    toUtc:
      draft.period === 'custom'
        ? offsetDate(draft.until)
        : draft.period === 'month'
          ? now.toISOString()
          : undefined,
  });
  if (range === 'custom' && (!filters.fromUtc || !filters.toUtc))
    throw new z.ZodError([
      {
        code: 'custom',
        path: ['fromUtc'],
        message: t('audit:bothTimeBoundariesAreRequired'),
      },
    ]);
  if (range === 'history' && !filters.resourceId && !filters.workflowReference)
    throw new z.ZodError([
      {
        code: 'custom',
        path: ['resourceId'],
        message: t('audit:selectASpecificResourceOrEnterAWorkflowReferenceTo'),
      },
    ]);

  return { propertyId, filters, range };
};

export const auditEntryFilters = (location: AuditLocation): AuditLocation => ({
  propertyId: location.propertyId,
  range: location.range,
  filters: {
    ...(location.filters.resourceType
      ? { resourceType: location.filters.resourceType }
      : {}),
    ...(location.filters.resourceId
      ? { resourceId: location.filters.resourceId }
      : {}),
    ...(location.filters.workflowReference
      ? { workflowReference: location.filters.workflowReference }
      : {}),
    ...(location.range === 'custom'
      ? { fromUtc: location.filters.fromUtc, toUtc: location.filters.toUtc }
      : {}),
  },
});

export const auditFilterLabels = (
  t: Translate = translate,
): Partial<Record<keyof AuditFilters, string>> => ({
  actorId: t('audit:actor'),
  actorKind: t('audit:actorType'),
  action: t('audit:action'),
  resourceType: t('audit:resourceType'),
  resourceId: t('audit:resourceID'),
  outcome: t('audit:outcome'),
  reasonCode: t('audit:reasonCode'),
  workflowReference: t('audit:workflowReference'),
  fromUtc: t('audit:fromTime'),
  toUtc: t('audit:beforeTime'),
  limit: t('audit:eventsPerPage'),
});
