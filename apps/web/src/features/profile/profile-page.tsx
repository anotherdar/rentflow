import { useMe } from '@rentflow/client';
import { isOwnerPanel } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageCard } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { ErrorState } from '@/components/feedback.js';
import { ProfileSkeleton } from '@/components/skeleton.js';
import { Field, Input, Textarea } from '@/components/field.js';
import { PageFrame, PageHeader, PageScroll } from '@/components/status.js';
import { errorMessage } from '@/lib/error-message.js';
import { useOwnerProfile } from './use-owner-profile.js';
import { useProfile } from './use-profile.js';

export function ProfilePage() {
  const { t } = useTranslation();
  const me = useMe();

  if (me.isLoading) return <ProfileSkeleton />;
  if (me.error || !me.data) {
    return (
      <ErrorState
        message={
          me.error ? errorMessage(me.error) : t('errors.profileUnavailable')
        }
        onRetry={() => void me.refetch()}
      />
    );
  }
  if (isOwnerPanel(me.data.role, me.data.agencyId)) {
    return <OwnerProfilePage />;
  }
  return <OfficeProfilePage />;
}

function OwnerProfilePage() {
  const { t } = useTranslation();
  const { me, profileForm, passwordForm, saveProfile, changePassword } =
    useOwnerProfile();

  if (me.isLoading) return <ProfileSkeleton />;
  if (me.error || !me.data) {
    return (
      <ErrorState
        message={
          me.error ? errorMessage(me.error) : t('errors.profileUnavailable')
        }
        onRetry={() => void me.refetch()}
      />
    );
  }

  return (
    <PageFrame>
      <PageHeader
        title={t('profile.title')}
        description={t('profile.ownerDescription')}
      />
      <PageScroll>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-gutter-xl">
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-surface-container-high pb-gutter-md">
              <h2 className="font-headline text-headline-md">
                {t('profile.profile')}
              </h2>
              <span className="inline-flex items-center rounded-full bg-primary-container px-gutter-md py-gutter-xs font-body text-label-sm uppercase text-on-primary-container">
                {t(`status.${me.data.role}`)}
              </span>
            </div>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={profileForm.handleSubmit((values) =>
                saveProfile.mutate(values),
              )}
            >
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('common.fullName')}
                  error={profileForm.formState.errors.fullName?.message}
                >
                  <Input {...profileForm.register('fullName')} />
                </Field>
                <Field label={t('common.email')}>
                  <Input value={me.data.email} readOnly aria-readonly="true" />
                </Field>
              </div>
              <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
                <span className="font-body text-body-sm text-on-surface-variant">
                  {t('profile.role', { role: t(`status.${me.data.role}`) })}
                </span>
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={saveProfile.isPending}
                >
                  {t('profile.save')}
                </Button>
              </div>
            </form>
          </section>
          <LanguageCard />
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.legal')}
            </h2>
            <div className="flex flex-col gap-gutter-sm sm:flex-row sm:gap-gutter-lg">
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
          </section>
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.security')}
            </h2>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={passwordForm.handleSubmit((values) =>
                changePassword.mutate(values),
              )}
            >
              <Field
                label={t('profile.currentPassword')}
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder={t('profile.currentPlaceholder')}
                  {...passwordForm.register('currentPassword')}
                />
              </Field>
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('profile.newPassword')}
                  error={passwordForm.formState.errors.newPassword?.message}
                >
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('profile.newPlaceholder')}
                    {...passwordForm.register('newPassword')}
                  />
                </Field>
                <Field
                  label={t('profile.confirmPassword')}
                  error={passwordForm.formState.errors.confirmPassword?.message}
                >
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('profile.confirmPlaceholder')}
                    {...passwordForm.register('confirmPassword')}
                  />
                </Field>
              </div>
              <div className="flex sm:justify-end">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={changePassword.isPending}
                >
                  {t('profile.update')}
                </Button>
              </div>
            </form>
          </section>
        </div>
      </PageScroll>
    </PageFrame>
  );
}

function OfficeProfilePage() {
  const { t } = useTranslation();
  const {
    me,
    terms,
    agency,
    logoSrc,
    profileForm,
    passwordForm,
    termsForm,
    agencyForm,
    saveProfile,
    saveAgency,
    uploadLogo,
    saveTerms,
    changePassword,
  } = useProfile();

  if (me.isLoading || terms.isLoading || agency.isLoading) {
    return <ProfileSkeleton />;
  }
  if (me.error || !me.data) {
    return (
      <ErrorState
        message={
          me.error ? errorMessage(me.error) : t('errors.profileUnavailable')
        }
        onRetry={() => void me.refetch()}
      />
    );
  }
  if (terms.error || !terms.data) {
    return (
      <ErrorState
        message={
          terms.error ? errorMessage(terms.error) : t('errors.termsUnavailable')
        }
        onRetry={() => void terms.refetch()}
      />
    );
  }
  if (agency.error || !agency.data) {
    return (
      <ErrorState
        message={
          agency.error
            ? errorMessage(agency.error)
            : t('errors.agencyUnavailable')
        }
        onRetry={() => void agency.refetch()}
      />
    );
  }

  return (
    <PageFrame>
      <PageHeader
        title={t('profile.title')}
        description={t('profile.description')}
      />
      <PageScroll>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-gutter-xl">
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-surface-container-high pb-gutter-md">
              <h2 className="font-headline text-headline-md">
                {t('profile.profile')}
              </h2>
              <span className="inline-flex items-center rounded-full bg-primary-container px-gutter-md py-gutter-xs font-body text-label-sm uppercase text-on-primary-container">
                {t(`status.${me.data.role}`)}
              </span>
            </div>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={profileForm.handleSubmit((values) =>
                saveProfile.mutate(values),
              )}
            >
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('common.fullName')}
                  error={profileForm.formState.errors.fullName?.message}
                >
                  <Input {...profileForm.register('fullName')} />
                </Field>
                <Field label={t('common.email')}>
                  <Input value={me.data.email} readOnly aria-readonly="true" />
                </Field>
              </div>
              <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
                <span className="font-body text-body-sm text-on-surface-variant">
                  {t('profile.role', { role: t(`status.${me.data.role}`) })}
                </span>
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={saveProfile.isPending}
                >
                  {t('profile.save')}
                </Button>
              </div>
            </form>
          </section>
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.agency')}
            </h2>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={agencyForm.handleSubmit((values) =>
                saveAgency.mutate(values),
              )}
            >
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('profile.agencyName')}
                  error={agencyForm.formState.errors.name?.message}
                >
                  <Input {...agencyForm.register('name')} />
                </Field>
                <Field
                  label={t('profile.slug')}
                  error={agencyForm.formState.errors.slug?.message}
                >
                  <Input className="font-mono" {...agencyForm.register('slug')} />
                </Field>
              </div>
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('profile.agencyPhone')}
                  error={agencyForm.formState.errors.phone?.message}
                >
                  <Input type="tel" {...agencyForm.register('phone')} />
                </Field>
                <Field
                  label={t('profile.agencyEmail')}
                  error={agencyForm.formState.errors.email?.message}
                >
                  <Input type="email" {...agencyForm.register('email')} />
                </Field>
              </div>
              <Field
                label={t('profile.address')}
                error={agencyForm.formState.errors.address?.message}
              >
                <Input {...agencyForm.register('address')} />
              </Field>
              <Field
                label={t('profile.city')}
                error={agencyForm.formState.errors.city?.message}
              >
                <Input {...agencyForm.register('city')} />
              </Field>
              <Field
                label={t('profile.hours')}
                error={agencyForm.formState.errors.hours?.message}
              >
                <Textarea rows={3} {...agencyForm.register('hours')} />
              </Field>
              <div className="flex sm:justify-end">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={saveAgency.isPending}
                >
                  {t('profile.saveAgency')}
                </Button>
              </div>
            </form>
            <label className="mt-gutter-xs flex cursor-pointer flex-col items-center justify-center gap-gutter-xs rounded-md border-2 border-dashed border-surface-container-high bg-surface px-gutter-lg py-gutter-lg transition-colors duration-100 ease-out hover:bg-surface-container-high">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt=""
                  className="h-24 w-full rounded object-contain"
                />
              ) : (
                <ImagePlus className="size-6 text-primary" aria-hidden="true" />
              )}
              <span className="font-body text-label-md text-on-surface">
                {t('profile.uploadLogo')}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {t('profile.uploadLogoHint')}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label={t('profile.uploadLogo')}
                className="sr-only"
                disabled={uploadLogo.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  uploadLogo.mutate(file);
                  event.target.value = '';
                }}
              />
            </label>
          </section>
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.terms')}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {t('profile.termsHint')}
            </p>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={termsForm.handleSubmit((values) =>
                saveTerms.mutate(values),
              )}
            >
              <Field
                label={t('profile.termsBody')}
                error={termsForm.formState.errors.body?.message}
              >
                <Textarea
                  rows={8}
                  className="min-h-40"
                  {...termsForm.register('body')}
                />
              </Field>
              <div className="flex sm:justify-end">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={saveTerms.isPending}
                >
                  {t('profile.saveTerms')}
                </Button>
              </div>
            </form>
          </section>
          <LanguageCard />
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.legal')}
            </h2>
            <div className="flex flex-col gap-gutter-sm sm:flex-row sm:gap-gutter-lg">
              <Link
                to="/plan"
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
          </section>
          <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
            <h2 className="border-b border-surface-container-high pb-gutter-md font-headline text-headline-md">
              {t('profile.security')}
            </h2>
            <form
              className="flex flex-col gap-gutter-md"
              onSubmit={passwordForm.handleSubmit((values) =>
                changePassword.mutate(values),
              )}
            >
              <Field
                label={t('profile.currentPassword')}
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder={t('profile.currentPlaceholder')}
                  {...passwordForm.register('currentPassword')}
                />
              </Field>
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Field
                  label={t('profile.newPassword')}
                  error={passwordForm.formState.errors.newPassword?.message}
                >
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('profile.newPlaceholder')}
                    {...passwordForm.register('newPassword')}
                  />
                </Field>
                <Field
                  label={t('profile.confirmPassword')}
                  error={passwordForm.formState.errors.confirmPassword?.message}
                >
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder={t('profile.confirmPlaceholder')}
                    {...passwordForm.register('confirmPassword')}
                  />
                </Field>
              </div>
              <div className="flex sm:justify-end">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  loading={changePassword.isPending}
                >
                  {t('profile.update')}
                </Button>
              </div>
            </form>
          </section>
        </div>
      </PageScroll>
    </PageFrame>
  );
}
