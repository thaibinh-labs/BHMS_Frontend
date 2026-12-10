import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useSession } from '@/lib/session/session-provider';

import { roomStatusValues, type RoomStatus } from '../api/report-contracts';
import { reportsApi } from '../api/reports';
import { reportKeys } from '../api/reports-keys';
import type { OperationalReportId } from '../lib/report-filters';

export const reportPageSize = 20;

export type OperationalReportPage = Awaited<
  ReturnType<
    (typeof reportsApi)[
      | 'operationalRooms'
      | 'operationalContracts'
      | 'operationalOccupants']
  >
>;

export const isRoomStatus = (value: string): value is RoomStatus =>
  (roomStatusValues as readonly string[]).includes(value);

/** The filters one report adds to the shared Property scope. */
export type ReportCriteria = { status: string; endingSoon: boolean };

export const useOperationalReport = (
  report: OperationalReportId,
  propertyIds: readonly string[],
  criteria: ReportCriteria,
  page: number,
) => {
  const { actor } = useSession();
  const scope = propertyIds.join(',');

  return useQuery<OperationalReportPage>({
    queryKey: reportKeys.operationalPage(actor, report, {
      scope,
      criteria: JSON.stringify(criteria),
      page,
    }),
    queryFn: ({ signal }) => {
      const base = {
        ...(propertyIds.length ? { propertyIds: [...propertyIds] } : {}),
        page,
        pageSize: reportPageSize,
      };

      switch (report) {
        case 'rooms':
          return reportsApi.operationalRooms(
            {
              ...base,
              ...(isRoomStatus(criteria.status)
                ? { status: criteria.status }
                : {}),
            },
            signal,
          );
        case 'contracts':
          return reportsApi.operationalContracts(
            { ...base, ...(criteria.endingSoon ? { endingSoon: true } : {}) },
            signal,
          );
        case 'occupants':
          return reportsApi.operationalOccupants(base, signal);
      }
    },
    enabled: Boolean(actor),
    placeholderData: keepPreviousData,
    meta: { feedback: 'silent' },
  });
};
