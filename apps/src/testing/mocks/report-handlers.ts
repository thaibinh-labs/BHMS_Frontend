import { http } from 'msw';

import {
  operationalContractsRequestSchema,
  operationalOccupantsRequestSchema,
  operationalRoomsRequestSchema,
  operationalSummaryRequestSchema,
  type OperationalContractRow,
  type OperationalFigures,
  type OperationalOccupantRow,
  type OperationalRoomRow,
  type RoomStatus,
} from '@/features/reports/api/report-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { businessToday } from '@/lib/business-date';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  fixtureIds,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';
import { execute, fail, validate } from './mock-results';

const id = (kind: number, index: number) =>
  `${kind}0000000-0000-4000-8000-${String(index).padStart(12, '0')}`;

const addDays = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
};

type Dataset = {
  rooms: OperationalRoomRow[];
  contracts: OperationalContractRow[];
  occupants: (OperationalOccupantRow & { tenantName: string })[];
};

/**
 * Two Properties with the figures the dashboard scenarios need: a mix of Room statuses, active
 * Contracts of which some end within 30 days, a Contract with no planned end, and Rooms that
 * hold two Occupants. Dates follow today, so "ending soon" stays true on any day.
 */
export const buildReportDataset = (today = businessToday()): Dataset => {
  const layout: Record<
    string,
    { code: string; name: string; statuses: RoomStatus[] }
  > = {
    [fixtureIds.propertyA]: {
      code: 'A',
      name: 'Khu trọ An Bình',
      statuses: [
        ...Array<RoomStatus>(8).fill('occupied'),
        'pending_move_in',
        'available',
        'available',
        'inactive',
      ],
    },
    [fixtureIds.propertyB]: {
      code: 'B',
      name: 'Khu trọ với tên dài để kiểm tra giao diện và lựa chọn phạm vi hoạt động',
      statuses: [
        'occupied',
        'occupied',
        'occupied',
        'available',
        'available',
        'inactive',
      ],
    },
  };
  // Days from today to the planned end of each occupied Room's Contract; null has none.
  const endings = [12, 25, 45, 90, null, 200, 365, 18, 60, 120, 15];
  const rooms: OperationalRoomRow[] = [];
  const contracts: OperationalContractRow[] = [];
  const occupants: Dataset['occupants'] = [];
  let roomIndex = 0;
  let contractIndex = 0;

  for (const [propertyId, { code, name, statuses }] of Object.entries(layout)) {
    statuses.forEach((status, position) => {
      roomIndex += 1;
      const roomId = id(2, roomIndex);
      const occupied = status === 'occupied';
      const twoPeople = occupied && position % 3 === 1;
      rooms.push({
        id: roomId,
        propertyId,
        propertyCode: code,
        propertyName: name,
        code: `${code}${String(position + 101)}`,
        buildingCode: 'B1',
        buildingName: 'Tòa nhà A',
        floorCode: position < 6 ? 'T1' : 'T2',
        floorName: position < 6 ? 'Tầng 1' : 'Tầng 2',
        typeLabel: position % 2 ? 'Phòng đôi' : 'Phòng đơn',
        capacity: position % 2 ? 3 : 2,
        status,
        currentOccupantCount: occupied ? (twoPeople ? 2 : 1) : 0,
      });
      if (!occupied) return;

      contractIndex += 1;
      const contractId = id(3, contractIndex);
      const ending = endings[(contractIndex - 1) % endings.length];
      const roomCode = `${code}${String(position + 101)}`;
      contracts.push({
        id: contractId,
        propertyId,
        propertyCode: code,
        propertyName: name,
        code: `HD-${code}-${String(contractIndex).padStart(3, '0')}`,
        roomId,
        roomCode,
        holderName: `Nguyễn Văn ${String.fromCharCode(64 + contractIndex)}`,
        startDate: addDays(today, -120 - contractIndex),
        plannedEndDate: ending === null ? null : addDays(today, ending),
        status: 'active',
      });

      for (let person = 0; person < (twoPeople ? 2 : 1); person += 1) {
        occupants.push({
          id: id(4, occupants.length + 1),
          propertyId,
          propertyCode: code,
          propertyName: name,
          tenantId: id(5, occupants.length + 1),
          tenantName: `Khách thuê ${occupants.length + 1}`,
          tenantPhone: `09000000${String(occupants.length + 10)}`,
          roomId,
          roomCode,
          contractId,
          contractCode: contracts[contracts.length - 1].code,
          startDate: addDays(today, -120 - contractIndex),
        });
      }
    });
  }

  return { rooms, contracts, occupants };
};

export let reportDataset = buildReportDataset();

export const resetReportFixtures = () => {
  reportDataset = buildReportDataset();
};

const rate = (occupied: number, rentable: number) =>
  rentable === 0 ? '0' : ((occupied * 10000) / rentable / 100).toFixed(2);

const figures = (
  propertyIds: readonly string[],
  today: string,
): OperationalFigures => {
  const rooms = reportDataset.rooms.filter((room) =>
    propertyIds.includes(room.propertyId),
  );
  const count = (status: RoomStatus) =>
    rooms.filter((room) => room.status === status).length;
  const occupied = count('occupied');
  const rentable = rooms.length - count('inactive');
  const horizon = addDays(today, 30);
  const contracts = reportDataset.contracts.filter((contract) =>
    propertyIds.includes(contract.propertyId),
  );

  return {
    totalRooms: rooms.length,
    rentableRooms: rentable,
    availableRooms: count('available'),
    occupiedRooms: occupied,
    pendingMoveInRooms: count('pending_move_in'),
    inactiveRooms: count('inactive'),
    occupancyRate: rate(occupied, rentable),
    activeContracts: contracts.length,
    contractsEndingSoon: contracts.filter(
      (contract) =>
        contract.plannedEndDate !== null &&
        contract.plannedEndDate >= today &&
        contract.plannedEndDate <= horizon,
    ).length,
    currentOccupants: reportDataset.occupants.filter((occupant) =>
      propertyIds.includes(occupant.propertyId),
    ).length,
  };
};

const paged = <T>(items: T[], page = 1, pageSize = 20) => ({
  items: items.slice((page - 1) * pageSize, page * pageSize),
  totalCount: items.length,
  page,
  pageSize,
});

export const createReportHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  /** The Properties the caller may read, narrowed by `selected`; none left means zeros. */
  const scopeOf = (
    request: Request,
    selected: readonly string[] | undefined,
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const actor = fixtureActor(role);
    const can = (propertyId: string, capability: string) =>
      mockPropertyAccess(actor.id, propertyId)?.effectiveCapabilities.includes(
        capability as never,
      ) ?? false;
    const reachable = mockProperties
      .map((property) => property.id)
      .filter((propertyId) => can(propertyId, 'report.operational.read'));
    if (reachable.length === 0) return fail(403, 'forbidden');

    return {
      propertyIds: selected?.length
        ? reachable.filter((propertyId) => selected.includes(propertyId))
        : reachable,
      canReadTenants: (propertyId: string) => can(propertyId, 'tenant.read'),
      canManageContracts: (propertyId: string) =>
        can(propertyId, 'contract.manage'),
    };
  };

  const post = (
    route: string,
    answer: (body: unknown, request: Request) => unknown,
  ) =>
    http.post(`*${route}`, async ({ request }) => {
      const body: unknown = await request.json();

      return execute(() => answer(body, request));
    });

  const stamp = (propertyIds: string[]) => ({
    generatedAt: new Date().toISOString(),
    propertyIds,
  });

  return [
    post(apiRoutes.reports.operationalSummary, (body, request) => {
      const input = validate(operationalSummaryRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const today = businessToday();

      return {
        ...stamp(scope.propertyIds),
        totals: figures(scope.propertyIds, today),
        properties: mockProperties
          .filter((property) => scope.propertyIds.includes(property.id))
          .sort((a, b) => a.code.localeCompare(b.code))
          .map((property) => ({
            propertyId: property.id,
            code: property.code,
            name: property.name,
            figures: figures([property.id], today),
          })),
      };
    }),
    post(apiRoutes.reports.operationalRooms, (body, request) => {
      const input = validate(operationalRoomsRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const rows = reportDataset.rooms
        .filter(
          (room) =>
            scope.propertyIds.includes(room.propertyId) &&
            (!input.status || room.status === input.status) &&
            (!input.typeLabel || room.typeLabel === input.typeLabel),
        )
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            a.code.localeCompare(b.code),
        );

      return {
        ...stamp(scope.propertyIds),
        ...paged(rows, input.page, input.pageSize),
      };
    }),
    post(apiRoutes.reports.operationalContracts, (body, request) => {
      const input = validate(operationalContractsRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const today = businessToday();
      const horizon = addDays(today, 30);
      const rows = reportDataset.contracts
        .filter(
          (contract) =>
            scope.propertyIds.includes(contract.propertyId) &&
            (!input.roomId || contract.roomId === input.roomId) &&
            (!input.startFrom || contract.startDate >= input.startFrom) &&
            (!input.startTo || contract.startDate <= input.startTo) &&
            (!input.endingSoon ||
              (contract.plannedEndDate !== null &&
                contract.plannedEndDate >= today &&
                contract.plannedEndDate <= horizon)),
        )
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            (a.plannedEndDate ?? '9999').localeCompare(
              b.plannedEndDate ?? '9999',
            ) ||
            a.code.localeCompare(b.code),
        )
        .map((contract) => ({
          ...contract,
          holderName: scope.canManageContracts(contract.propertyId)
            ? contract.holderName
            : null,
        }));

      return {
        ...stamp(scope.propertyIds),
        ...paged(rows, input.page, input.pageSize),
      };
    }),
    post(apiRoutes.reports.operationalOccupants, (body, request) => {
      const input = validate(operationalOccupantsRequestSchema, body);
      const scope = scopeOf(request, input.propertyIds);
      const rows = reportDataset.occupants
        .filter(
          (occupant) =>
            scope.propertyIds.includes(occupant.propertyId) &&
            (!input.roomId || occupant.roomId === input.roomId),
        )
        .sort(
          (a, b) =>
            a.propertyCode.localeCompare(b.propertyCode) ||
            a.roomCode.localeCompare(b.roomCode) ||
            a.tenantName.localeCompare(b.tenantName),
        )
        .map((occupant) => ({
          ...occupant,
          tenantName: scope.canReadTenants(occupant.propertyId)
            ? occupant.tenantName
            : null,
          tenantPhone: scope.canReadTenants(occupant.propertyId)
            ? occupant.tenantPhone
            : null,
        }));

      return {
        ...stamp(scope.propertyIds),
        ...paged(rows, input.page, input.pageSize),
      };
    }),
  ];
};
