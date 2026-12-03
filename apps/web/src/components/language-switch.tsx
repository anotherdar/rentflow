import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.js';
import { cn } from '@/lib/cn.js';

const locales = ['es', 'en'] as const;

function activeLocale(language: string | undefined) {
  return language?.startsWith('en') ? 'en' : 'es';
}

export function LanguageCard() {
  const { i18n, t } = useTranslation();
  const active = activeLocale(i18n.resolvedLanguage);

  return (
    <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
      <div className="flex flex-col gap-gutter-xs border-b border-surface-container-high pb-gutter-md">
        <h2 className="font-headline text-headline-md">
          {t('profile.language')}
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          {t('profile.languageHint')}
        </p>
      </div>
      <div
        role="radiogroup"
        aria-label={t('language.label')}
        className="grid grid-cols-2 gap-gutter-sm"
      >
        {locales.map((locale) => {
          const selected = active === locale;
          return (
            <button
              key={locale}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => {
                void i18n.changeLanguage(locale);
              }}
              className={cn(
                'inline-flex items-center justify-center rounded-md border px-gutter-md py-gutter-md font-headline text-label-lg',
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-surface-container-high bg-surface text-on-surface hover:bg-surface-container-high',
              )}
            >
              {t(`language.${locale}Name`)}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function LanguageMenu({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const active = activeLocale(i18n.resolvedLanguage);

  return (
    <div className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('language.label')}
            />
          }
        >
          <Globe className="size-5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-auto min-w-40 border border-surface-container-high bg-surface-container p-gutter-xs text-on-surface shadow-none ring-0"
        >
          <DropdownMenuRadioGroup
            value={active}
            onValueChange={(locale) => {
              void i18n.changeLanguage(locale);
            }}
          >
            {locales.map((locale) => (
              <DropdownMenuRadioItem
                key={locale}
                value={locale}
                closeOnClick
                label={t(`language.${locale}Name`)}
                className="font-body text-body-md focus:bg-surface-container-high focus:text-on-surface data-checked:text-on-surface"
              >
                {t(`language.${locale}Name`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
