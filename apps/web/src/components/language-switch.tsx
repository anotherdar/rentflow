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

const locales = ['es', 'en'] as const;

export function LanguageMenu({ className }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const active = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'es';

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
