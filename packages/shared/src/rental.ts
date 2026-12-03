const isoDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const millisecondsPerDay = 86_400_000;

export type ReservationDateValidation =
  | { ok: true; days: number }
  | {
      ok: false;
      reason: 'INVALID_DATE' | 'END_NOT_AFTER_START' | 'START_IN_PAST';
    };

export function parseIsoDate(value: string): Date | null {
  const match = isoDatePattern.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function utcToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function validateReservationDates(
  startDate: string,
  endDate: string,
  today: string,
): ReservationDateValidation {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (!start || !end || !parseIsoDate(today)) {
    return { ok: false, reason: 'INVALID_DATE' };
  }

  if (startDate < today) {
    return { ok: false, reason: 'START_IN_PAST' };
  }

  const days = (end.getTime() - start.getTime()) / millisecondsPerDay;
  if (!Number.isInteger(days) || days < 1) {
    return { ok: false, reason: 'END_NOT_AFTER_START' };
  }

  return { ok: true, days };
}

export function calculateTotalCost(dailyRate: number, days: number): number {
  if (!Number.isInteger(dailyRate) || dailyRate < 1) {
    throw new Error('dailyRate must be a positive integer');
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('days must be a positive integer');
  }

  return dailyRate * days;
}
