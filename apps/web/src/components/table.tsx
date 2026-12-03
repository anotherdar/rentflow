import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn.js';

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left">
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-surface-container-high text-on-surface-variant">
        {children}
      </tr>
    </thead>
  );
}

export function Th({
  className,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        'px-gutter-lg py-gutter-md font-body text-label-sm font-semibold whitespace-nowrap uppercase',
        className,
      )}
      {...props}
    />
  );
}

export function Td({
  className,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        'px-gutter-lg py-gutter-md align-middle whitespace-nowrap',
        className,
      )}
      {...props}
    />
  );
}
