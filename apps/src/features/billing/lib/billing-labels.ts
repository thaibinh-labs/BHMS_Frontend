import type { StatusTone } from '@/components/data-display';
import type { Translate } from '@/lib/i18n/resources';

import type {
  CalculationMethod,
  ChargeTiming,
  PolicySeries,
  PolicyVersion,
  ServiceCategory,
  VersionStatus,
} from '../api/billing-contracts';
import type {
  MeterStatus,
  ReadingContext,
  Utility,
} from '../api/meter-contracts';
import type { PeriodStatus, RejectionReason } from '../api/period-contracts';

export const categoryLabel = (category: ServiceCategory, t: Translate) =>
  ({
    electricity: t('billing:electricity'),
    water: t('billing:water'),
    other: t('billing:otherService'),
  })[category];

export const timingLabel = (timing: ChargeTiming, t: Translate) =>
  timing === 'prepaid' ? t('billing:prepaid') : t('billing:arrears');

export const timingHelp = (timing: ChargeTiming, t: Translate) =>
  timing === 'prepaid' ? t('billing:prepaidHelp') : t('billing:arrearsHelp');

/**
 * Where a charge is worked out and billed: prepaid amounts go on that month's invoice with
 * the rent (DEC-089); arrears are settled in the period, where readings and quantities are
 * typed, and billed the month after. Also the order the service list groups by.
 */
export const chargeFlow = (
  timing: ChargeTiming,
  method: CalculationMethod | undefined,
) =>
  !method
    ? undefined
    : method === 'not_applicable'
      ? 'none'
      : method === 'included'
        ? 'included'
        : timing === 'prepaid'
          ? 'invoice'
          : method === 'metered_room'
            ? 'readings'
            : method === 'quantity'
              ? 'quantity'
              : 'period';

export type ChargeFlow = NonNullable<ReturnType<typeof chargeFlow>>;

export const chargeFlowValues: readonly ChargeFlow[] = [
  'readings',
  'quantity',
  'period',
  'invoice',
  'included',
  'none',
];

export const chargeFlowLabel = (flow: ChargeFlow, t: Translate) =>
  ({
    readings: t('billing:flowReadings'),
    quantity: t('billing:flowQuantity'),
    period: t('billing:flowPeriod'),
    invoice: t('billing:flowInvoice'),
    included: t('billing:flowIncluded'),
    none: t('billing:flowNone'),
  })[flow];

export const methodLabel = (method: CalculationMethod, t: Translate) =>
  ({
    metered_room: t('billing:methodMeteredRoom'),
    fixed_per_room: t('billing:methodFixedPerRoom'),
    fixed_per_person: t('billing:methodFixedPerPerson'),
    quantity: t('billing:methodQuantity'),
    included: t('billing:methodIncluded'),
    not_applicable: t('billing:methodNotApplicable'),
  })[method];

export const methodHelp = (method: CalculationMethod, t: Translate) =>
  ({
    metered_room: t('billing:methodMeteredRoomHelp'),
    fixed_per_room: t('billing:methodFixedPerRoomHelp'),
    fixed_per_person: t('billing:methodFixedPerPersonHelp'),
    quantity: t('billing:methodQuantityHelp'),
    included: t('billing:methodIncludedHelp'),
    not_applicable: t('billing:methodNotApplicableHelp'),
  })[method];

export const versionStatusLabel = (status: VersionStatus, t: Translate) =>
  ({
    draft: t('billing:versionDraft'),
    active: t('billing:versionActive'),
    cancelled: t('billing:versionCancelled'),
  })[status];

export const versionStatusTone = (status: VersionStatus): StatusTone =>
  status === 'active'
    ? 'success'
    : status === 'cancelled'
      ? 'destructive'
      : 'secondary';

/** The unit a price is quoted in, by method and, for a metered price, by utility. */
export const priceUnit = (
  method: CalculationMethod,
  category: ServiceCategory,
  t: Translate,
) =>
  ({
    metered_room:
      category === 'water' ? t('billing:perCubicMetre') : t('billing:perKwh'),
    quantity: t('billing:perUnit'),
    fixed_per_room: t('billing:perRoomPerMonth'),
    fixed_per_person: t('billing:perPersonPerMonth'),
    included: '',
    not_applicable: '',
  })[method];

/** `YYYY-MM` as the month the user reads, `11/2026`. */
export const monthLabel = (month: string) => {
  const [year, number] = month.split('-');

  return `${number}/${year}`;
};

/** The current business month, `YYYY-MM`. */
export const monthOf = (date: string) => date.slice(0, 7);

/**
 * The version a month uses: the active one with the latest start month not after it. The
 * server applies the same rule when it charges; this only shows it.
 */
export const versionInEffect = (
  series: PolicySeries,
  month: string,
): PolicyVersion | undefined =>
  series.versions
    .filter(
      (version) => version.status === 'active' && version.startMonth <= month,
    )
    .sort((a, b) => b.startMonth.localeCompare(a.startMonth))[0];

export const utilityLabel = (utility: Utility, t: Translate) =>
  utility === 'water' ? t('billing:water') : t('billing:electricity');

/** The unit an index is read in; fixed by the utility. */
export const readingUnit = (utility: Utility) =>
  utility === 'water' ? 'm³' : 'kWh';

export const meterStatusLabel = (status: MeterStatus, t: Translate) =>
  ({
    active: t('billing:meterActive'),
    inactive: t('billing:meterInactive'),
    replaced: t('billing:meterReplaced'),
  })[status];

export const meterStatusTone = (status: MeterStatus): StatusTone =>
  status === 'active' ? 'success' : 'secondary';

export const readingContextLabel = (context: ReadingContext, t: Translate) =>
  ({
    initial: t('billing:contextInitial'),
    periodic: t('billing:contextPeriodic'),
    move_in: t('billing:contextMoveIn'),
    move_out: t('billing:contextMoveOut'),
    replacement_out: t('billing:contextReplacementOut'),
    replacement_in: t('billing:contextReplacementIn'),
  })[context];

export const periodStatusLabel = (status: PeriodStatus, t: Translate) =>
  status === 'finalized'
    ? t('billing:periodFinalized')
    : t('billing:periodOpen');

export const periodStatusTone = (status: PeriodStatus): StatusTone =>
  status === 'finalized' ? 'secondary' : 'information';

export const rejectionLabel = (reason: RejectionReason, t: Translate) =>
  ({
    meter_not_found: t('billing:rejectMeterNotFound'),
    meter_not_active: t('billing:rejectMeterNotActive'),
    repeated_in_request: t('billing:rejectRepeated'),
    already_recorded: t('billing:rejectAlreadyRecorded'),
    date_invalid: t('billing:rejectDateInvalid'),
    value_invalid: t('billing:rejectValueInvalid'),
  })[reason];

/** The day after a `YYYY-MM-DD` date, without going through time zones. */
export const nextDay = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));

  return next.toISOString().slice(0, 10);
};

/** The last day of the month a `YYYY-MM-DD` date is in. */
export const monthEnd = (date: string) => {
  const [year, month] = date.split('-').map(Number);

  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};
