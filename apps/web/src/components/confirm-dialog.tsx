import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog.js';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmVariant = 'destructive',
  pending = false,
  error,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmVariant?: 'destructive' | 'default' | 'success';
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="inset-x-0 bottom-0 top-auto max-h-[92vh] w-full max-w-none translate-none gap-gutter-lg rounded-t-md border border-surface-container-high bg-surface-container p-gutter-lg text-on-surface shadow-none ring-0 lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:w-[calc(100%-48px)] lg:max-w-xl lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-md lg:p-gutter-xl">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle className="font-display text-headline-md text-on-surface">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="font-body text-body-md text-on-surface-variant">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p role="alert" className="font-body text-body-sm text-error">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter className="mx-0 mb-0 flex-col-reverse gap-gutter-sm rounded-none border-0 bg-transparent p-0 sm:flex-col-reverse lg:flex-row lg:justify-end">
          <Button
            variant="secondary"
            className="w-full lg:w-auto"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant={confirmVariant}
            className="w-full lg:w-auto"
            onClick={onConfirm}
            loading={pending}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
