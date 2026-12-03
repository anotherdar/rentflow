export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

export function formatDailyRate(cents: number): string {
  const dollars = cents / 100;
  const amount = Number.isInteger(dollars)
    ? String(dollars)
    : dollars.toFixed(2);
  return `$${amount}/day`;
}

export function formatDate(value: string): string {
  const date =
    value.length === 10 ? new Date(`${value}T00:00:00Z`) : new Date(value);
  return new Intl.DateTimeFormat('en-US', {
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
