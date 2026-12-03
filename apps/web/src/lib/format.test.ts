import { expect, it } from 'vitest';
import { formatDailyRate, formatMoney } from './format.js';

it('formats cents with the currency from the API', () => {
  const dollars = formatMoney(4500, 'USD');
  const pesos = formatMoney(4500, 'DOP');
  expect(dollars).toMatch(/45\.00/);
  expect(pesos).toMatch(/45\.00/);
  expect(dollars).not.toBe(pesos);
  expect(formatDailyRate(4500, 'DOP')).toBe(`${pesos}/día`);
});
