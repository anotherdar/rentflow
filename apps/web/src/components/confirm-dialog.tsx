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
  pending = false,
  error,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="inset-x-0 bottom-0 top-auto max-h-[92vh] w-full max-w-none translate-none gap-gutter-lg rounded-t-md border border-surface-container-high bg-surface-container p-gutter-lg text-on-surface shadow-none ring-0 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-48px)] sm:max-w-xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-md sm:p-gutter-xl">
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
        <AlertDialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0">
          <Button
            variant="secondary"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="destructive"
            className="w-full sm:w-auto"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? t('common.working') : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
