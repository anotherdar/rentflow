import { ApiError, useRegister } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { notify } from '@/components/toaster';
import { useSessionStore } from '@/lib/store/session';
import { writeToken } from '@/lib/storage/token';

const registerSchema = z.object({
  fullName: z.string().min(1),
  email: z.email(),
  phone: z.string().min(7),
  password: z.string().min(8),
  privacyAccepted: z.boolean().refine((value) => value === true),
});

export type RegisterValues = z.infer<typeof registerSchema>;

function registerMessage(error: Error, t: (key: string) => string) {
  if (error instanceof ApiError && error.code === 'EMAIL_IN_USE') {
    return t('auth.emailInUse');
  }
  return t('auth.createFailed');
}

export function useRegisterForm() {
  const { t } = useTranslation();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      privacyAccepted: false,
    },
  });
  const register = useRegister({
    onSuccess: async (result) => {
      await writeToken(result.accessToken);
      useSessionStore.getState().setSession({
        token: result.accessToken,
        userId: result.user.id,
        role: result.user.role,
      });
    },
    onError: (error) => {
      notify.error(registerMessage(error, t));
    },
  });

  return {
    form,
    passwordVisible,
    togglePassword: () => setPasswordVisible((current) => !current),
    submit: form.handleSubmit((values) => {
      if (register.isPending) return;
      register.mutate({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        phone: values.phone.trim(),
        privacyAccepted: true,
      });
    }),
  };
}
