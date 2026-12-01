import type { Service } from '../api/billing-contracts';
import type {
  ChargeLine,
  ContractCharges,
  PeriodCharges,
} from '../api/charge-contracts';
import { utilityValues, type Utility } from '../api/meter-contracts';
import type { ReadingSheet, SheetRow } from '../api/period-contracts';

export type QuantityRow = {
  key: string;
  contract: ContractCharges;
  line: ChargeLine;
  usage: ContractCharges['usages'][number] | undefined;
};

/**
 * What a row shows for one utility: the period-end reading it enters, the reading its Contract
 * closed on when it ended inside the period, or a Meter the Room still lacks.
 */
export type MeterFigure =
  | { kind: 'reading'; utility: Utility; row: SheetRow }
  | {
      kind: 'closed';
      utility: Utility;
      from: string;
      value: string;
      units: string;
    }
  | { kind: 'no_meter'; utility: Utility };

/**
 * One row of the month: a Contract of the period, or a Room nobody holds at the period end
 * whose Meters still need their reading. Each period-end reading belongs to one row only.
 */
export type FigureRow = {
  key: string;
  roomId: string;
  roomCode: string;
  contract: ContractCharges | undefined;
  meters: MeterFigure[];
  quantities: QuantityRow[];
  missingReadings: number;
  missingQuantities: number;
  /** Everything left before the row can be finalized or is complete. */
  left: number;
  finalized: boolean;
};

/** Every quantity a Contract is charged by, with what was entered for it. */
const quantityRows = (contract: ContractCharges): QuantityRow[] =>
  contract.charges
    .filter((line) => line.method === 'quantity')
    .map((line) => ({
      key: `${contract.contractId}:${line.serviceId}`,
      contract,
      line,
      usage: contract.usages.find((item) => item.serviceId === line.serviceId),
    }));

/** Quantities not entered yet on Contracts still open; the server charges them as zero. */
export const missingQuantities = (charges: PeriodCharges) =>
  charges.contracts
    .flatMap(quantityRows)
    .filter((row) => !row.usage && !row.contract.finalized).length;

/** The same rule the server uses for who owes the period-end reading. */
const endedInPeriod = (contract: ContractCharges, endDate: string) =>
  contract.actualEndDate !== null && contract.actualEndDate <= endDate;

const byUtility = (a: MeterFigure, b: MeterFigure) =>
  utilityValues.indexOf(a.utility) - utilityValues.indexOf(b.utility);

/**
 * The month's figures, one row per Contract, in the order of a walk through the house: by
 * Room, earlier Contracts first. Readings come from the reading sheet and everything else from
 * the charges, so both stay the server's.
 */
export const figureRows = (
  sheet: ReadingSheet,
  charges: PeriodCharges | undefined,
  services: readonly Service[] | undefined,
): FigureRow[] => {
  const endDate = sheet.period.endDate;

  const utilityOf = (serviceId: string): Utility | undefined => {
    const category = services?.find(
      (service) => service.id === serviceId,
    )?.category;

    return category === 'other' ? undefined : category;
  };

  const sheetOf = (roomId: string) =>
    sheet.rows.filter((row) => row.roomId === roomId);
  const readingsOf = (rows: SheetRow[]): MeterFigure[] =>
    rows.map((row) => ({ kind: 'reading', utility: row.utility, row }));
  const missingOf = (rows: SheetRow[]) =>
    rows.filter((row) => row.required && row.readingId === null).length;

  const contracts = charges?.contracts ?? [];
  // A Room's period-end readings go to the Contract still there at the end, else to the Room.
  const holders = new Map<string, ContractCharges>();
  for (const contract of contracts)
    if (!endedInPeriod(contract, endDate) && !holders.has(contract.roomId))
      holders.set(contract.roomId, contract);

  const rows: FigureRow[] = contracts.map((contract) => {
    const holds = holders.get(contract.roomId) === contract;
    const own = holds ? sheetOf(contract.roomId) : [];
    const meters = readingsOf(own);

    for (const line of contract.charges) {
      const utility = utilityOf(line.serviceId);
      const last = line.segments.at(-1);
      if (holds || line.method !== 'metered_room' || !utility || !last)
        continue;
      meters.push({
        kind: 'closed',
        utility,
        from: line.segments[0]!.fromValue,
        value: last.toValue,
        units: String(
          line.segments.reduce(
            (sum, segment) => sum + BigInt(segment.units),
            0n,
          ),
        ),
      });
    }

    for (const blocker of contract.blockers) {
      const utility = utilityOf(blocker.serviceId);
      if (blocker.code === 'no_meter' && utility)
        meters.push({ kind: 'no_meter', utility });
    }

    const quantities = quantityRows(contract);
    const missingReadings = missingOf(own);
    const unentered = contract.finalized
      ? 0
      : quantities.filter((row) => !row.usage).length;
    // A missing reading is counted from the sheet, so its blocker is not counted twice.
    const otherBlockers = contract.blockers.filter(
      (blocker) => blocker.code !== 'missing_reading',
    ).length;

    return {
      key: contract.contractId,
      roomId: contract.roomId,
      roomCode: contract.roomCode,
      contract,
      meters: meters.sort(byUtility),
      quantities,
      missingReadings,
      missingQuantities: unentered,
      left: missingReadings + unentered + otherBlockers,
      finalized: contract.finalized,
    };
  });

  // Rooms no Contract holds at the period end still need a reading when one is required.
  const rooms = new Map(sheet.rows.map((row) => [row.roomId, row.roomCode]));

  for (const [roomId, roomCode] of rooms) {
    if (holders.has(roomId)) continue;
    const own = sheetOf(roomId);
    if (!own.some((row) => row.required || row.readingId !== null)) continue;
    const missingReadings = missingOf(own);
    rows.push({
      key: `room:${roomId}`,
      roomId,
      roomCode,
      contract: undefined,
      meters: readingsOf(own).sort(byUtility),
      quantities: [],
      missingReadings,
      missingQuantities: 0,
      left: missingReadings,
      finalized: false,
    });
  }

  // Within a Room: Contracts that ended first by their end date, then the one at the end.
  const order = (row: FigureRow) =>
    row.contract && endedInPeriod(row.contract, endDate)
      ? row.contract.actualEndDate!
      : '9999-12-31';

  return rows.sort(
    (a, b) =>
      a.roomCode.localeCompare(b.roomCode, undefined, { numeric: true }) ||
      order(a).localeCompare(order(b)),
  );
};

/** The quantity services of the period, one table column each, in a stable order. */
export const quantityServices = (rows: readonly FigureRow[]) => {
  const seen = new Map<string, string>();
  for (const row of rows)
    for (const quantity of row.quantities)
      seen.set(quantity.line.serviceId, quantity.line.serviceCode);

  return [...seen.entries()]
    .sort(([, a], [, b]) => a.localeCompare(b))
    .map(([serviceId, serviceCode]) => ({ serviceId, serviceCode }));
};

/** How a row is named to the user: its Room and, when it has one, its Contract. */
export const rowLabel = (row: FigureRow) =>
  row.contract
    ? `${row.roomCode} · ${row.contract.contractCode}`
    : row.roomCode;
