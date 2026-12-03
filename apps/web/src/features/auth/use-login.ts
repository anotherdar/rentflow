import { useLogin as useLoginMutation, useMe } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { zMsg } from '@/i18n/message.js';
import { errorMessage } from '@/lib/error-message.js';
import { clearSession, getAccessToken, setAccessToken } from '@/lib/session.js';

const loginSchema = z.object({
  email: z.string().trim().email(zMsg('validation.email')),
  password: z.string().min(1, zMsg('validation.passwordRequired')),
});

type LoginValues = z.infer<typeof loginSchema>;

function loginBanner(
  formError: string | null,
  reason: 'expired' | 'forbidden' | undefined,
  t: (key: string) => string,
): string | null {
  if (formError) return formError;
  if (reason === 'expired') return t('auth.sessionExpired');
  if (reason === 'forbidden') return t('auth.adminsOnly');
  return null;
}

export function useLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const token = getAccessToken();
  const me = useMe({ enabled: Boolean(token), retry: false });
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (me.data && me.data.role !== 'ADMIN') clearSession();
  }, [me.data]);

  useEffect(() => {
    if (me.data?.role === 'ADMIN') {
      void navigate({ to: '/dashboard' });
    }
  }, [me.data, navigate]);

  const login = useLoginMutation({
    onSuccess: async (result) => {
      if (result.user.role !== 'ADMIN') {
        setFormError(t('auth.adminsOnly'));
        return;
      }
      setAccessToken(result.accessToken);
      await navigate({ to: '/dashboard' });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  const reason =
    search.reason === 'expired' || search.reason === 'forbidden'
      ? search.reason
      : undefined;
  const banner = loginBanner(formError, reason, t);

  function submit(values: LoginValues) {
    setFormError(null);
    login.mutate(values);
  }

  return { showPassword, setShowPassword, form, login, banner, submit };
}
