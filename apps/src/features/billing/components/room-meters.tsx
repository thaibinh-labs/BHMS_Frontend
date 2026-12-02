import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { metersApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  meterStatusLabel,
  meterStatusTone,
  readingUnit,
  utilityLabel,
} from '../lib/billing-labels';
import { meterDetailHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { CreateMeterDialog } from './meter-create-dialog';

/**
 * The Meters on one Room, shown on the Room detail. The search needs `billing.read`, so a
 * reader without it sees no section. Replaced Meters stay out; their history is on the
 * Meter that took over.
 */
export const RoomMeters = ({
  propertyId,
  roomId,
  roomCode,
}: {
  propertyId: string;
  roomId: string;
  roomCode: string;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [creating, setCreating] = React.useState(false);
  const allowed = can('billing.read');

  const query = useQuery({
    queryKey: billingKeys.meterSearch(actor, propertyId, {
      criteria: `room:${roomId}`,
      page: 1,
    }),
    queryFn: ({ signal }) =>
      metersApi.search(propertyId, { roomId, page: 1, pageSize: 20 }, signal),
    enabled: allowed,
  });
  if (!allowed) return null;

  const meters =
    query.data?.items.filter((meter) => meter.status !== 'replaced') ?? [];

  return (
    <Card className="min-w-0 p-card">
      <PageSection
        title={t('billing:metersOfTheRoom')}
        actions={
          can('billing.manage')
            ? [
                {
                  id: 'add-meter',
                  kind: 'command',
                  label: t('billing:addMeter'),
                  icon: <Plus aria-hidden="true" />,
                  onSelect: () => setCreating(true),
                },
              ]
            : undefined
        }
      >
        <div className="space-y-form border-t pt-form">
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
          {query.data && meters.length === 0 && (
            <p className="text-body text-muted-foreground">
              {t('billing:theRoomHasNoMetersYet')}
            </p>
          )}
          <ul className="space-y-2">
            {meters.map((meter) => (
              <li
                key={meter.id}
                className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-md border p-3"
              >
                <div className="min-w-0 space-y-1">
                  <Link
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    to={meterDetailHref(propertyId, meter.id)}
                  >
                    {meter.code}
                  </Link>
                  <p className="text-metadata text-muted-foreground">
                    {utilityLabel(meter.utility, t)}
                    {meter.latestReadingValue !== null &&
                      ` · ${t('billing:latestReadingShort', {
                        value: format.reading(meter.latestReadingValue),
                        unit: readingUnit(meter.utility),
                      })}`}
                  </p>
                </div>
                <StatusBadge
                  label={meterStatusLabel(meter.status, t)}
                  tone={meterStatusTone(meter.status)}
                />
              </li>
            ))}
          </ul>
        </div>
      </PageSection>
      {creating && (
        <CreateMeterDialog
          propertyId={propertyId}
          room={{ id: roomId, code: roomCode }}
          close={() => setCreating(false)}
        />
      )}
    </Card>
  );
};
