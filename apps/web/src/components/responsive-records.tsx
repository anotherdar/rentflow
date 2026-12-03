import type { ReactNode } from 'react';
import { useCompact } from '@/lib/use-compact.js';

export function ResponsiveRecords({
  table,
  cards,
}: {
  table: ReactNode;
  cards: ReactNode;
}) {
  const compact = useCompact();
  if (compact) {
    return (
      <ul className="flex flex-col divide-y divide-surface-container-high">
        {cards}
      </ul>
    );
  }
  return table;
}
