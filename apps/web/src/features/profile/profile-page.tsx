import { useTranslation } from 'react-i18next';
import { LanguageCard } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { ErrorState } from '@/components/feedback.js';
import { ProfileSkeleton } from '@/components/skeleton.js';
import { Field, Input, Textarea } from '@/components/field.js';
import { PageFrame, PageHeader, PageScroll } from '@/components/status.js';
import { errorMessage } from '@/lib/error-message.js';
import { useProfile } from './use-profile.js';

export function ProfilePage() {
  const { t } = useTranslation();
  const {
    me,
    terms,
    profileForm,
    passwordForm,
    termsForm,
    saveProfile,
    saveTerms,
    changePassword,
  } = useProfile();

  if (me.isLoading || terms.isLoading) return <ProfileSkeleton />;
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
              {t('common.admin')}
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
                {t('profile.role')}
              </span>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                loading={saveProfile.isPending}
              >
                {t('profile.save')}
              </Button>
            </div>
            {saveProfile.isSuccess ? (
              <p className="font-body text-body-sm text-success">
                {t('profile.saved')}
              </p>
            ) : null}
            {saveProfile.error ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {errorMessage(saveProfile.error)}
              </p>
            ) : null}
          </form>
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
            {saveTerms.isSuccess ? (
              <p className="font-body text-body-sm text-success">
                {t('profile.termsSaved')}
              </p>
            ) : null}
            {saveTerms.error ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {errorMessage(saveTerms.error)}
              </p>
            ) : null}
          </form>
        </section>
        <LanguageCard />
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
            {changePassword.isSuccess ? (
              <p className="font-body text-body-sm text-success">
                {t('profile.updated')}
              </p>
            ) : null}
            {changePassword.error ? (
              <p role="alert" className="font-body text-body-sm text-error">
                {errorMessage(changePassword.error)}
              </p>
            ) : null}
          </form>
        </section>
      </div>
      </PageScroll>
    </PageFrame>
  );
}
