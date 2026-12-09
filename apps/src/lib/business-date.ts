export const businessTimeZone = 'Asia/Ho_Chi_Minh';

/** Today's calendar date in the business time zone, as `YYYY-MM-DD`. */
export const businessToday = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: businessTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

/** A `YYYY-MM-DD` string that is a real calendar date. */
export const isCalendarDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

/** `YYYY-MM` as the month the user reads, `11/2026`. */
export const monthLabel = (month: string) => {
  const [year, number] = month.split('-');

  return `${number}/${year}`;
};

/** The `YYYY-MM` month `delta` months after `month`. */
export const shiftMonth = (month: string, delta: number) => {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + (number - 1) + delta;

  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};
