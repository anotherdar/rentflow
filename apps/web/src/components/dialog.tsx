import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  Dialog as DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog.js';
import { cn } from '@/lib/cn.js';

const layouts = {
  modal:
    'inset-x-0 bottom-0 max-h-[92vh] w-full gap-gutter-lg overflow-y-auto rounded-t-md p-gutter-lg sm:inset-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[90vh] sm:w-[calc(100%-48px)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-md sm:p-gutter-xl',
  drawer:
    'inset-x-0 bottom-0 max-h-[92vh] w-full gap-gutter-lg overflow-hidden rounded-t-md p-gutter-lg lg:inset-y-gutter-sm lg:right-0 lg:left-auto lg:h-auto lg:max-h-none lg:w-[min(36rem,calc(100%-0.5rem))] lg:rounded-l-md lg:rounded-r-none lg:border-r-0 lg:p-gutter-xl',
} as const;

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  layout = 'modal',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  layout?: keyof typeof layouts;
}) {
  const { t } = useTranslation();
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(layouts[layout], className)}
      >
        <header className="flex items-start justify-between gap-gutter-md border-b border-surface-container-high pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <DialogTitle className="font-display text-headline-md wrap-break-word text-on-surface">
              {title}
            </DialogTitle>
            {description ? (
              <DialogDescription className="font-body text-body-md text-on-surface-variant">
                {description}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">{title}</DialogDescription>
            )}
          </div>
          <DialogClose
            aria-label={t('common.close')}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high"
          >
            <X className="size-5" />
          </DialogClose>
        </header>
        {children}
      </DialogContent>
    </DialogRoot>
  );
}
