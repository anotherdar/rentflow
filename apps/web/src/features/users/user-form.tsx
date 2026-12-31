import type { PublicUser } from '@rentflow/shared';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input } from '@/components/field.js';
import { useUserForm } from './use-user-form.js';

export function UserFormDialog({
  open,
  user,
  canDelete,
  onDelete,
  onOpenChange,
}: {
  open: boolean;
  user: PublicUser | null;
  canDelete: boolean;
  onDelete: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const { form, save, showPassword, toggleShowPassword } = useUserForm(
    open,
    user,
    onOpenChange,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={user ? t('users.editTitle') : t('users.addTitle')}
      description={t('users.formDescription')}
      layout="drawer"
      footer={
        <div className="flex flex-col gap-gutter-md lg:flex-row lg:items-center lg:justify-between">
          {user && canDelete ? (
            <Button type="button" variant="destructive" onClick={onDelete}>
              <Trash2 className="size-4" />
              {t('users.delete')}
            </Button>
          ) : (
            <span />
          )}
          <div className="grid grid-cols-1 gap-gutter-sm lg:grid-cols-2 lg:w-auto lg:min-w-72">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => onOpenChange(false)}
              disabled={save.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="user-form"
              className="w-full"
              loading={save.isPending}
            >
              {t('users.save')}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id="user-form"
        className="flex flex-col gap-gutter-md"
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
      >
        <Field
          label={t('common.fullName')}
          error={form.formState.errors.fullName?.message}
        >
          <Input
            placeholder={t('users.namePlaceholder')}
            {...form.register('fullName')}
          />
        </Field>
        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
          <Field
            label={t('users.email')}
            error={form.formState.errors.email?.message}
          >
            <Input
              type="email"
              placeholder={t('users.emailPlaceholder')}
              {...form.register('email')}
            />
          </Field>
          <Field
            label={t('users.phone')}
            error={form.formState.errors.phone?.message}
          >
            <Input
              type="tel"
              className="font-mono"
              placeholder={t('users.phonePlaceholder')}
              {...form.register('phone')}
            />
          </Field>
        </div>
        <Field
          label={t('users.tempPassword')}
          error={form.formState.errors.password?.message}
        >
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={t('users.tempPasswordPlaceholder')}
              className="pr-10"
              {...form.register('password')}
            />
            <button
              type="button"
              aria-label={
                showPassword
                  ? t('common.hidePassword')
                  : t('common.showPassword')
              }
              onClick={toggleShowPassword}
              className="absolute top-1/2 right-2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </Field>
        {user ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            {t('users.keepPassword')}
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
