import type { ReactNode } from 'react';
import { cn } from '@/lib/cn.js';

const tones: Record<string, string> = {
  AVAILABLE: 'bg-success-container text-on-success-container',
  RENTED: 'bg-primary-container text-on-primary-container',
  MAINTENANCE: 'bg-error/20 text-error',
  PENDING: 'bg-surface-container-high text-on-surface-variant',
  APPROVED: 'bg-primary-container text-on-primary-container',
  ACTIVE: 'bg-success-container text-on-success-container',
  COMPLETED: 'bg-surface-container-high text-on-surface',
  CANCELLED: 'bg-error/20 text-error',
  VERIFIED: 'bg-success-container text-on-success-container',
  NOT_SUBMITTED: 'bg-surface-container-high text-on-surface-variant',
  SIGNED: 'bg-success-container text-on-success-container',
};

const labels: Record<string, string> = {
  AVAILABLE: 'Available',
  RENTED: 'Rented',
  MAINTENANCE: 'Maintenance',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  VERIFIED: 'Verified',
  NOT_SUBMITTED: 'Not submitted',
  SIGNED: 'Signed',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-gutter-md py-gutter-xs font-body text-label-sm uppercase',
        tones[status] ?? 'bg-surface-container-high text-on-surface',
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-md border border-surface-container-high bg-surface-container shadow-none',
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-gutter-md sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="font-display text-headline-lg text-on-surface">
          {title}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {description}
        </p>
      </div>
      {action}
    </header>
  );
}
