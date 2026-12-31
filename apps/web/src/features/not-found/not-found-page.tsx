import { useMe } from '@rentflow/client';
import { Link } from '@tanstack/react-router';
import { MapPinOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { SessionFrame } from '@/components/session-frame.js';
import { homePath } from '@/lib/home-path.js';
import { getAccessToken } from '@/lib/session.js';

export function NotFoundPage() {
  if (!getAccessToken()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-gutter-md py-section">
        <NotFoundCard signedIn={false} />
      </main>
    );
  }

  return (
    <SessionFrame>
      <div className="flex flex-1 items-center justify-center">
        <NotFoundCard signedIn />
      </div>
    </SessionFrame>
  );
}

function NotFoundCard({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation();
  const me = useMe({ enabled: signedIn, retry: false });
  const home = me.data
    ? homePath(me.data.role, me.data.agencyId)
    : '/dashboard';

  return (
    <section className="flex w-full max-w-lg flex-col items-center gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-xl text-center shadow-none">
      <div
        className="flex size-14 items-center justify-center rounded-md border border-surface-container-high bg-surface"
        aria-hidden="true"
      >
        <MapPinOff className="size-6 text-primary" />
      </div>
      <div className="flex flex-col items-center gap-gutter-xs">
        <p className="font-mono text-mono-md text-primary tabular-nums">
          {t('notFound.code')}
        </p>
        <h1 className="font-display text-headline-lg text-balance text-on-surface">
          {t('notFound.title')}
        </h1>
        <p className="max-w-md font-body text-body-md text-pretty text-on-surface-variant">
          {signedIn ? t('notFound.signedIn') : t('notFound.signedOut')}
        </p>
      </div>
      <footer className="flex w-full items-center pt-gutter-xs">
        <Button
          className="flex-1"
          render={<Link to={signedIn ? home : '/login'} />}
        >
          {signedIn ? t('notFound.dashboard') : t('auth.submit')}
        </Button>
      </footer>
    </section>
  );
}
