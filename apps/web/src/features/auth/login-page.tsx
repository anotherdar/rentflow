import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/button.js';
import { Field, Input } from '@/components/field.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import { clearSession, getAccessToken, setAccessToken } from '@/lib/session.js';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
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
        setFormError('This back office is for administrators only.');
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
      ? 'Your session expired. Sign in again.'
      : reason === 'forbidden'
        ? 'This back office is for administrators only.'
        : null);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-gutter-md py-gutter-xl sm:px-gutter-xl sm:py-section">
      <section className="flex w-full max-w-md flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:p-gutter-xl">
        <header className="flex flex-col items-center gap-gutter-md text-center">
          <img
            src="/logo.png"
            alt=""
            className="size-12 rounded-md object-cover"
          />
          <div>
            <h1 className="font-display text-headline-lg">
              RentFlow Back Office
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Sign in to manage fleet, bookings, and contracts.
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
          <Field label="Email" error={form.formState.errors.email?.message}>
            <Input
              type="email"
              autoComplete="email"
              placeholder="ops@rentflow.io"
              {...form.register('email')}
            />
          </Field>
          <Field
            label="Password"
            error={form.formState.errors.password?.message}
          >
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pr-12"
                {...form.register('password')}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
            {login.isPending ? 'Signing in…' : 'Sign In to Dashboard'}
          </Button>
        </form>
        <footer className="flex items-center justify-center gap-gutter-xs border-t border-surface-container-high pt-gutter-md text-on-surface-variant">
          <Shield className="size-4" aria-hidden="true" />
          <span className="font-body text-body-sm">
            Admin and fleet staff access only
          </span>
        </footer>
      </section>
    </main>
  );
}
