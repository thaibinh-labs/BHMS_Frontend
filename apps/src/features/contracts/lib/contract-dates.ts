const parse = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);

  return { year, month, day };
};

/** A deposit of some months of rent, as digits; null when the rent is not a whole amount. */
export const monthsOfRent = (rent: string, months: number): string | null => {
  const digits = rent.replace(/[\s.,]/g, '');

  return /^\d+$/.test(digits) && Number.isSafeInteger(Number(digits) * months)
    ? String(Number(digits) * months)
    : null;
};

const dayMs = 86_400_000;

const addMonths = (
  from: { year: number; month: number; day: number },
  k: number,
) => {
  const index = from.year * 12 + (from.month - 1) + k;
  const year = Math.floor(index / 12);
  const month = index % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  return Date.UTC(year, month, Math.min(from.day, last));
};

/**
 * How long a Contract runs as years, months and days, counting the planned end day itself:
 * 2026-11-01 to 2027-10-31 is one year. A short month clamps to its last day. A missing or
 * reversed date gives null, so nothing is guessed.
 */
export const contractDuration = (
  start: string,
  end: string,
): { years: number; months: number; days: number } | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end))
    return null;
  const from = parse(start);
  const after = Date.parse(`${end}T00:00:00Z`) + dayMs;
  if (!(after > Date.UTC(from.year, from.month - 1, from.day))) return null;

  let months = 0;
  while (addMonths(from, months + 1) <= after) months += 1;
  const days = Math.round((after - addMonths(from, months)) / dayMs);

  return { years: Math.floor(months / 12), months: months % 12, days };
};
