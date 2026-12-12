const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Midnight (UTC) of the given date, so "late" is judged by calendar day.
function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Fine for returning a book after its due date.
 *
 * - Returning on or before the due date (any time that day) costs 0.
 * - Every full calendar day after the due date adds `ratePerDay`.
 * - The result is rounded to 2 decimals (money).
 *
 * Pure function: no database, no clock, so it is trivial to test.
 */
export function calculateFine(dueDate: Date, returnDate: Date, ratePerDay: number): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative number');
  }

  const daysLate = Math.round((startOfUtcDay(returnDate) - startOfUtcDay(dueDate)) / MS_PER_DAY);
  if (daysLate <= 0) return 0;

  return Math.round(daysLate * ratePerDay * 100) / 100;
}