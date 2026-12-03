import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { LanguageMenu } from '@/components/language-switch.js';
import { zMsg } from '@/i18n/message.js';
import { Button } from '@/components/button.js';
import { Field, Input } from '@/components/field.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession, getAccessToken, setAccessToken } from '@/lib/session.js';

const loginSchema = z.object({
  email: z.string().trim().email(zMsg('validation.email')),
  password: z.string().min(1, zMsg('validation.passwordRequired')),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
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

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-surface px-gutter-md py-gutter-xl sm:px-gutter-xl sm:py-section">
      <LanguageMenu className="absolute top-gutter-md right-gutter-md sm:top-gutter-xl sm:right-gutter-xl" />
      <section className="flex w-full max-w-md flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:p-gutter-xl">
        <header className="flex flex-col items-center gap-gutter-md text-center">
          <img
            src="/logo.png"
            alt=""
            className="size-12 rounded-md object-cover"
          />
          <div>
            <h1 className="font-display text-headline-lg">{t('auth.title')}</h1>
            <p className="font-body text-label-md text-on-surface-variant">
              {t('auth.product')}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {t('auth.subtitle')}
            </p>
          </div>
        </header>
        <form
          className="flex flex-col gap-gutter-lg"
          onSubmit={form.handleSubmit((values) => {
            setFormError(null);
            login.mutate(values);
          })}
        >
          {banner ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {banner}
            </p>
          ) : null}
          <Field
            label={t('common.email')}
            error={form.formState.errors.email?.message}
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder="ops@rentflow.io"
              {...form.register('email')}
            />
          </Field>
          <Field
            label={t('common.password')}
            error={form.formState.errors.password?.message}
          >
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={t('auth.passwordPlaceholder')}
                className="pr-12"
                {...form.register('password')}
              />
              <button
                type="button"
                aria-label={
                  showPassword
                    ? t('common.hidePassword')
                    : t('common.showPassword')
                }
                className="absolute top-1/2 right-3 -translate-y-1/2 text-on-surface-variant"
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? (
                  <EyeOff className="size-5" />
                ) : (
                  <Eye className="size-5" />
                )}
              </button>
            </div>
          </Field>
          <Button type="submit" className="w-full" disabled={login.isPending}>
            {login.isPending ? t('auth.submitting') : t('auth.submit')}
          </Button>
        </form>
        <footer className="flex items-center justify-center gap-gutter-xs border-t border-surface-container-high pt-gutter-md text-on-surface-variant">
          <Shield className="size-4" aria-hidden="true" />
          <span className="font-body text-body-sm">{t('auth.footer')}</span>
        </footer>
      </section>
    </main>
  );
}
