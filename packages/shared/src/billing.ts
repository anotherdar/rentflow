import { parseIsoDate, utcToday } from './rental.js';

export const agencyPlans = ['FREE', 'FLEET', 'PLUS'] as const;
export type AgencyPlan = (typeof agencyPlans)[number];

export const billingCycles = ['MONTHLY', 'SEMIANNUAL', 'YEARLY'] as const;
export type BillingCycle = (typeof billingCycles)[number];

export const billingStatuses = ['CURRENT', 'GRACE', 'PAST_DUE'] as const;
export type BillingStatus = (typeof billingStatuses)[number];

export const paymentKinds = ['PLAN', 'BOOST', 'CAMPAIGN', 'LATE_FEE'] as const;
export type PaymentKind = (typeof paymentKinds)[number];

export const planCaps = {
  FREE: { vehicles: 5, staff: 1, boosts: 0, deals: 0, campaigns: 0 },
  FLEET: { vehicles: 25, staff: 4, boosts: 1, deals: 2, campaigns: 1 },
  PLUS: { vehicles: 100, staff: 11, boosts: 5, deals: 10, campaigns: 2 },
} as const;

export function vehicleCapFor(
  plan: AgencyPlan,
  vehicleCap: number | null,
): number {
  if (vehicleCap !== null) return vehicleCap;
  return planCaps[plan].vehicles;
}

export function addUtcDays(isoDate: string, days: number): string {
  const date = parseIsoDate(isoDate);
  if (!date) throw new Error('Invalid date');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function addUtcMonths(isoDate: string, months: number): string {
  const date = parseIsoDate(isoDate);
  if (!date) throw new Error('Invalid date');
  const day = date.getUTCDate();
  const next = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1),
  );
  const lastDay = new Date(
    Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0),
  ).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next.toISOString().slice(0, 10);
}

export function periodEndInclusive(
  startDate: string,
  cycle: BillingCycle,
): string {
  if (cycle === 'MONTHLY') return addUtcDays(addUtcMonths(startDate, 1), -1);
  if (cycle === 'SEMIANNUAL') return addUtcDays(addUtcMonths(startDate, 6), -1);
  return addUtcDays(addUtcMonths(startDate, 12), -1);
}

export function billingStatusFor(
  plan: AgencyPlan,
  planEndsAt: string | null,
  today: string = utcToday(),
): BillingStatus {
  if (plan === 'FREE' || !planEndsAt) return 'CURRENT';
  if (today <= planEndsAt) return 'CURRENT';
  if (today <= addUtcDays(planEndsAt, 7)) return 'GRACE';
  return 'PAST_DUE';
}

export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return startA <= endB && startB <= endA;
}

export function dateInRange(
  date: string,
  startsAt: string,
  endsAt: string,
): boolean {
  return date >= startsAt && date <= endsAt;
}

export function dealDailyRate(dailyRate: number, percentOff: number): number {
  if (!Number.isInteger(dailyRate) || dailyRate < 1) {
    throw new Error('dailyRate must be a positive integer');
  }
  if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 90) {
    throw new Error('percentOff must be an integer from 1 to 90');
  }
  return Math.trunc((dailyRate * (100 - percentOff)) / 100);
}
