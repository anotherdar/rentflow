import { expect, it } from 'vitest';
import { calculateTotalCost, validateReservationDates } from './rental.js';

it('counts whole days between start and end', () => {
  const result = validateReservationDates(
    '2030-01-01',
    '2030-01-03',
    '2029-12-01',
  );

  expect(result).toEqual({ ok: true, days: 2 });
});

it('rejects impossible, reversed, and past reservation dates', () => {
  expect(
    validateReservationDates('2030-02-31', '2030-03-02', '2029-12-01'),
  ).toEqual({
    ok: false,
    reason: 'INVALID_DATE',
  });
  expect(
    validateReservationDates('2030-01-03', '2030-01-01', '2029-12-01'),
  ).toEqual({
    ok: false,
    reason: 'END_NOT_AFTER_START',
  });
  expect(
    validateReservationDates('2030-01-01', '2030-01-01', '2029-12-01'),
  ).toEqual({
    ok: false,
    reason: 'END_NOT_AFTER_START',
  });
  expect(
    validateReservationDates('2020-01-01', '2020-01-03', '2030-01-01'),
  ).toEqual({
    ok: false,
    reason: 'START_IN_PAST',
  });
});

it('calculates total cost from the daily rate and duration', () => {
  expect(calculateTotalCost(4500, 2)).toBe(9000);
});
