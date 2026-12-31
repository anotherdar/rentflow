import { Link } from '@tanstack/react-router';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { Field, Input } from '@/components/field.js';
import { useLogin } from './use-login.js';

export function LoginPage() {
  const { t } = useTranslation();
  const { showPassword, setShowPassword, form, login, banner, submit } =
    useLogin();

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
          onSubmit={form.handleSubmit(submit)}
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
          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={login.isPending}
          >
            {t('auth.submit')}
          </Button>
        </form>
        <footer className="flex flex-col items-center gap-gutter-sm border-t border-surface-container-high pt-gutter-md text-on-surface-variant">
          <p className="font-body text-body-md">
            {t('auth.noAccount')}{' '}
            <Link
              to="/register"
              className="font-headline text-label-lg text-primary"
            >
              {t('auth.register')}
            </Link>
          </p>
          <div className="flex items-center justify-center gap-gutter-xs">
            <Shield className="size-4" aria-hidden="true" />
            <span className="font-body text-body-sm">{t('auth.footer')}</span>
          </div>
          <div className="flex items-center justify-center gap-gutter-md">
            <Link
              to="/plans"
              className="font-headline text-label-lg text-primary"
            >
              {t('plan.seePlans')}
            </Link>
            <Link
              to="/terms"
              className="font-headline text-label-lg text-primary"
            >
              {t('auth.terms')}
            </Link>
            <Link
              to="/privacy"
              className="font-headline text-label-lg text-primary"
            >
              {t('auth.privacy')}
            </Link>
          </div>
        </footer>
      </section>
    </main>
  );
}
