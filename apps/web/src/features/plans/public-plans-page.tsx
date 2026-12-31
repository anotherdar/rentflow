import type { BillingCycle } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';
import { PlanCards } from './plan-cards.js';

const faqs = [
  'cash',
  'clients',
  'start',
  'cycle',
  'grace',
  'contact',
] as const;

export function PublicPlansPage() {
  const { t } = useTranslation();
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY');
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="flex items-center justify-between border-b border-surface-container-high px-gutter-lg py-gutter-md">
        <Link to="/login" className="font-display text-title-md">
          RentFlow
        </Link>
        <LanguageMenu />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-xl px-gutter-lg py-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <h1 className="font-display text-headline-lg">{t('plan.publicTitle')}</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {t('plan.publicLine')}
          </p>
        </header>
        <PlanCards cycle={cycle} onCycle={setCycle} />
        <p className="font-body text-body-md">{t('plan.cash')}</p>
        <p className="font-body text-body-md">{t('plan.contact')}</p>
        <section className="flex flex-col gap-gutter-md">
          {faqs.map((faq) => (
            <article key={faq}>
              <h2 className="font-headline text-title-md">
                {t(`plan.faq.${faq}Title`)}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {t(`plan.faq.${faq}Body`)}
              </p>
            </article>
          ))}
        </section>
        <Link
          to="/register"
          className="font-headline text-label-lg text-primary"
        >
          {t('plan.createAgency')}
        </Link>
      </main>
    </div>
  );
}
