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
) => {
  const label =
    message(auditMessages[type], code) ??
    metadata?.[type]?.find((option) => option.code === code)?.label;

  return label?.trim() ? label : code;
};

export const auditActorLabel = (event: AuditSummary) => {
  if (event.actor.kind === 'System') return 'Hệ thống';
  if (
    event.actor.kind === 'User' &&
    event.actor.id &&
    event.actor.currentDisplayName?.trim()
  )
    return event.actor.currentDisplayName;

  return event.actor.id
    ? `ID: ${event.actor.id}`
    : 'Không ghi nhận ID tác nhân';
};

export const auditCurrentIdentityLabel = (
  identity: { code: string | null; name: string | null } | null,
) =>
  [identity?.code, identity?.name]
    .filter((value) => value?.trim())
    .join(' · ') || null;

export const auditResourceLabel = (event: AuditSummary) =>
  event.resource.reference?.trim()
    ? event.resource.reference
    : auditCurrentIdentityLabel(event.resource.current) ??
      event.resource.id ??
      'Không ghi nhận';

export const auditPropertyLabel = (event: AuditSummary) =>
  !event.property
    ? 'Toàn hệ thống'
    : auditCurrentIdentityLabel(event.property.current) ??
      `ID khu trọ: ${event.property.id}`;

export const auditOutcome = (outcome: string) => ({
  label: auditLabel(undefined, 'outcomes', outcome),
  tone:
    outcome === 'Succeeded'
      ? ('success' as const)
      : outcome === 'Denied'
        ? ('destructive' as const)
        : ('secondary' as const),
});

export const recordedAuditValue = (value: string | null) =>
  value === null ? 'Không ghi nhận' : value === '' ? 'Chuỗi rỗng' : value;

const changeMessage = (event: AuditSummary, name: string) => {
  if (!Object.hasOwn(auditChangeMessages, event.action)) return undefined;
  const operation = auditChangeMessages[event.action];

  return operation.resourceType === event.resource.type &&
    Object.hasOwn(operation.fields, name)
    ? operation.fields[name]
    : undefined;
};

export const auditChangeLabel = (event: AuditSummary, change: AuditChange) =>
  changeMessage(event, change.name)?.label ?? change.name;

export const auditChangeValue = (
  event: AuditSummary,
  change: AuditChange,
  side: 'before' | 'after',
) => {
  if (change.isRedacted)
    return side === 'before' ? 'Nội dung thay đổi được ẩn.' : 'Được ẩn';
  const value = change[side];
  if (value === null || value === '') return recordedAuditValue(value);
  const values = changeMessage(event, change.name)?.values;

  return (values && message(values, value)) ?? value;
};
