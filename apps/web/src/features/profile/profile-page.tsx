import { useTranslation } from 'react-i18next';
import { LanguageCard } from '@/components/language-switch.js';
import { Button } from '@/components/ui/button.js';
import { ErrorState } from '@/components/feedback.js';
import { ProfileSkeleton } from '@/components/skeleton.js';
import { Field, Input } from '@/components/field.js';
import { PageHeader } from '@/components/status.js';
import { errorMessage } from '@/lib/error-message.js';
import { useProfile } from './use-profile.js';

export function ProfilePage() {
  const { t } = useTranslation();
  const { me, profileForm, passwordForm, saveProfile, changePassword } =
    useProfile();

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
    <div className="flex flex-col gap-gutter-xl">
      <PageHeader
        title={t('profile.title')}
        description={t('profile.description')}
      />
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
                disabled={saveProfile.isPending}
              >
                {saveProfile.isPending ? t('common.saving') : t('profile.save')}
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
                disabled={changePassword.isPending}
              >
                {changePassword.isPending
                  ? t('common.updating')
                  : t('profile.update')}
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
    </div>
  );
}
