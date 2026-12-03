import type { ReactNode } from 'react';
import { Button } from './button.js';

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="rounded-md border border-surface-container-high bg-surface-container px-gutter-lg py-section font-body text-body-md text-on-surface-variant"
    >
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-md border border-surface-container-high bg-surface-container px-gutter-lg py-section">
      <h2 className="font-display text-title-md text-on-surface">{title}</h2>
      <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
        {description}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-gutter-md rounded-md border border-error/40 bg-surface-container px-gutter-lg py-gutter-lg"
    >
      <p className="font-body text-body-md text-error">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function QueryBody({
  isLoading,
  isError,
  errorMessage,
  isEmpty,
  loadingLabel,
  skeleton,
  emptyTitle,
  emptyDescription,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isEmpty: boolean;
  loadingLabel: string;
  skeleton?: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (isLoading) {
    return skeleton ?? <LoadingState label={loadingLabel} />;
  }
  if (isError) {
    return (
      <ErrorState
        message={errorMessage ?? 'Could not load this page.'}
        onRetry={onRetry}
      />
    );
  }
  if (isEmpty) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return children;
}
