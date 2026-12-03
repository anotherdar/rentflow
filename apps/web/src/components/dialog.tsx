import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn.js';

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-30 bg-surface/80" />
        <DialogPrimitive.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-30 flex max-h-[90vh] w-[calc(100%-48px)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-gutter-lg overflow-y-auto rounded-md border border-surface-container-high bg-surface-container p-gutter-xl shadow-none',
            className,
          )}
        >
          <header className="flex items-start justify-between gap-gutter-md border-b border-surface-container-high pb-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <DialogPrimitive.Title className="font-display text-headline-md text-on-surface">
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
              aria-label="Close"
              className="inline-flex size-10 items-center justify-center rounded border border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high"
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
