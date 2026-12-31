import { useCreateOwnerStaff } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input } from '@/components/field.js';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';
import {
  ownerStaffSchema,
  toOwnerStaffWrite,
  type OwnerStaffValues,
} from './owner-staff-schema.js';

export function OwnerStaffForm({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<OwnerStaffValues>({
    resolver: zodResolver(ownerStaffSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '' },
  });
  const create = useCreateOwnerStaff({
    onSuccess: () => {
      notify.success(i18n.t('toast.userCreated'));
      onOpenChange(false);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ fullName: '', email: '', phone: '', password: '' });
    setShowPassword(false);
  }, [open, form]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('owner.createStaffTitle')}
      description={t('owner.createStaffDescription')}
      layout="drawer"
      footer={
        <div className="grid grid-cols-1 gap-gutter-sm lg:ml-auto lg:grid-cols-2 lg:min-w-72">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => onOpenChange(false)}
            disabled={create.isPending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="owner-staff-form"
            className="w-full"
            loading={create.isPending}
          >
            {t('owner.createStaff')}
          </Button>
        </div>
      }
    >
      <form
        id="owner-staff-form"
        className="flex flex-col gap-gutter-md"
        onSubmit={form.handleSubmit((values) =>
          create.mutate({ body: toOwnerStaffWrite(values) }),
        )}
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
      </form>
    </Dialog>
  );
}
