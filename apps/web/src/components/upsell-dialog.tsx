import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';

export function UpsellDialog({
  open,
  message,
  onOpenChange,
}: {
  open: boolean;
  message: string;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('plan.seePlans')}
      description={message}
      footer={
        <div className="flex flex-col gap-gutter-sm sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button nativeButton={false} render={<Link to="/plan" />}>
            {t('plan.seePlans')}
          </Button>
        </div>
      }
    >
      <></>
    </Dialog>
  );
}
