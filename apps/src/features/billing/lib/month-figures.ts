import type {
  ChargeLine,
  ContractCharges,
  PeriodCharges,
} from '../api/charge-contracts';
import { utilityValues } from '../api/meter-contracts';
import type { ReadingSheet, SheetRow } from '../api/period-contracts';

export type QuantityRow = {
  key: string;
  contract: ContractCharges;
  line: ChargeLine;
  usage: ContractCharges['usages'][number] | undefined;
};

/** What one Room needs each month: its Meters' readings and its Contracts' quantities. */
export type RoomFigures = {
  roomId: string;
  roomCode: string;
  contractCodes: string[];
  meters: SheetRow[];
  quantities: QuantityRow[];
  missingReadings: number;
  missingQuantities: number;
  /** Every Contract of the Room is finalized, so nothing can change. */
  finalized: boolean;
};

/** Every quantity a Contract of the period is charged by. */
const quantityRows = (charges: PeriodCharges): QuantityRow[] =>
  charges.contracts.flatMap((contract) =>
    contract.charges
      .filter((line) => line.method === 'quantity')
      .map((line) => ({
        key: `${contract.contractId}:${line.serviceId}`,
        contract,
        line,
        usage: contract.usages.find(
          (item) => item.serviceId === line.serviceId,
        ),
      })),
  );

/** Quantities not entered yet on Contracts still open; the server charges them as zero. */
export const missingQuantities = (charges: PeriodCharges) =>
  quantityRows(charges).filter((row) => !row.usage && !row.contract.finalized)
    .length;

/**
 * The month's figures room by room, in the order of a walk through the house. Readings come
 * from the reading sheet and quantities from the charges, so both stay the server's.
 */
export const roomFigures = (
  sheet: ReadingSheet,
  charges: PeriodCharges | undefined,
): RoomFigures[] => {
  const rooms = new Map<string, RoomFigures>();

  const roomOf = (roomId: string, roomCode: string) => {
    let room = rooms.get(roomId);

    if (!room) {
      room = {
        roomId,
        roomCode,
        contractCodes: [],
        meters: [],
        quantities: [],
        missingReadings: 0,
        missingQuantities: 0,
        finalized: false,
      };
      rooms.set(roomId, room);
    }

    return room;
  };

  for (const row of sheet.rows) {
    const room = roomOf(row.roomId, row.roomCode);
    room.meters.push(row);
    if (row.required && row.readingId === null) room.missingReadings += 1;
  }

  const contracts = charges?.contracts ?? [];

  for (const contract of contracts) {
    const quantities = quantityRows({ ...charges!, contracts: [contract] });
    if (!quantities.length && !rooms.has(contract.roomId)) continue;
    const room = roomOf(contract.roomId, contract.roomCode);
    room.contractCodes.push(contract.contractCode);
    room.quantities.push(...quantities);
    room.missingQuantities += quantities.filter(
      (row) => !row.usage && !contract.finalized,
    ).length;
  }

  return [...rooms.values()]
    .map((room) => {
      const own = contracts.filter(
        (contract) => contract.roomId === room.roomId,
      );
      room.meters.sort(
        (a, b) =>
          utilityValues.indexOf(a.utility) - utilityValues.indexOf(b.utility),
      );

      return {
        ...room,
        finalized:
          own.length > 0 && own.every((contract) => contract.finalized),
      };
    })
    .sort((a, b) =>
      a.roomCode.localeCompare(b.roomCode, undefined, { numeric: true }),
    );
};

/** The quantity services of the period, one table column each, in a stable order. */
export const quantityServices = (rooms: readonly RoomFigures[]) => {
  const seen = new Map<string, string>();
  for (const room of rooms)
    for (const row of room.quantities)
      seen.set(row.line.serviceId, row.line.serviceCode);

  return [...seen.entries()]
    .sort(([, a], [, b]) => a.localeCompare(b))
    .map(([serviceId, serviceCode]) => ({ serviceId, serviceCode }));
};
