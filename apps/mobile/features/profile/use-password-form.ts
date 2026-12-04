import { ApiError, useChangePassword } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .check((context) => {
    if (context.value.newPassword === context.value.confirmPassword) return;
    context.issues.push({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'mismatch',
      input: context.value.confirmPassword,
    });
  });

export type PasswordValues = z.infer<typeof passwordSchema>;

function passwordMessage(error: Error, t: (key: string) => string) {
  if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
    return t('password.wrongCurrent');
  }
  return t('password.updateFailed');
}

export function usePasswordForm() {
  const { t } = useTranslation();
  const [formError, setFormError] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });
  const changePassword = useChangePassword({
    onSuccess: () => {
      form.reset();
      setFormError(null);
      setSucceeded(true);
    },
    onError: (error) => {
      setSucceeded(false);
      setFormError(passwordMessage(error, t));
    },
  });

  return {
    form,
    formError,
    succeeded,
    visible,
    toggle: (field: keyof typeof visible) => {
      setVisible((current) => ({ ...current, [field]: !current[field] }));
    },
    submit: form.handleSubmit((values) => {
      if (changePassword.isPending) return;
      setFormError(null);
      setSucceeded(false);
      changePassword.mutate({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    }),
  };
}
