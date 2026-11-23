const parse = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);

  return { year, month, day };
};

/**
 * The whole number of months a Contract runs, counting the planned end day itself:
 * 2026-12-01 to 2027-11-30 is 12 months. Anything that is not a whole number of months,
 * or a missing or reversed date, gives null, so nothing is guessed.
 */
export const wholeMonths = (start: string, end: string): number | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end))
    return null;
  const after = new Date(`${end}T00:00:00Z`);
  after.setUTCDate(after.getUTCDate() + 1);
  const from = parse(start);
  const to = parse(after.toISOString().slice(0, 10));
  const months = (to.year - from.year) * 12 + (to.month - from.month);

  return to.day === from.day && months > 0 ? months : null;
};

/** A deposit of some months of rent, as digits; null when the rent is not a whole amount. */
export const monthsOfRent = (rent: string, months: number): string | null => {
  const digits = rent.replace(/[\s.,]/g, '');

  return /^\d+$/.test(digits) && Number.isSafeInteger(Number(digits) * months)
    ? String(Number(digits) * months)
    : null;
};
