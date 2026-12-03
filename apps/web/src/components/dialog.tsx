import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn.js';

const layouts = {
  modal:
    'fixed inset-x-0 bottom-0 z-30 flex max-h-[92vh] w-full flex-col gap-gutter-lg overflow-y-auto rounded-t-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:inset-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[90vh] sm:w-[calc(100%-48px)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-md sm:p-gutter-xl',
  drawer:
    'fixed inset-x-0 bottom-0 z-30 flex max-h-[92vh] w-full flex-col gap-gutter-lg overflow-hidden rounded-t-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none md:inset-y-gutter-sm md:right-0 md:left-auto md:h-auto md:max-h-none md:w-[min(36rem,calc(100%-0.5rem))] md:rounded-l-md md:rounded-r-none md:border-r-0 md:p-gutter-xl',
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
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-30 bg-surface/80" />
        <DialogPrimitive.Content className={cn(layouts[layout], className)}>
          <header className="flex items-start justify-between gap-gutter-md border-b border-surface-container-high pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <DialogPrimitive.Title className="font-display text-headline-md wrap-break-word text-on-surface">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="font-body text-body-md text-on-surface-variant">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label={t('common.close')}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </header>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
