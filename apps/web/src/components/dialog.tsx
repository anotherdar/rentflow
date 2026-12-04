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
    'inset-x-0 bottom-0 max-h-[92vh] w-full gap-gutter-lg overflow-hidden rounded-t-md p-gutter-lg max-lg:data-open:slide-in-from-bottom max-lg:data-closed:slide-out-to-bottom lg:inset-auto lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-h-[90vh] lg:w-[calc(100%-48px)] lg:max-w-xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-md lg:p-gutter-xl lg:data-open:zoom-in-95 lg:data-closed:zoom-out-95',
  drawer:
    'inset-x-0 bottom-0 max-h-[92vh] w-full gap-gutter-lg overflow-hidden rounded-t-md p-gutter-lg max-lg:data-open:slide-in-from-bottom max-lg:data-closed:slide-out-to-bottom lg:inset-y-gutter-sm lg:right-0 lg:left-auto lg:max-h-none lg:w-[min(36rem,calc(100%-0.5rem))] lg:rounded-l-md lg:rounded-r-none lg:border-r-0 lg:p-gutter-xl lg:data-open:slide-in-from-right lg:data-closed:slide-out-to-right',
} as const;

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  layout = 'modal',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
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
        <header className="flex shrink-0 items-start justify-between gap-gutter-md border-b border-surface-container-high pb-gutter-md">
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
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer ? (
          <footer className="shrink-0 border-t border-surface-container-high pt-gutter-md">
            {footer}
          </footer>
        ) : null}
      </DialogContent>
    </DialogRoot>
  );
}
