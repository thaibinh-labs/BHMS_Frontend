import {
  capabilityLabel,
  localCapabilityMetadata,
  permissionModuleLabel,
} from '@/features/access/permission-presentation';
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
type CapabilityView = {
  key: string;
  label: string;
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
        role: AuditIdentityView;
        grants: CapabilityView[];
      }[];
    }
  | {
      kind: 'identity';
      identity: AuditIdentityView;
    }
  | {
      kind: 'capabilities';
      items: CapabilityView[];
    }
  | {
      kind: 'staff';
      items: AuditIdentityView[];
    };
export type AuditChangeRowView = {
  rowId: string;
  label: string;
  before: AuditValueView;
  after: AuditValueView;
};
type ReferenceIndex = ReadonlyMap<string, AuditReference | null>;
type Kind = 'assignments' | 'role' | 'grants' | 'capabilities' | 'staff';
type Assignment = {
  propertyId: string;
  roleId: string;
  grants: string[];
};
type Value =
  | {
      kind: 'assignments';
      items: Assignment[];
    }
  | {
      kind: 'ids' | 'capabilities';
      items: string[];
    }
  | null;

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

const keys = (value: string) => {
  const items = value === '' ? [] : value.split(',');

  return items.every((item) => /^[a-z0-9._-]+$/i.test(item))
    ? items
    : undefined;
};

const kindFor = (event: AuditSummary, name: string): Kind | undefined => {
  if (
    event.outcome !== 'Succeeded' ||
    !event.resource.id ||
    !id(event.resource.id) ||
    (event.property !== null && !id(event.property.id))
  )
    return undefined;
  const global = event.property === null;

  if (event.resource.type === 'User') {
    if (
      global &&
      ['identity.user.create', 'access.user.replace'].includes(event.action) &&
      name === 'Assignments'
    )
      return 'assignments';

    if (!global && event.action === 'access.property.replace') {
      if (name === 'RoleId') return 'role';
      if (name === 'Grants') return 'grants';
    }

    if (
      global &&
      event.action === 'access.development.reset' &&
      name === 'DeactivatedStaffIds'
    )
      return 'staff';
  }

  if (
    event.resource.type === 'Role' &&
    name === 'Capabilities' &&
    (event.action === 'access.role.capabilities.set' ||
      (!global && event.action === 'access.role.create'))
  )
    return 'capabilities';

  return undefined;
};

const parse = (kind: Kind, text: string | null): Value | undefined => {
  if (text === null) return null;

  if (kind === 'assignments') {
    const properties = new Set<string>();
    const items: Assignment[] = [];

    for (const entry of text === '' ? [] : text.split(';')) {
      const parts = entry.split(':');
      if (parts.length !== 3 || !id(parts[0]) || !id(parts[1]))
        return undefined;
      const propertyId = parts[0].toLowerCase();
      const grants = keys(parts[2]);
      if (properties.has(propertyId) || grants === undefined) return undefined;
      properties.add(propertyId);
      items.push({ propertyId, roleId: parts[1].toLowerCase(), grants });
    }

    return { kind: 'assignments', items };
  }

  if (kind === 'role' || kind === 'staff') {
    const items = text === '' && kind === 'staff' ? [] : text.split(',');
    if (!items.every(id) || (kind === 'role' && items.length !== 1))
      return undefined;

    return { kind: 'ids', items: items.map((item) => item.toLowerCase()) };
  }

  const items = keys(text);

  return items === undefined ? undefined : { kind: 'capabilities', items };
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

const capabilityList = (
  items: string[],
  t: Translate = translate,
): CapabilityView[] =>
  [...items].sort().map((key) => {
    const metadata = localCapabilityMetadata.find((item) => item.key === key);

    return {
      key,
      label: metadata
        ? `${capabilityLabel(metadata, t)} · ${permissionModuleLabel(metadata.module, t)}`
        : key,
    };
  });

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
  if (change.isRedacted) return undefined;
  const kind = kindFor(event, change.name);
  if (!kind) return undefined;
  const before = parse(kind, change.before);
  const after = parse(kind, change.after);
  // Never partially reinterpret a malformed or older prose-formatted field.
  if (before === undefined || after === undefined) return undefined;

  const present = (value: Value): AuditValueView => {
    if (value === null) return text(t('audit:notRecorded'));
    if (value.kind === 'assignments')
      return value.items.length
        ? {
            kind: 'assignments',
            items: [...value.items]
              .sort((a, b) => a.propertyId.localeCompare(b.propertyId))
              .map((item) => ({
                property: identity(
                  references,
                  'Property',
                  item.propertyId,
                  item.propertyId,
                ),
                role: identity(
                  references,
                  'Role',
                  item.roleId,
                  item.propertyId,
                ),
                grants: capabilityList(item.grants, t),
              })),
          }
        : text(t('audit:noPropertyAssignments'));
    if (value.kind === 'capabilities')
      return value.items.length
        ? { kind: 'capabilities', items: capabilityList(value.items, t) }
        : text(
            kind === 'grants'
              ? t('audit:noExtraCapabilities')
              : t('audit:noRoleCapabilities'),
          );
    if (kind === 'role')
      return {
        kind: 'identity',
        identity: identity(
          references,
          'Role',
          value.items[0],
          event.property!.id,
        ),
      };

    return value.items.length
      ? {
          kind: 'staff',
          items: [...value.items]
            .sort()
            .map((item) => identity(references, 'User', item, null)),
        }
      : text(t('audit:noStaffRecorded'));
  };

  return { before: present(before), after: present(after) };
};

const hasCurrentLabel = (value: AuditValueView): boolean => {
  switch (value.kind) {
    case 'identity':
      return value.identity.isCurrent;
    case 'assignments':
      return value.items.some(
        (item) => item.property.isCurrent || item.role.isCurrent,
      );
    case 'staff':
      return value.items.some((item) => item.isCurrent);
    default:
      return false;
  }
};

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
