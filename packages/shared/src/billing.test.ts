import { expect, it } from 'vitest';
import {
  billingStatusFor,
  dealDailyRate,
  periodEndInclusive,
  vehicleCapFor,
} from './billing.js';

it('ends a monthly period on the day before the next month', () => {
  expect(periodEndInclusive('2026-01-15', 'MONTHLY')).toBe('2026-02-14');
  expect(periodEndInclusive('2026-01-31', 'MONTHLY')).toBe('2026-02-27');
});

it('keeps grace for 7 days after the paid-until date', () => {
  expect(billingStatusFor('FLEET', '2026-01-01', '2026-01-01')).toBe('CURRENT');
  expect(billingStatusFor('FLEET', '2026-01-01', '2026-01-08')).toBe('GRACE');
  expect(billingStatusFor('FLEET', '2026-01-01', '2026-01-09')).toBe(
    'PAST_DUE',
  );
  expect(billingStatusFor('FREE', null, '2026-01-09')).toBe('CURRENT');
});

it('drops a fraction of a cent from the deal daily rate', () => {
  expect(dealDailyRate(4500, 10)).toBe(4050);
  expect(dealDailyRate(100, 33)).toBe(67);
  expect(vehicleCapFor('PLUS', 120)).toBe(120);
  expect(vehicleCapFor('FLEET', null)).toBe(25);
});
