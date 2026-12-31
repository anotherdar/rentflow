import { Link } from '@tanstack/react-router';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageMenu } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { Field, Input, Textarea } from '@/components/field.js';
import { useRegister } from './use-register.js';

export function RegisterPage() {
  const { t } = useTranslation();
  const { showPassword, setShowPassword, form, register, formError, submit } =
    useRegister();

  return (
    <main className="relative flex min-h-screen items-start justify-center bg-surface px-gutter-md py-gutter-xl sm:px-gutter-xl sm:py-section">
      <LanguageMenu className="absolute top-gutter-md right-gutter-md sm:top-gutter-xl sm:right-gutter-xl" />
      <section className="flex w-full max-w-md flex-col gap-gutter-xl rounded-md border border-surface-container-high bg-surface-container p-gutter-lg shadow-none sm:p-gutter-xl">
        <header className="flex flex-col items-center gap-gutter-md text-center">
          <img
            src="/logo.png"
            alt=""
            className="size-12 rounded-md object-cover"
          />
          <div>
            <h1 className="font-display text-headline-lg">
              {t('register.title')}
            </h1>
            <p className="font-body text-label-md text-on-surface-variant">
              {t('register.product')}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {t('register.subtitle')}
            </p>
          </div>
        </header>
        <form
          className="flex flex-col gap-gutter-lg"
          onSubmit={form.handleSubmit(submit)}
        >
          {formError ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {formError}
            </p>
          ) : null}
          <Field
            label={t('register.agencyName')}
            error={form.formState.errors.name?.message}
          >
            <Input
              autoComplete="organization"
              placeholder={t('register.agencyNamePlaceholder')}
              {...form.register('name')}
            />
          </Field>
          <Field
            label={t('register.slug')}
            error={form.formState.errors.slug?.message}
          >
            <Input
              className="font-mono"
              autoCapitalize="none"
              placeholder={t('register.slugPlaceholder')}
              {...form.register('slug')}
            />
          </Field>
          <Field
            label={t('register.phone')}
            error={form.formState.errors.phone?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder={t('register.phonePlaceholder')}
              {...form.register('phone')}
            />
          </Field>
          <Field
            label={t('register.email')}
            error={form.formState.errors.email?.message}
          >
            <Input
              type="email"
              autoComplete="email"
              placeholder={t('register.emailPlaceholder')}
              {...form.register('email')}
            />
          </Field>
          <Field
            label={t('register.address')}
            error={form.formState.errors.address?.message}
          >
            <Input
              autoComplete="street-address"
              placeholder={t('register.addressPlaceholder')}
              {...form.register('address')}
            />
          </Field>
          <Field
            label={t('register.city')}
            error={form.formState.errors.city?.message}
          >
            <Input
              autoComplete="address-level2"
              placeholder={t('register.cityPlaceholder')}
              {...form.register('city')}
            />
          </Field>
          <Field
            label={t('register.hours')}
            error={form.formState.errors.hours?.message}
          >
            <Textarea
              rows={3}
              placeholder={t('register.hoursPlaceholder')}
              {...form.register('hours')}
            />
          </Field>
          <Field
            label={t('register.fullName')}
            error={form.formState.errors.fullName?.message}
          >
            <Input
              autoComplete="name"
              placeholder={t('register.fullNamePlaceholder')}
              {...form.register('fullName')}
            />
          </Field>
          <Field
            label={t('register.loginEmail')}
            error={form.formState.errors.loginEmail?.message}
          >
            <Input
              type="email"
              autoComplete="username"
              placeholder={t('register.loginEmailPlaceholder')}
              {...form.register('loginEmail')}
            />
          </Field>
          <Field
            label={t('common.password')}
            error={form.formState.errors.password?.message}
          >
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder={t('register.passwordPlaceholder')}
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
          <Field
            label={t('register.principalPhone')}
            error={form.formState.errors.principalPhone?.message}
          >
            <Input
              type="tel"
              autoComplete="tel"
              placeholder={t('register.principalPhonePlaceholder')}
              {...form.register('principalPhone')}
            />
          </Field>
          <label className="flex items-start gap-gutter-md">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-primary"
              {...form.register('privacyAccepted')}
            />
            <span className="font-body text-body-md text-on-surface">
              {t('register.privacy')}
            </span>
          </label>
          {form.formState.errors.privacyAccepted?.message ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {form.formState.errors.privacyAccepted.message}
            </p>
          ) : null}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={register.isPending}
          >
            {t('register.submit')}
          </Button>
        </form>
        <footer className="flex flex-col items-center gap-gutter-sm border-t border-surface-container-high pt-gutter-md text-on-surface-variant">
          <p className="font-body text-body-md">
            {t('register.haveAccount')}{' '}
            <Link
              to="/login"
              className="font-headline text-label-lg text-primary"
            >
              {t('auth.submit')}
            </Link>
          </p>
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
