import { useMe, useRegisterAgency } from '@rentflow/client';
import { isAgencySlug } from '@rentflow/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zMsg } from '@/i18n/message.js';
import { errorMessage } from '@/lib/error-message.js';
import { homePath } from '@/lib/home-path.js';
import { getAccessToken, setAccessToken } from '@/lib/session.js';

const registerSchema = z.object({
  name: z.string().trim().min(1, zMsg('validation.agencyNameRequired')).max(120),
  slug: z
    .string()
    .trim()
    .refine((value) => value.length === 0 || isAgencySlug(value), {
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
  fullName: z
    .string()
    .trim()
    .min(1, zMsg('validation.fullNameRequired'))
    .max(200),
  loginEmail: z.string().trim().email(zMsg('validation.email')).max(254),
  password: z.string().min(8, zMsg('validation.passwordLength')).max(128),
  principalPhone: z.string().trim().max(32, zMsg('validation.phoneTooLong')),
  privacyAccepted: z.boolean().refine((value) => value, {
    error: () => zMsg('validation.privacyRequired').error(),
  }),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function useRegister() {
  const navigate = useNavigate();
  const token = getAccessToken();
  const me = useMe({ enabled: Boolean(token), retry: false });
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      slug: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      hours: '',
      fullName: '',
      loginEmail: '',
      password: '',
      principalPhone: '',
      privacyAccepted: false,
    },
  });

  useEffect(() => {
    if (me.data) {
      void navigate({ to: homePath(me.data.role, me.data.agencyId) });
    }
  }, [me.data, navigate]);

  const register = useRegisterAgency({
    onSuccess: async (result) => {
      setAccessToken(result.accessToken);
      await navigate({
        to: homePath(result.user.role, result.user.agencyId),
      });
    },
    onError: (error) => setFormError(errorMessage(error)),
  });

  function submit(values: RegisterValues) {
    setFormError(null);
    const slug = values.slug.trim();
    const principalPhone = values.principalPhone.trim();
    register.mutate({
      name: values.name.trim(),
      ...(slug ? { slug } : {}),
      phone: values.phone.trim(),
      email: values.email.trim(),
      address: values.address.trim(),
      city: values.city.trim(),
      hours: values.hours.trim(),
      fullName: values.fullName.trim(),
      loginEmail: values.loginEmail.trim(),
      password: values.password,
      ...(principalPhone ? { principalPhone } : {}),
      privacyAccepted: true,
    });
  }

  return { showPassword, setShowPassword, form, register, formError, submit };
}
