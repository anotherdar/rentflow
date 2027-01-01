import { Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';

const pages = {
  terms: [
    'who',
    'role',
    'account',
    'rental',
    'rules',
    'plans',
    'content',
    'use',
    'third',
    'availability',
    'liability',
    'suspend',
    'owner',
    'law',
    'changes',
    'contact',
  ],
  privacy: [
    'who',
    'law',
    'collect',
    'why',
    'roles',
    'share',
    'host',
    'license',
    'owner',
    'billing',
    'device',
    'security',
    'rights',
    'close',
    'children',
    'changes',
    'contact',
  ],
} as const;

export function LegalPage({
  page,
  embed,
  lang,
}: {
  page: keyof typeof pages;
  embed?: true;
  lang?: 'es' | 'en';
}) {
  const { t, i18n } = useTranslation();
  const sections = pages[page];

  useEffect(() => {
    if (!lang) return;
    if (i18n.language.startsWith(lang)) return;
    void i18n.changeLanguage(lang);
  }, [i18n, lang]);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {embed ? null : (
        <header className="sticky top-0 z-20 flex items-center justify-between gap-gutter-md border-b border-surface-container-high bg-surface-container px-gutter-lg py-gutter-md">
          <Link
            to="/"
            aria-label={t('auth.title')}
            className="flex items-center gap-gutter-md"
          >
            <img
              src="/logo.png"
              alt=""
              className="size-9 shrink-0 rounded object-cover"
            />
            <span className="font-display text-title-md text-on-surface">
              RentFlow
            </span>
          </Link>
          <div className="flex items-center gap-gutter-md">
            <Link
              to="/plans"
              className="font-headline text-label-lg text-primary"
            >
              {t('plan.seePlans')}
            </Link>
            <LanguageMenu />
          </div>
        </header>
      )}
      <main className="flex-1 px-gutter-md py-gutter-xl sm:px-gutter-xl sm:py-section">
        <article className="mx-auto flex w-full max-w-2xl flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:p-gutter-xl">
          <header className="flex flex-col gap-gutter-sm">
            <h1 className="font-display text-headline-lg text-on-surface">
              {t(`${page}.title`)}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {t(`${page}.updated`)}
            </p>
          </header>
          {sections.map((section) => (
            <section key={section} className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-title-md text-on-surface">
                {t(`${page}.${section}Title`)}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                {t(`${page}.${section}Body`)}
              </p>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
