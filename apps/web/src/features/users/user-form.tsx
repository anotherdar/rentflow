import { zodResolver } from '@hookform/resolvers/zod';
import type { PublicUser } from '@rentflow/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, Eye, EyeOff, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input } from '@/components/field.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { cn } from '@/lib/cn.js';
import {
  toFormValues,
  toUserWrite,
  userFormSchema,
  type UserFormValues,
} from './schema.js';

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
  const queryClient = useQueryClient();
  const [document, setDocument] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: toFormValues(user),
  });
  const role = form.watch('role');

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(user));
    setDocument(null);
    setShowPassword(false);
  }, [open, user, form]);

  const save = useMutation({
    mutationFn: (values: UserFormValues) => {
      const body = toUserWrite(values);
      const license = values.role === 'CLIENT' ? document : null;
      if (user) return api.updateUser(user.id, body, license);
      return api.createUser(
        {
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          role: body.role,
          password: body.password ?? '',
        },
        license,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      onOpenChange(false);
    },
  });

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
          <div
            role="group"
            aria-label={t('users.roleGroup')}
            className="grid grid-cols-2 gap-gutter-xs rounded border border-surface-container-high bg-surface p-gutter-xs"
          >
            {(['CLIENT', 'ADMIN'] as const).map((value) => {
              const selected = role === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    form.setValue('role', value, { shouldDirty: true })
                  }
                  className={cn(
                    'rounded px-gutter-md py-gutter-xs text-label-md',
                    selected
                      ? 'bg-primary font-headline text-on-primary'
                      : 'font-body text-on-surface-variant hover:text-on-surface',
                  )}
                >
                  {t(`status.${value}`)}
                </button>
              );
            })}
          </div>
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
                showPassword ? t('common.hidePassword') : t('common.showPassword')
              }
              onClick={() => setShowPassword((value) => !value)}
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
        {save.error ? (
          <p role="alert" className="font-body text-body-sm text-error">
            {errorMessage(save.error)}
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
