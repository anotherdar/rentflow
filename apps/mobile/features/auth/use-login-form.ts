import { ApiError, useLogin } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { useSessionStore } from '@/lib/store/session';
import { writeToken } from '@/lib/storage/token';

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

export type LoginValues = z.infer<typeof loginSchema>;

function loginMessage(error: Error, t: (key: string) => string) {
  if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS') {
    return t('auth.invalidCredentials');
  }
  return t('auth.signInFailed');
}

export function useLoginForm() {
  const { t } = useTranslation();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });
  const login = useLogin({
    onSuccess: async (result) => {
      await writeToken(result.accessToken);
      useSessionStore.getState().setSession({
        token: result.accessToken,
        userId: result.user.id,
        role: result.user.role,
      });
    },
    onError: (error) => {
      setFormError(loginMessage(error, t));
    },
  });

  return {
    form,
    formError,
    passwordVisible,
    togglePassword: () => setPasswordVisible((current) => !current),
    submit: form.handleSubmit((values) => {
      if (login.isPending) return;
      setFormError(null);
      login.mutate({
        email: values.email.trim(),
        password: values.password,
      });
    }),
  };
}
