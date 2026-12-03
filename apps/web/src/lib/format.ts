import type { Currency } from '@rentflow/shared';
import i18n from '@/i18n/index.js';

function locale(): string {
  return i18n.language.startsWith('en') ? 'en-US' : 'es-MX';
}

export function formatMoney(cents: number, currency: Currency): string {
  return new Intl.NumberFormat(locale(), {
    style: 'currency',
    currency,
  }).format(cents / 100);
}

export function formatDailyRate(cents: number, currency: Currency): string {
  return i18n.t('format.perDay', {
    amount: formatMoney(cents, currency),
  });
}

export function formatDate(value: string): string {
  const date =
    value.length === 10 ? new Date(`${value}T00:00:00Z`) : new Date(value);
  return new Intl.DateTimeFormat(locale(), {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatDateRange(start: string, end: string): string {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function shortId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

export function percent(count: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((count / total) * 100);
}
