import { Link } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { LayoutDashboard, RefreshCw, TriangleAlert, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { getAccessToken } from '@/lib/session.js';

export function ErrorRecoveryPage({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation();
  const signedIn = Boolean(getAccessToken());
  const ref = errorRef(error);

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-surface text-on-surface">
      <header className="flex items-center justify-between gap-gutter-md border-b border-surface-container-high bg-surface px-section py-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <img
            src="/logo.png"
            alt=""
            className="size-9 shrink-0 rounded object-cover"
          />
          <div className="flex flex-col">
            <span className="font-display text-title-md text-on-surface">
              RentFlow
            </span>
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('nav.backOffice')}
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-gutter-sm rounded-full border border-primary/40 bg-primary-container px-gutter-md py-gutter-xs text-on-primary-container">
          <WifiOff className="size-4 text-primary" aria-hidden="true" />
          <span className="font-label text-label-sm">
            {t('errorRecovery.badge')}
          </span>
        </span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-gutter-xl px-section py-section">
        <section className="flex w-full max-w-xl flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-xl shadow-none">
          <div className="flex flex-col items-center gap-gutter-md text-center">
            <div
              className="flex size-14 items-center justify-center rounded-md border border-surface-container-high bg-surface shadow-none"
              aria-hidden="true"
            >
              <TriangleAlert className="size-7 text-primary" />
            </div>
            <div className="flex flex-col items-center gap-gutter-xs">
              <h1 className="font-display text-headline-lg text-balance text-on-surface">
                {t('errorRecovery.title')}
              </h1>
              <p className="max-w-md font-body text-body-md text-pretty text-on-surface-variant">
                {t('errorRecovery.body')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-md">
            <Button type="button" onClick={reset}>
              <RefreshCw aria-hidden="true" />
              {t('common.tryAgain')}
            </Button>
            <Button
              variant="secondary"
              render={
                <Link to={signedIn ? '/dashboard' : '/login'} />
              }
            >
              <LayoutDashboard aria-hidden="true" />
              {signedIn
                ? t('errorRecovery.dashboard')
                : t('auth.submit')}
            </Button>
          </div>
        </section>

        <footer>
          <p className="text-center font-body text-body-sm tabular-nums text-on-surface-variant">
            {t('errorRecovery.help', { ref })}
          </p>
        </footer>
      </main>

      <div className="h-gutter-lg" aria-hidden="true" />
    </div>
  );
}

function errorRef(error: unknown): string {
  const text = error instanceof Error ? `${error.name}:${error.message}` : 'error';
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) | 0;
  }
  return `RF-${(Math.abs(hash) % 10000).toString().padStart(4, '0')}`;
}
