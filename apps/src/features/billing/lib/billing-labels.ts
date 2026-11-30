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
