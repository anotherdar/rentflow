import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { zMsg } from '@/i18n/message.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession, getAccessToken, setAccessToken } from '@/lib/session.js';

const loginSchema = z.object({
  email: z.string().trim().email(zMsg('validation.email')),
  password: z.string().min(1, zMsg('validation.passwordRequired')),
});

type LoginValues = z.infer<typeof loginSchema>;

export function useLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const token = getAccessToken();
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me(),
    enabled: Boolean(token),
    retry: false,
  });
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

  const login = useMutation({
    mutationFn: (values: LoginValues) => api.login(values),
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
  const banner =
    formError ??
    (reason === 'expired'
      ? t('auth.sessionExpired')
      : reason === 'forbidden'
        ? t('auth.adminsOnly')
        : null);

  function submit(values: LoginValues) {
    setFormError(null);
    login.mutate(values);
  }

  return { showPassword, setShowPassword, form, login, banner, submit };
}
