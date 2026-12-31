import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge.js';
import { Card } from '@/components/ui/card.js';
import { cn } from '@/lib/cn.js';

const tones: Record<string, string> = {
  AVAILABLE: 'bg-success-container text-on-success-container',
  RENTED: 'bg-primary-container text-on-primary-container',
  INSPECTION: 'bg-surface-container-high text-on-surface-variant',
  CLEANING: 'bg-surface-container-high text-on-surface-variant',
  MAINTENANCE: 'bg-error/20 text-error',
  PENDING: 'bg-surface-container-high text-on-surface-variant',
  APPROVED: 'bg-success-container text-on-success-container',
  ACTIVE: 'bg-success-container text-on-success-container',
  INACTIVE: 'bg-surface-container-high text-on-surface-variant',
  COMPLETED: 'bg-surface-container-high text-on-surface',
  CANCELLED: 'bg-error/20 text-error',
  VERIFIED: 'bg-success-container text-on-success-container',
  MISSING: 'bg-surface-container-high text-on-surface-variant',
  NOT_SUBMITTED: 'bg-surface-container-high text-on-surface-variant',
  SIGNED: 'bg-success-container text-on-success-container',
  SUSPENDED: 'bg-error/20 text-error',
  LOCKED: 'bg-error/20 text-error',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  return (
    <Badge
      variant="ghost"
      className={cn(
        'h-auto rounded-full border-0 px-gutter-sm py-0.5 font-body text-label-sm leading-none uppercase',
        tones[status] ?? 'bg-surface-container-high text-on-surface',
      )}
    >
      {status in tones ? t(`status.${status}`) : status}
    </Badge>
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
    <Card
      className={cn(
        'min-w-0 gap-0 overflow-hidden rounded-md border border-surface-container-high bg-surface-container py-0! text-inherit shadow-none ring-0!',
        className,
      )}
    >
      {children}
    </Card>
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
    <header className="flex shrink-0 items-start justify-between gap-gutter-md">
      <div className="min-w-0">
        <h1 className="font-display text-headline-md text-on-surface lg:text-headline-lg">
          {title}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          {description}
        </p>
      </div>
      {action ? (
        <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:border-t max-lg:border-surface-container-high max-lg:bg-surface max-lg:px-gutter-lg max-lg:py-gutter-md max-lg:[&_button]:w-full lg:shrink-0">
          {action}
        </div>
      ) : null}
    </header>
  );
}

export function PageFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('flex min-h-0 flex-1 flex-col gap-gutter-xl', className)}
    >
      {children}
    </div>
  );
}

export function PageScroll({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-h-0 flex-1 overflow-y-auto', className)}>
      <div className="flex flex-col gap-gutter-xl pb-24 lg:pb-section">
        {children}
      </div>
    </div>
  );
}
