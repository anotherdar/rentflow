import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { clearSession } from '@/lib/session.js';
import { useNavigate } from '@tanstack/react-router';

export function PaywallPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-gutter-lg bg-surface px-gutter-lg">
      <h1 className="font-display text-headline-lg">{t('plan.paywallTitle')}</h1>
      <p className="max-w-lg text-center font-body text-body-md text-on-surface-variant">
        {t('plan.paywallBody')}
      </p>
      <Button
        variant="outline"
        onClick={() => {
          clearSession();
          void navigate({ to: '/login' });
        }}
      >
        {t('nav.signOut')}
      </Button>
    </main>
  );
}
