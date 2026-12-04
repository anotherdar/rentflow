import {
  calculateTotalCost,
  utcToday,
  validateReservationDates,
} from '@rentflow/shared';
import { useState } from 'react';

const defaultStart = '2026-12-04';
const defaultEnd = '2026-12-07';

export function useReservationDraft(dailyRate: number) {
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const today = utcToday();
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
