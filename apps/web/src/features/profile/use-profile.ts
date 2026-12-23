import {
  useChangePassword,
  useMe,
  useRentalTerms,
  useUpdateProfile,
  useUpdateRentalTerms,
} from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { zMsg } from '@/i18n/message.js';
import { errorMessage } from '@/lib/error-message.js';
import { setAccessToken } from '@/lib/session.js';

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, zMsg('validation.fullNameRequired'))
    .max(200),
});

const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, zMsg('validation.currentPasswordRequired')),
    newPassword: z.string().min(8, zMsg('validation.passwordLength')).max(128),
    confirmPassword: z.string().min(1, zMsg('validation.confirmPassword')),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    error: () => i18n.t('validation.passwordMismatch'),
  });

const termsSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, zMsg('validation.termsRequired'))
    .max(10000, zMsg('validation.termsTooLong')),
});

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;
type TermsValues = z.infer<typeof termsSchema>;

export function useProfile() {
  const me = useMe();
  const terms = useRentalTerms();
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
  const termsForm = useForm<TermsValues>({
    resolver: zodResolver(termsSchema),
    defaultValues: { body: '' },
  });
  const saveProfile = useUpdateProfile({
    onSuccess: () => notify.success(i18n.t('profile.saved')),
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const saveTerms = useUpdateRentalTerms({
    onSuccess: () => notify.success(i18n.t('profile.termsSaved')),
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const changePasswordMutation = useChangePassword({
    onSuccess: (result) => {
      setAccessToken(result.accessToken);
      notify.success(i18n.t('profile.updated'));
      passwordForm.reset();
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });

  useEffect(() => {
    if (me.data) profileForm.reset({ fullName: me.data.fullName });
  }, [me.data, profileForm]);

  useEffect(() => {
    if (terms.data) termsForm.reset({ body: terms.data.body });
  }, [terms.data, termsForm]);

  const changePassword = {
    ...changePasswordMutation,
    mutate: (values: PasswordValues) =>
      changePasswordMutation.mutate({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
  };

  return {
    me,
    terms,
    profileForm,
    passwordForm,
    termsForm,
    saveProfile,
    saveTerms,
    changePassword,
  };
}
