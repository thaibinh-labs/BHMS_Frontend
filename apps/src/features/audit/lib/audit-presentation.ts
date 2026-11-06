import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type {
  AuditChange,
  AuditFilterOptions,
  AuditSummary,
} from '../api/audit-contracts';

import { auditChangeMessages, auditMessages } from './audit-messages';

const message = (messages: Readonly<Record<string, string>>, code: string) =>
  Object.hasOwn(messages, code) ? messages[code] : undefined;

export const auditLabel = (
  metadata: Partial<AuditFilterOptions> | undefined,
  type: keyof AuditFilterOptions,
  code: string,
  t: Translate = translate,
) => {
  const label =
    message(auditMessages(t)[type], code) ??
    metadata?.[type]?.find((option) => option.code === code)?.label;

  return label?.trim() ? label : code;
};

export const auditActorLabel = (
  event: AuditSummary,
  t: Translate = translate,
) => {
  if (event.actor.kind === 'System') return t('audit:system');
  if (
    event.actor.kind === 'User' &&
    event.actor.id &&
    event.actor.currentDisplayName?.trim()
  )
    return event.actor.currentDisplayName;

  return event.actor.id
    ? `ID: ${event.actor.id}`
    : t('audit:actorIDNotRecorded');
};

export const auditCurrentIdentityLabel = (
  identity: {
    code: string | null;
    name: string | null;
  } | null,
) =>
  [identity?.code, identity?.name]
    .filter((value) => value?.trim())
    .join(' · ') || null;

export const auditResourceLabel = (
  event: AuditSummary,
  t: Translate = translate,
) =>
  event.resource.reference?.trim()
    ? event.resource.reference
    : auditCurrentIdentityLabel(event.resource.current) ??
      event.resource.id ??
      t('audit:notRecorded');

export const auditPropertyLabel = (
  event: AuditSummary,
  t: Translate = translate,
) =>
  !event.property
    ? t('audit:systemWide')
    : auditCurrentIdentityLabel(event.property.current) ??
      t('audit:propertyIDValue', { v0: event.property.id });

export const auditOutcome = (outcome: string, t: Translate = translate) => ({
  label: auditLabel(undefined, 'outcomes', outcome, t),
  tone:
    outcome === 'Succeeded'
      ? ('success' as const)
      : outcome === 'Denied'
        ? ('destructive' as const)
        : ('secondary' as const),
});

export const recordedAuditValue = (
  value: string | null,
  t: Translate = translate,
) =>
  value === null
    ? t('audit:notRecorded')
    : value === ''
      ? t('audit:emptyString')
      : value;

const changeMessage = (
  event: AuditSummary,
  name: string,
  t: Translate = translate,
) => {
  if (!Object.hasOwn(auditChangeMessages(t), event.action)) return undefined;
  const operation = auditChangeMessages(t)[event.action];

  return operation.resourceType === event.resource.type &&
    Object.hasOwn(operation.fields, name)
    ? operation.fields[name]
    : undefined;
};

export const auditChangeLabel = (
  event: AuditSummary,
  change: AuditChange,
  t: Translate = translate,
) => changeMessage(event, change.name, t)?.label ?? change.name;

export const auditChangeValue = (
  event: AuditSummary,
  change: AuditChange,
  side: 'before' | 'after',
  t: Translate = translate,
) => {
  if (change.isRedacted)
    return side === 'before'
      ? t('audit:changeContentIsHidden')
      : t('audit:hidden');
  const value = change[side];
  if (value === null || value === '') return recordedAuditValue(value, t);
  const values = changeMessage(event, change.name, t)?.values;

  return (values && message(values, value)) ?? value;
};
