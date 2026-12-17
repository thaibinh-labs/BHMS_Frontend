// @vitest-environment node
import { auditFixtureDetails } from '@/testing/mocks/audit-fixtures';

import { auditResourceSelection } from './audit-resource-selection';

const event = auditFixtureDetails[1].event;
const id = event.resource.id!;

test('only matching resource type and ID supply a current identity', () => {
  const named = {
    ...event,
    resource: { ...event.resource, current: { code: 'B1', name: 'Tòa A' } },
  };
  expect(
    auditResourceSelection([named], event.resource.type, id).currentLabel,
  ).toBe('B1 · Tòa A');
  expect(
    auditResourceSelection([named], 'Building', id).currentLabel,
  ).toBeNull();
  expect(
    auditResourceSelection([named], event.resource.type, 'other-id')
      .currentLabel,
  ).toBeNull();
});

test('empty results and missing current identity retain the target without event-reference enrichment', () => {
  const historical = {
    ...event,
    resource: {
      ...event.resource,
      current: null,
      reference: 'An event-time reference',
    },
  };
  expect(auditResourceSelection([historical], event.resource.type, id)).toEqual(
    { type: event.resource.type, id, currentLabel: null },
  );
  expect(
    auditResourceSelection([], event.resource.type, id).currentLabel,
  ).toBeNull();
});

test('blank identities are skipped in favor of an eligible matching name', () => {
  const blank = {
    ...event,
    resource: { ...event.resource, current: { code: ' ', name: null } },
  };
  const named = {
    ...event,
    resource: { ...event.resource, current: { code: null, name: 'Tòa A' } },
  };
  expect(
    auditResourceSelection([blank, named], event.resource.type, id)
      .currentLabel,
  ).toBe('Tòa A');
});
