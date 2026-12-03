import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const minTableWidth = 1024;

export function ResponsiveRecords({
  table,
  cards,
}: {
  table: ReactNode;
  cards: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const needed = useRef(0);
  const [wide, setWide] = useState(false);

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;

    const measure = () => {
      const available = el.parentElement?.clientWidth ?? el.clientWidth;
      if (available < minTableWidth) {
        setWide(false);
        return;
      }
      const tableEl = el.querySelector('table');
      if (tableEl) {
        const previous = tableEl.style.width;
        tableEl.style.width = 'max-content';
        needed.current = tableEl.scrollWidth;
        tableEl.style.width = previous;
      }
      if (needed.current === 0) {
        setWide(true);
        return;
      }
      setWide(needed.current <= available - 16);
    };

    measure();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [table, cards, wide]);

  if (!wide) {
    return (
      <div ref={host} className="min-w-0">
        <ul className="flex flex-col divide-y divide-surface-container-high">
          {cards}
        </ul>
      </div>
    );
  }

  return (
    <div ref={host} className="min-w-0">
      {table}
    </div>
  );
}
