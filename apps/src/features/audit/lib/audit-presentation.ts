import type { AuditFilterOptions, AuditSummary } from '../api/audit-contracts';

export const auditLabel = (
  metadata: AuditFilterOptions | undefined,
  type: keyof AuditFilterOptions,
  code: string,
) => metadata?.[type].find((option) => option.code === code)?.label ?? code;

export const auditActorLabel = (
  event: AuditSummary,
  names: Record<string, string>,
) =>
  event.actorKind === 'System'
    ? 'Hệ thống'
    : event.actorId
      ? names[event.actorId] ?? `ID: ${event.actorId}`
      : 'Không ghi nhận ID tác nhân';

export const auditOutcome = (outcome: string) => ({
  label:
    outcome === 'Succeeded'
      ? 'Thành công'
      : outcome === 'Denied'
        ? 'Bị từ chối'
        : outcome,
  tone:
    outcome === 'Succeeded'
      ? ('success' as const)
      : outcome === 'Denied'
        ? ('warning' as const)
        : ('secondary' as const),
});

export const recordedAuditValue = (value: string | null) =>
  value === null ? 'Không ghi nhận' : value === '' ? 'Chuỗi rỗng' : value;
