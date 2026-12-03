import type { ReactNode } from 'react';
import { cn } from '@/lib/cn.js';

const tones: Record<string, string> = {
  AVAILABLE: 'bg-success-container text-on-success-container',
  RENTED: 'bg-primary-container text-on-primary-container',
  MAINTENANCE: 'bg-error/20 text-error',
  PENDING: 'bg-surface-container-high text-on-surface-variant',
  APPROVED: 'bg-primary-container text-on-primary-container',
  ACTIVE: 'bg-success-container text-on-success-container',
  INACTIVE: 'bg-surface-container-high text-on-surface-variant',
  COMPLETED: 'bg-surface-container-high text-on-surface',
  CANCELLED: 'bg-error/20 text-error',
  VERIFIED: 'bg-success-container text-on-success-container',
  MISSING: 'bg-surface-container-high text-on-surface-variant',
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
  INACTIVE: 'Inactive',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  VERIFIED: 'Verified',
  MISSING: 'Missing',
  NOT_SUBMITTED: 'Not submitted',
  SIGNED: 'Signed',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-gutter-sm py-0.5 font-body text-label-sm leading-none uppercase',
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
        'min-w-0 overflow-hidden rounded-md border border-surface-container-high bg-surface-container shadow-none',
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
      <div className="min-w-0">
        <h1 className="font-display text-headline-md text-on-surface sm:text-headline-lg">
          {title}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {description}
        </p>
      </div>
      {action ? (
        <div className="w-full shrink-0 sm:w-auto [&_button]:w-full sm:[&_button]:w-auto">
          {action}
        </div>
      ) : null}
    </header>
  );
}
