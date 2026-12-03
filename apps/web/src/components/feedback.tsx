import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@/components/ui/alert.js';
import { Button } from '@/components/ui/button.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty.js';
import { Spinner } from '@/components/ui/spinner.js';

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex items-center gap-gutter-sm rounded-md border border-surface-container-high bg-surface-container px-gutter-lg py-section font-body text-body-md text-on-surface-variant"
    >
      <Spinner aria-hidden="true" role="presentation" />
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
    <Empty className="items-start rounded-md border border-solid border-surface-container-high bg-surface-container px-gutter-lg py-section text-left">
      <EmptyHeader className="items-start">
        <EmptyTitle className="font-display text-title-md text-on-surface">
          {title}
        </EmptyTitle>
        <EmptyDescription className="font-body text-body-md text-on-surface-variant">
          {description}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Alert
      variant="destructive"
      className="flex flex-col items-start gap-gutter-md border-error/40 bg-surface-container px-gutter-lg py-gutter-lg"
    >
      <AlertDescription className="font-body text-body-md text-error">
        {message}
      </AlertDescription>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('common.tryAgain')}
        </Button>
      ) : null}
    </Alert>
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
  const { t } = useTranslation();
  if (isLoading) {
    return skeleton ?? <LoadingState label={loadingLabel} />;
  }
  if (isError) {
    return (
      <ErrorState
        message={errorMessage ?? t('common.loadError')}
        onRetry={onRetry}
      />
    );
  }
  if (isEmpty) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }
  return children;
}
