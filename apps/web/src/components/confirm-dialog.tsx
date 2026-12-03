import { useTranslation } from 'react-i18next';
import { Button } from './button.js';
import { Dialog } from './dialog.js';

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
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
    >
      {error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      ) : null}
      <footer className="flex flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
        <Button
          variant="secondary"
          className="w-full sm:w-auto"
          onClick={() => onOpenChange(false)}
          disabled={pending}
        >
          {t('common.cancel')}
        </Button>
        <Button
          variant="danger"
          className="w-full sm:w-auto"
          onClick={onConfirm}
          disabled={pending}
        >
          {pending ? t('common.working') : confirmLabel}
        </Button>
      </footer>
    </Dialog>
  );
}
