import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { PageShell, PageSection, backToListAction } from '@/components/layouts';
import { QueryState } from '@/features/access/components/access-common';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { buildingsApi } from '../api/building-queries';
import {
  propertyHref,
  hierarchyParentReturnHref,
} from '../lib/property-navigation';

import { BuildingDialog } from './building-form';
import { PropertyStatus } from './property-list';

export const BuildingDetail = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'building', propertyId, id),
    queryFn: ({ signal }) => buildingsApi.detail(propertyId, id, signal),
    enabled: context.can('property.read'),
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
    propertyHref(propertyId),
    propertyId,
  );
  return (
    <PageShell
      title={item ? `${item.code} · ${item.name}` : 'Chi tiết tòa nhà'}
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        { label: item?.name ?? 'Tòa nhà' },
      ]}
      actions={[
        backToListAction(back),
        ...(item && context.can('property.manage')
          ? [
              {
                id: 'edit-building',
                kind: 'command' as const,
                label: 'Chỉnh sửa tòa nhà',
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active'
                    ? 'Khu trọ phải đang hoạt động.'
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'building-lifecycle',
                kind: 'command' as const,
                label:
                  item.status === 'active'
                    ? 'Ngưng hoạt động tòa nhà'
                    : 'Kích hoạt lại tòa nhà',
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  context.property?.status !== 'active'
                    ? 'Kích hoạt khu trọ trước.'
                    : undefined,
                onSelect: () => void open('lifecycle'),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={!item && (query.isPending || context.status === 'loading')}
        error={context.error ?? query.error}
        retry={() =>
          void Promise.all([context.revalidate(), query.refetch()]).catch(
            () => undefined,
          )
        }
      />
      {item && (
        <div className="space-y-section">
          <PageSection title="Thông tin tòa nhà">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Mã tòa nhà</dt>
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
                    to={back}
                  >
                    {context.property?.name}
                  </Link>
                </dd>
              </div>
            </dl>
          </PageSection>
          <PageSection title="Tầng">
            <p>Chức năng danh sách và quản lý tầng đang được chuẩn bị.</p>
          </PageSection>
          {mode && (
            <BuildingDialog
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
