// @vitest-environment node
import { auditEntry } from '@/config/audit-entry';
import { auditReturnTo } from '@/config/audit-navigation';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import {
  applyRoomDraft,
  roomBackgroundSearch,
} from '@/features/properties/navigation/room-workspace-transitions';
import {
  parseRoomPreview,
  validWorkspaceSearch,
} from '@/lib/property-workspace-search';

const p = '10000000-0000-4000-8000-000000000001';
const r = '50000000-0000-4000-8000-000000000001';

it('retains a validated preview on an Audit round trip without allowing return chains', () => {
  const source = `/app/properties/${p}?propertyId=${p}&roomPreviewId=${r}&roomStatus=available`;
  const audit = new URL(auditEntry(p, 'Room', r, source), 'https://bhms.local');
  expect(audit.searchParams.get('returnTo')).toBe(source);
  expect(
    auditReturnTo(`${source}&returnTo=${encodeURIComponent(source)}`, p),
  ).toBeUndefined();
  expect(
    auditReturnTo(source.replace(p, '10000000-0000-4000-8000-000000000002'), p),
  ).toBeUndefined();
  expect(auditReturnTo(`${source}&roomPreviewId=invalid`, p)).toBeUndefined();
});

it('preserves pagination for unchanged drafts and excludes preview from list identity', () => {
  const params = new URLSearchParams(`roomQ=101&roomPage=3&roomPreviewId=${r}`);
  expect(
    applyRoomDraft(params, { search: '101', typeLabel: '' }).get('roomPage'),
  ).toBe('3');
  expect(
    applyRoomDraft(params, { search: '102', typeLabel: '' }).has('roomPage'),
  ).toBe(false);
  expect(roomBackgroundSearch(params.toString())).toBe('roomPage=3&roomQ=101');
});

it('allows validated previews only on the property Rooms workspace and safe returns', () => {
  const href = `/app/properties/${p}?propertyId=${p}&roomPreviewId=${r}`;
  expect(
    propertyReturnHref(`?${new URLSearchParams({ returnTo: href })}`, '', p),
  ).toBe(href);
  expect(
    propertyRouteContext(
      `/app/properties/${p}/rooms/${r}`,
      `?roomPreviewId=${r}`,
    ).kind,
  ).toBe('invalid');
  expect(
    validWorkspaceSearch(new URLSearchParams(`roomPreviewId=${r}&tab=info`)),
  ).toBe(false);
  expect(
    parseRoomPreview(
      new URLSearchParams(`roomPreviewId=${r}&roomPreviewId=${r}`),
    ).valid,
  ).toBe(false);
});
