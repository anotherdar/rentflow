import { useQueryClient } from '@tanstack/react-query';
import { Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { clearSession } from '@/lib/session.js';

export function ClientBlockedScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  function logout() {
    clearSession();
    queryClient.clear();
    window.location.assign('/login');
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-surface px-gutter-md py-gutter-xl sm:px-gutter-xl sm:py-section">
      <LanguageMenu className="absolute top-gutter-md right-gutter-md sm:top-gutter-xl sm:right-gutter-xl" />
      <section className="flex w-full max-w-md flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:p-gutter-xl">
        <header className="flex flex-col items-center gap-gutter-md text-center">
          <img
            src="/logo.png"
            alt=""
            className="size-12 rounded-md object-cover"
          />
          <div
            className="flex size-16 items-center justify-center rounded-md border border-surface-container-high bg-surface"
            aria-hidden="true"
          >
            <Smartphone className="size-8 text-primary" />
          </div>
          <div className="flex flex-col items-center gap-gutter-sm">
            <h1 className="font-display text-headline-lg text-on-surface">
              {t('auth.clientTitle')}
            </h1>
            <p className="max-w-xs font-body text-body-md text-on-surface-variant">
              {t('auth.clientBody')}
            </p>
          </div>
        </header>
        <Button type="button" size="lg" className="w-full" onClick={logout}>
          {t('nav.signOut')}
        </Button>
      </section>
    </main>
  );
}
