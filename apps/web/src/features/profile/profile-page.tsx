import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/button.js';
import { ErrorState } from '@/components/feedback.js';
import { ProfileSkeleton } from '@/components/skeleton.js';
import { Field, Input } from '@/components/field.js';
import { PageHeader } from '@/components/status.js';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(200),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Use at least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Confirm the new password'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: queryKeys.me, queryFn: () => api.me() });
  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: '' },
  });
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (me.data) profileForm.reset({ fullName: me.data.fullName });
  }, [me.data, profileForm]);

  const saveProfile = useMutation({
    mutationFn: (values: ProfileValues) => api.updateProfile(values),
    onSuccess: async (user) => {
      queryClient.setQueryData(queryKeys.me, user);
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
  const changePassword = useMutation({
    mutationFn: (values: PasswordValues) =>
      api.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => passwordForm.reset(),
  });

  if (me.isLoading) return <ProfileSkeleton />;
  if (me.error || !me.data) {
    return (
      <ErrorState
        message={me.error ? errorMessage(me.error) : 'Profile is unavailable.'}
        onRetry={() => void me.refetch()}
      />
    );
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      <PageHeader
        title="Admin Settings"
        description="Manage your administrator profile and Back Office password."
      />
      <div className="flex w-full max-w-2xl flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-surface-container-high pb-gutter-md">
            <h2 className="font-headline text-headline-md">Admin Profile</h2>
            <span className="inline-flex items-center rounded-full bg-primary-container px-gutter-md py-gutter-xs font-body text-label-sm uppercase text-on-primary-container">
              Administrator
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
                label="Full Name"
                error={profileForm.formState.errors.fullName?.message}
              >
                <Input {...profileForm.register('fullName')} />
              </Field>
              <Field label="Email">
                <Input value={me.data.email} readOnly aria-readonly="true" />
              </Field>
            </div>
            <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
              <span className="font-body text-body-sm text-on-surface-variant">
                Role: Administrator
              </span>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={saveProfile.isPending}
              >
                {saveProfile.isPending ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
            {saveProfile.isSuccess ? (
              <p className="font-body text-body-sm text-success">
                Profile saved.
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
            Security and Password
          </h2>
          <form
            className="flex flex-col gap-gutter-md"
            onSubmit={passwordForm.handleSubmit((values) =>
              changePassword.mutate(values),
            )}
          >
            <Field
              label="Current Password"
              error={passwordForm.formState.errors.currentPassword?.message}
            >
              <Input
                type="password"
                autoComplete="current-password"
                placeholder="Enter current password"
                {...passwordForm.register('currentPassword')}
              />
            </Field>
            <div className="grid gap-gutter-md sm:grid-cols-2">
              <Field
                label="New Password"
                error={passwordForm.formState.errors.newPassword?.message}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  {...passwordForm.register('newPassword')}
                />
              </Field>
              <Field
                label="Confirm New Password"
                error={passwordForm.formState.errors.confirmPassword?.message}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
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
                {changePassword.isPending ? 'Updating…' : 'Update Password'}
              </Button>
            </div>
            {changePassword.isSuccess ? (
              <p className="font-body text-body-sm text-success">
                Password updated.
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
