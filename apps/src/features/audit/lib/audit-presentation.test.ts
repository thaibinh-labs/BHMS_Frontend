import {
  auditFixtureDetails,
  auditFixtureOptions,
} from '@/testing/mocks/audit-fixtures';

import {
  auditActorLabel,
  auditChangeLabel,
  auditChangeValue,
  auditLabel,
  auditResourceLabel,
  auditPropertyLabel,
} from './audit-presentation';

const event = auditFixtureDetails[1].event;
const actorId = event.actor.id!;

test('localization prefers exact codes, then API text, then the original code', () => {
  expect(auditLabel(auditFixtureOptions, 'actions', 'property.update')).toBe(
    'Cập nhật khu trọ',
  );
  expect(auditLabel(undefined, 'resourceTypes', 'Room')).toBe('Phòng');
  expect(auditLabel(undefined, 'outcomes', 'Denied')).toBe('Bị từ chối');
  expect(auditLabel(undefined, 'actorKinds', 'System')).toBe('Hệ thống');
  const metadata = {
    actions: [{ code: 'future.action', label: 'Future action' }],
  };
  expect(auditLabel(metadata, 'actions', 'future.action')).toBe(
    'Future action',
  );
  expect(auditLabel(metadata, 'actions', 'Property.Update')).toBe(
    'Property.Update',
  );
  expect(
    auditLabel({ actions: [{ code: 'old', label: '  ' }] }, 'actions', 'old'),
  ).toBe('old');
  expect(auditLabel(undefined, 'actions', 'toString')).toBe('toString');
});

test('current actor names take precedence without modifying stored text or evidence', () => {
  const named = {
    ...event,
    actor: { ...event.actor, currentDisplayName: '  Nguyễn An  ' },
  };
  expect(auditActorLabel(named)).toBe('  Nguyễn An  ');
  expect(
    auditActorLabel({
      ...named,
      actor: { ...named.actor, currentDisplayName: 'Renamed actor' },
    }),
  ).toBe('Renamed actor');
  expect(named.actor.currentDisplayName).toBe('  Nguyễn An  ');
});

test.each([null, '', '  '])(
  'unavailable current name %s does not reuse a stale picker name',
  (actorDisplayName) => {
    expect(
      auditActorLabel({
        ...event,
        actor: { ...event.actor, currentDisplayName: actorDisplayName },
      }),
    ).toBe(`ID: ${actorId}`);
  },
);

test('System, unsupported, and missing identities keep safe fallbacks', () => {
  expect(
    auditActorLabel({
      ...event,
      actor: {
        ...event.actor,
        kind: 'System',
        currentDisplayName: 'Incorrect',
      },
    }),
  ).toBe('Hệ thống');
  expect(
    auditActorLabel({
      ...event,
      actor: {
        ...event.actor,
        kind: 'Unknown',
        currentDisplayName: 'Incorrect',
      },
    }),
  ).toBe(`ID: ${actorId}`);
  expect(
    auditActorLabel({
      ...event,
      actor: { ...event.actor, id: null, currentDisplayName: 'Incorrect' },
    }),
  ).toBe('Không ghi nhận ID tác nhân');
});

test.each([
  ['property.update', 'Property', 'Address', 'set', 'Địa chỉ', 'Có ghi nhận'],
  [
    'property.update',
    'Property',
    'Description',
    'unset',
    'Mô tả',
    'Không có nội dung',
  ],
  [
    'property.deactivate',
    'Property',
    'Status',
    'inactive',
    'Trạng thái',
    'Ngưng hoạt động',
  ],
  [
    'room.create',
    'Room',
    'Status',
    'pending_move_in',
    'Trạng thái',
    'Chờ nhận phòng',
  ],
  [
    'identity.user.status.set',
    'User',
    'IsActive',
    'False',
    'Trạng thái hoạt động',
    'Ngưng hoạt động',
  ],
  [
    'identity.user.create',
    'User',
    'Profile',
    'Created',
    'Hồ sơ',
    'Đã tạo (nội dung rút gọn)',
  ],
  [
    'identity.user.profile.update',
    'User',
    'DisplayName',
    'Changed',
    'Tên hiển thị',
    'Đã thay đổi (nội dung rút gọn)',
  ],
])(
  'translates documented %s/%s/%s evidence contextually',
  (action, resourceType, name, after, label, value) => {
    const summary = {
      ...event,
      action,
      resource: { ...event.resource, type: resourceType },
    };
    const change = { name, before: null, after, isRedacted: false };
    expect(auditChangeLabel(summary, change)).toBe(label);
    expect(auditChangeValue(summary, change, 'after')).toBe(value);
    expect(change.after).toBe(after);
  },
);

test.each([
  ['property.update', 'Property', 'Name', 'set'],
  ['property.update', 'Property', 'Address', 'SET'],
  ['property.update', 'Property', 'CustomField', 'Created'],
  ['future.action', 'Property', 'Address', 'set'],
  ['property.update', 'User', 'Address', 'set'],
  [
    'access.user.replace',
    'User',
    'Assignments',
    'property-id:role-id:audit.read;other:role:',
  ],
  ['access.property.replace', 'User', 'Grants', 'audit.read,property.manage'],
  ['property.update', 'Property', 'toString', 'set'],
  ['toString', 'Property', 'Address', 'set'],
])(
  'preserves literal or unknown %s/%s/%s values',
  (action, resourceType, name, after) => {
    const summary = {
      ...event,
      action,
      resource: { ...event.resource, type: resourceType },
    };
    expect(
      auditChangeValue(
        summary,
        { name, before: null, after, isRedacted: false },
        'after',
      ),
    ).toBe(after);
  },
);

test('redaction takes precedence over markers; absence and empty values remain distinct', () => {
  const change = {
    name: 'Address',
    before: null,
    after: '',
    isRedacted: false,
  };
  expect(auditChangeValue(event, change, 'before')).toBe('Không ghi nhận');
  expect(auditChangeValue(event, change, 'after')).toBe('Chuỗi rỗng');
  expect(auditChangeLabel({ ...event, action: 'unknown' }, change)).toBe(
    'Address',
  );
  const hidden = {
    ...change,
    before: 'set',
    after: 'private',
    isRedacted: true,
  };
  expect(auditChangeValue(event, hidden, 'before')).toBe(
    'Nội dung thay đổi được ẩn.',
  );
  expect(auditChangeValue(event, hidden, 'after')).toBe('Được ẩn');
});

test('current labels never replace a recorded reference and do not reuse selected Property context', () => {
  const current = {
    ...event,
    resource: {
      ...event.resource,
      reference: 'Recorded code',
      current: { code: 'NOW', name: 'Renamed resource' },
    },
    property: {
      id: event.property!.id,
      current: { code: 'P', name: 'Current property' },
    },
  };
  expect(auditResourceLabel(current)).toBe('Recorded code');
  expect(
    auditResourceLabel({
      ...current,
      resource: { ...current.resource, reference: null },
    }),
  ).toBe('NOW · Renamed resource');
  expect(auditPropertyLabel(current)).toBe('P · Current property');
  expect(
    auditPropertyLabel({
      ...current,
      property: { ...current.property, current: null },
    }),
  ).toBe(`ID khu trọ: ${current.property.id}`);
  expect(auditPropertyLabel({ ...current, property: null })).toBe(
    'Toàn hệ thống',
  );
});
