import type { Currency, Reservation, ReservationStatus } from '@rentflow/shared';

const earningStatuses = new Set<ReservationStatus>([
  'APPROVED',
  'ACTIVE',
  'COMPLETED',
]);

export type RevenueTotals = Record<Currency, number>;

export type MonthlyRevenuePoint = {
  month: string;
  label: string;
  DOP: number;
  USD: number;
};

function monthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function monthLabel(key: string, locale: string): string {
  const [year, month] = key.split('-');
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`${year}-${month}-01T00:00:00Z`));
}

export function rentalRevenue(reservations: Reservation[]): RevenueTotals {
  const totals: RevenueTotals = { DOP: 0, USD: 0 };
  for (const reservation of reservations) {
    if (!earningStatuses.has(reservation.status)) {
      continue;
    }
    totals[reservation.currency] += reservation.totalCost;
  }
  return totals;
}

export function monthlyRevenue(
  reservations: Reservation[],
  locale: string,
  now = new Date(),
  months = 6,
): MonthlyRevenuePoint[] {
  const points: MonthlyRevenuePoint[] = [];
  const index = new Map<string, MonthlyRevenuePoint>();

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1),
    );
    const key = monthKey(date);
    const point: MonthlyRevenuePoint = {
      month: key,
      label: monthLabel(key, locale),
      DOP: 0,
      USD: 0,
    };
    points.push(point);
    index.set(key, point);
  }

  for (const reservation of reservations) {
    if (!earningStatuses.has(reservation.status)) {
      continue;
    }
    const key = monthKey(new Date(reservation.createdAt));
    const point = index.get(key);
    if (!point) {
      continue;
    }
    point[reservation.currency] += reservation.totalCost;
  }

  return points;
}
