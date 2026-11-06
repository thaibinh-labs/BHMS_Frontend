import { Eye } from 'lucide-react';
import { Link } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { Button, IconHoverUnderline } from '@/components/ui/button';
import { standaloneLinkDecoration } from '@/components/ui/link';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomHref } from '@/features/properties/navigation/property-links';
import {
  RoomStatus,
  roomLocation,
  roomMoney,
} from '@/features/properties/rooms/components/room-presentation';
import { HierarchyDetailLink } from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { formatArea } from '@/lib/i18n/format';
import { useTranslate, useLanguage } from '@/lib/i18n/instance';

export const RoomResults = ({
  items,
  propertyId,
  returnTo,
  onPreview,
}: {
  items: RoomRead[];
  propertyId: string;
  returnTo: string;
  onPreview?: (id: string) => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();

  const href = (item: RoomRead) => roomHref(propertyId, item.id, returnTo);

  const previewAction = (item: RoomRead) => (
    <TooltipProvider delayDuration={250}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="link"
            size="icon"
            className="group"
            data-room-id={item.id}
            data-room-quick
            aria-label={t('properties:previewRoomValue', { v0: item.code })}
            onClick={() => onPreview?.(item.id)}
          >
            <IconHoverUnderline>
              <Eye className="size-4" aria-hidden="true" />
            </IconHoverUnderline>
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t('common:preview')}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <>
      <div className="hidden lg:block">
        <DataTable
          label={t('properties:roomList')}
          data={items}
          getRowId={(item) => item.id}
          tableClassName="[&_th:last-child]:w-px [&_td:last-child]:whitespace-nowrap"
          rowActions={(item) => (
            <div className="flex items-center justify-end">
              {onPreview ? (
                previewAction(item)
              ) : (
                <HierarchyDetailLink
                  to={href(item)}
                  label={t('properties:roomValue2', { v0: item.code })}
                />
              )}
            </div>
          )}
          columns={[
            {
              id: 'room',
              header: t('common:rooms'),
              cell: (item) => (
                <span data-room-id={item.id}>
                  <TablePrimaryLink href={href(item)}>
                    {item.code} · {item.typeLabel}
                  </TablePrimaryLink>
                </span>
              ),
            },
            {
              id: 'location',
              header: t('properties:location'),
              cell: roomLocation,
            },
            {
              id: 'area',
              header: t('common:area'),
              cell: (item) =>
                item.area
                  ? `${formatArea(item.area, language)} m²`
                  : t('properties:notConfigured'),
            },
            {
              id: 'occupancy',
              header: t('properties:residentsCapacity'),
              cell: (item) =>
                `${item.currentOccupantCount ?? t('common:noDataYet')} / ${item.capacity}`,
            },
            {
              id: 'rent',
              header: t('properties:rent'),
              cell: (item) => roomMoney(item.currentRentalAmount, language),
            },
            {
              id: 'status',
              header: t('common:status'),
              cell: (item) => <RoomStatus status={item.status} />,
            },
          ]}
        />
      </div>
      <div className="space-y-3 lg:hidden">
        {items.map((item) => (
          <article
            data-room-id={item.id}
            key={item.id}
            className="min-w-0 space-y-2 rounded-card border p-4 [overflow-wrap:anywhere]"
          >
            <Link
              className={`inline-flex min-h-11 items-center font-medium text-primary ${standaloneLinkDecoration}`}
              to={href(item)}
            >
              {item.code} · {item.typeLabel}
            </Link>
            <p className="text-sm text-muted-foreground">
              {roomLocation(item, t)}
            </p>
            <RoomStatus status={item.status} />
            {onPreview && previewAction(item)}
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="col-span-2">
                <dt>{t('properties:rent')}</dt>
                <dd className="font-medium">
                  {roomMoney(item.currentRentalAmount, language)}
                </dd>
              </div>
              <div>
                <dt>{t('common:area')}</dt>
                <dd>
                  {item.area
                    ? `${formatArea(item.area, language)} m²`
                    : t('properties:notConfigured')}
                </dd>
              </div>
              <div>
                <dt>{t('common:capacity')}</dt>
                <dd>{item.capacity}</dd>
              </div>
              <div className="col-span-2">
                <dt>{t('properties:residents')}</dt>
                <dd>{item.currentOccupantCount ?? t('common:noDataYet')}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
};
