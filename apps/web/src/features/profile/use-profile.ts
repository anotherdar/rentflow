import {
  useChangePassword,
  useCurrentAgency,
  useMe,
  useMediaUrl,
  useRentalTerms,
  useUpdateAgency,
  useUpdateProfile,
  useUpdateRentalTerms,
  useUploadAgencyLogo,
} from '@rentflow/client';
import { isAgencySlug } from '@rentflow/shared';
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

const agencySchema = z.object({
  name: z.string().trim().min(1, zMsg('validation.agencyNameRequired')).max(120),
  slug: z
    .string()
    .trim()
    .refine((value) => isAgencySlug(value), {
      error: () => zMsg('validation.slugInvalid').error(),
    }),
  phone: z
    .string()
    .trim()
    .min(1, zMsg('validation.phoneRequired'))
    .max(32, zMsg('validation.phoneTooLong')),
  email: z.string().trim().email(zMsg('validation.email')).max(254),
  address: z.string().trim().min(1, zMsg('validation.addressRequired')).max(200),
  city: z.string().trim().min(1, zMsg('validation.cityRequired')).max(80),
  hours: z.string().trim().min(1, zMsg('validation.hoursRequired')).max(500),
});

type ProfileValues = z.infer<typeof profileSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;
type TermsValues = z.infer<typeof termsSchema>;
type AgencyValues = z.infer<typeof agencySchema>;

export function useProfile() {
  const me = useMe();
  const terms = useRentalTerms();
  const agency = useCurrentAgency();
  const mediaUrl = useMediaUrl();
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
  const agencyForm = useForm<AgencyValues>({
    resolver: zodResolver(agencySchema),
    defaultValues: {
      name: '',
      slug: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      hours: '',
    },
  });
  const saveProfile = useUpdateProfile({
    onSuccess: () => notify.success(i18n.t('profile.saved')),
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const saveAgency = useUpdateAgency({
    onSuccess: () => notify.success(i18n.t('profile.agencySaved')),
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const uploadLogo = useUploadAgencyLogo({
    onSuccess: () => notify.success(i18n.t('profile.logoSaved')),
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

  useEffect(() => {
    if (!agency.data) return;
    agencyForm.reset({
      name: agency.data.name,
      slug: agency.data.slug,
      phone: agency.data.phone,
      email: agency.data.email,
      address: agency.data.address,
      city: agency.data.city,
      hours: agency.data.hours,
    });
  }, [agency.data, agencyForm]);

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
    agency,
    logoSrc: mediaUrl(agency.data?.logoUrl || null),
    profileForm,
    passwordForm,
    termsForm,
    agencyForm,
    saveProfile,
    saveAgency,
    uploadLogo,
    saveTerms,
    changePassword,
  };
}
