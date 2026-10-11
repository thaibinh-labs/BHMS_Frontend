import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { PageShell, PageSection, backToListAction } from '@/components/layouts';
import { QueryState } from '@/features/access/components/access-common';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { buildingsApi } from '../api/building-queries';
import { floorsApi } from '../api/floor-queries';
import {
  propertyHref,
  buildingHref,
  hierarchyParentReturnHref,
} from '../lib/property-navigation';

import { FloorDialog } from './floor-form';
import { PropertyStatus } from './property-list';

export const FloorDetail = ({
  propertyId,
  buildingId,
  id,
}: {
  propertyId: string;
  buildingId: string;
  id: string;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  const parent = useQuery({
    queryKey: actorQueryKey(actor, 'building', propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: context.can('property.read'),
  });
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'floor', propertyId, buildingId, id),
    queryFn: ({ signal }) =>
      floorsApi.detail(propertyId, buildingId, id, signal),
    enabled:
      context.can('property.read') && Boolean(parent.data) && !parent.isError,
  });
  const item = query.data;
  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    setOpening(true);
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    try {
      const access = await context.revalidate();
      if (access?.effectiveCapabilities.includes('property.manage'))
        setMode(next);
    } catch {
      /* Context supplies recovery. */
    } finally {
      setOpening(false);
    }
  };
  const back = hierarchyParentReturnHref(
    location.search,
    buildingHref(propertyId, buildingId),
    propertyId,
  );
  return (
    <PageShell
      title={item ? `${item.code} · ${item.name}` : 'Chi tiết tầng'}
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        {
          label: parent.data?.name ?? 'Tòa nhà',
          href: buildingHref(propertyId, buildingId),
        },
        { label: item?.name ?? 'Tầng' },
      ]}
      actions={[
        backToListAction(back),
        ...(item &&
        !query.isError &&
        !parent.isError &&
        context.can('property.manage')
          ? [
              {
                id: 'edit-floor',
                kind: 'command' as const,
                label: 'Chỉnh sửa tầng',
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active' ||
                  parent.data?.status !== 'active'
                    ? 'Khu trọ và tòa nhà phải đang hoạt động.'
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'floor-lifecycle',
                kind: 'command' as const,
                label:
                  item.status === 'active'
                    ? 'Ngưng hoạt động tầng'
                    : 'Kích hoạt lại tầng',
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  (context.property?.status !== 'active' ||
                    parent.data?.status !== 'active')
                    ? 'Kích hoạt khu trọ và tòa nhà trước.'
                    : undefined,
                onSelect: () => void open('lifecycle'),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={!item && (query.isPending || context.status === 'loading')}
        error={context.error ?? parent.error ?? query.error}
        retry={() =>
          void Promise.all([
            context.revalidate(),
            parent.refetch(),
            query.refetch(),
          ]).catch(() => undefined)
        }
      />
      {item && (
        <div className="space-y-section">
          <PageSection title="Thông tin tầng">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Mã tầng</dt>
                <dd className="break-words">{item.code}</dd>
              </div>
              <div>
                <dt>Trạng thái</dt>
                <dd>
                  <PropertyStatus status={item.status} />
                </dd>
              </div>
              <div>
                <dt>Khu trọ</dt>
                <dd>
                  <Link
                    className="inline-flex min-h-11 items-center underline"
                    to={propertyHref(propertyId)}
                  >
                    {context.property?.name}
                  </Link>
                </dd>
              </div>
            </dl>
          </PageSection>
          <PageSection title="Cấu trúc">
            <p>
              Tòa nhà:{' '}
              <Link
                className="inline-flex min-h-11 items-center underline"
                to={buildingHref(propertyId, buildingId)}
              >
                {parent.data?.code} · {parent.data?.name}
              </Link>
            </p>
            <p>Thứ tự hiển thị: {item.displayOrder ?? 'Chưa thiết lập'}</p>
          </PageSection>
          {mode && (
            <FloorDialog
              initial={item}
              mode={mode}
              close={() => setMode(null)}
              restoreFocus={() => {
                const target = opener.current?.isConnected
                  ? opener.current
                  : document.querySelector<HTMLElement>('main button');
                target?.focus();
              }}
            />
          )}
        </div>
      )}
    </PageShell>
  );
};
