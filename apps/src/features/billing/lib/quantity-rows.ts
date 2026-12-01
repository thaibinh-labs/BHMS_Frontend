import type {
  ChargeLine,
  ContractCharges,
  PeriodCharges,
} from '../api/charge-contracts';

export type QuantityRow = {
  key: string;
  contract: ContractCharges;
  line: ChargeLine;
  usage: ContractCharges['usages'][number] | undefined;
};

/** Every quantity a Contract of the period is charged by, room by room. */
export const quantityRows = (charges: PeriodCharges): QuantityRow[] =>
  [...charges.contracts]
    .sort((a, b) =>
      a.roomCode.localeCompare(b.roomCode, undefined, { numeric: true }),
    )
    .flatMap((contract) =>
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
