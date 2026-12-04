import {
  calculateTotalCost,
  utcToday,
  validateReservationDates,
} from '@rentflow/shared';
import { useState } from 'react';

function addUtcDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function useReservationDraft(dailyRate: number) {
  const today = utcToday();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(() => addUtcDays(today, 3));
  const dates = validateReservationDates(startDate, endDate, today);
  const total = dates.ok ? calculateTotalCost(dailyRate, dates.days) : null;

  return {
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    dates,
    total,
  };
}

export function formatCents(cents: number) {
  const whole = Math.trunc(cents / 100);
  const fraction = String(Math.abs(cents % 100)).padStart(2, '0');
  return `$${whole}.${fraction}`;
}
