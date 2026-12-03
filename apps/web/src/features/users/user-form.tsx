import type { PublicUser } from '@rentflow/shared';
import { Camera, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input } from '@/components/field.js';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group.js';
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
  const {
    form,
    role,
    save,
    document,
    setDocument,
    showPassword,
    toggleShowPassword,
    error,
  } = useUserForm(open, user, onOpenChange);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={user ? t('users.editTitle') : t('users.addTitle')}
      description={t('users.formDescription')}
      className="max-w-lg"
    >
      <form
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
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-md text-on-surface-variant">
            {t('common.role')}
          </span>
          <ToggleGroup
            aria-label={t('users.roleGroup')}
            value={[role]}
            onValueChange={(next) => {
              const picked = next.find((item) => item !== role);
              if (picked === 'CLIENT' || picked === 'ADMIN') {
                form.setValue('role', picked, { shouldDirty: true });
              }
            }}
            className="grid w-full grid-cols-2 gap-gutter-xs rounded border border-surface-container-high bg-surface p-gutter-xs"
          >
            {(['CLIENT', 'ADMIN'] as const).map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="h-auto rounded px-gutter-md py-gutter-xs font-body text-label-md text-on-surface-variant hover:text-on-surface aria-pressed:bg-primary aria-pressed:font-headline aria-pressed:text-on-primary"
              >
                {t(`status.${value}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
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
        {role === 'CLIENT' ? (
          <label className="flex cursor-pointer flex-col items-center gap-gutter-xs rounded-md border-2 border-dashed border-surface-container-high bg-surface px-gutter-lg py-gutter-md hover:bg-surface-container-high">
            <Camera className="size-6 text-primary" />
            <span className="font-body text-label-md text-on-surface">
              {t('users.uploadLicense')}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {document ? document.name : t('users.uploadHint')}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => setDocument(event.target.files?.[0] ?? null)}
            />
          </label>
        ) : null}
        {error ? (
          <p role="alert" className="font-body text-body-sm text-error">
            {error}
          </p>
        ) : null}
        <footer className="flex flex-col gap-gutter-md border-t border-surface-container-high pt-gutter-md sm:flex-row sm:items-center sm:justify-between">
          {user && canDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-gutter-xs font-body text-label-md text-error"
            >
              <Trash2 className="size-4" />
              {t('users.delete')}
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center justify-end gap-gutter-sm">
            <Button
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={save.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? t('common.saving') : t('users.save')}
            </Button>
          </div>
        </footer>
      </form>
    </Dialog>
  );
}
