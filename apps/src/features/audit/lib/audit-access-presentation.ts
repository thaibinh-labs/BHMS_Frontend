import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type {
  AuditChange,
  AuditReference,
  AuditSummary,
} from '../api/audit-contracts';

import { auditChangeLabel, auditChangeValue } from './audit-presentation';

export type AuditIdentityView = {
  id: string;
  label: string;
  code: string | null;
  isCurrent: boolean;
};
export type AuditValueView =
  | {
      kind: 'text';
      text: string;
    }
  | {
      kind: 'assignments';
      items: {
        property: AuditIdentityView;
        role: string;
      }[];
    };
export type AuditChangeRowView = {
  rowId: string;
  label: string;
  before: AuditValueView;
  after: AuditValueView;
};
type ReferenceIndex = ReadonlyMap<string, AuditReference | null>;
type Assignment = {
  propertyId: string;
  role: string;
};

const keyFor = (type: string, id: string, propertyId: string | null) =>
  JSON.stringify([type, id.toLowerCase(), propertyId?.toLowerCase() ?? null]);

const indexAuditReferences = (references: readonly AuditReference[]) => {
  const index = new Map<string, AuditReference | null>();

  for (const reference of references) {
    const key = keyFor(reference.type, reference.id, reference.propertyId);
    // Ambiguous context must fall back to its recorded ID rather than a guessed name.
    index.set(key, index.has(key) ? null : reference);
  }

  return index;
};

const id = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  ) && value !== '00000000-0000-0000-0000-000000000000';

/** Assignments of an account-level create or access replacement, recorded as `propertyId:role:`. */
const holdsAssignments = (event: AuditSummary, name: string) =>
  event.outcome === 'Succeeded' &&
  event.resource.type === 'User' &&
  Boolean(event.resource.id && id(event.resource.id)) &&
  event.property === null &&
  ['identity.user.create', 'access.user.replace'].includes(event.action) &&
  name === 'Assignments';

const roles = ['Manager', 'CashierAccountant'];

const parse = (text: string | null): Assignment[] | null | undefined => {
  if (text === null) return null;
  const properties = new Set<string>();
  const items: Assignment[] = [];

  for (const entry of text === '' ? [] : text.split(';')) {
    const parts = entry.split(':');
    if (
      parts.length !== 3 ||
      !id(parts[0]) ||
      !roles.includes(parts[1]) ||
      parts[2] !== ''
    )
      return undefined;
    const propertyId = parts[0].toLowerCase();
    if (properties.has(propertyId)) return undefined;
    properties.add(propertyId);
    items.push({ propertyId, role: parts[1] });
  }

  return items;
};

const safeLabel = (text: string) =>
  text.replace(/[\p{Cf}\p{Zl}\p{Zp}\p{Cc}]/gu, (character) => {
    const point = character.codePointAt(0)!;

    return point > 0xffff
      ? `\\u{${point.toString(16)}}`
      : `\\u${point.toString(16).padStart(4, '0')}`;
  });

const identity = (
  references: ReferenceIndex,
  type: string,
  recordedId: string,
  propertyId: string | null,
): AuditIdentityView => {
  const current = references.get(keyFor(type, recordedId, propertyId))?.current;
  const name = current?.name?.trim() ? safeLabel(current.name) : null;
  const code = current?.code?.trim() ? safeLabel(current.code) : null;

  return {
    id: recordedId,
    label: name ?? code ?? `ID: ${recordedId}`,
    code: name && code !== name ? code : null,
    isCurrent: Boolean(name || code),
  };
};

const text = (value: string): AuditValueView => ({ kind: 'text', text: value });

const accessAuditValues = (
  event: AuditSummary,
  change: AuditChange,
  references: ReferenceIndex,
  t: Translate = translate,
):
  | {
      before: AuditValueView;
      after: AuditValueView;
    }
  | undefined => {
  if (change.isRedacted || !holdsAssignments(event, change.name))
    return undefined;
  const before = parse(change.before);
  const after = parse(change.after);
  // Never partially reinterpret a malformed or older prose-formatted field.
  if (before === undefined || after === undefined) return undefined;

  const present = (value: Assignment[] | null): AuditValueView => {
    if (value === null) return text(t('audit:notRecorded'));

    return value.length
      ? {
          kind: 'assignments',
          items: [...value]
            .sort((a, b) => a.propertyId.localeCompare(b.propertyId))
            .map((item) => ({
              property: identity(
                references,
                'Property',
                item.propertyId,
                item.propertyId,
              ),
              role: t(`common:role${item.role as 'Manager'}`),
            })),
        }
      : text(t('audit:noPropertyAssignments'));
  };

  return { before: present(before), after: present(after) };
};

const hasCurrentLabel = (value: AuditValueView) =>
  value.kind === 'assignments' &&
  value.items.some((item) => item.property.isCurrent);

export const buildAuditChangeRows = (
  event: AuditSummary,
  changes: readonly AuditChange[],
  references: readonly AuditReference[] = [],
  t: Translate = translate,
) => {
  const index = indexAuditReferences(references);
  const technicalRows: {
    rowId: string;
    name: string;
    before: string | null;
    after: string | null;
  }[] = [];
  let hasCurrentLabels = false;
  const rows: AuditChangeRowView[] = changes.map((change, position) => {
    const rowId = String(position);
    const values = accessAuditValues(event, change, index, t);

    if (values) {
      hasCurrentLabels ||=
        hasCurrentLabel(values.before) || hasCurrentLabel(values.after);

      if (change.before || change.after) {
        technicalRows.push({
          rowId,
          name: change.name,
          before: change.before,
          after: change.after,
        });
      }
    }

    return {
      rowId,
      label: auditChangeLabel(event, change, t),
      before:
        values?.before ?? text(auditChangeValue(event, change, 'before', t)),
      after: values?.after ?? text(auditChangeValue(event, change, 'after', t)),
    };
  });

  return { rows, technicalRows, hasCurrentLabels };
};
