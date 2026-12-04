import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const registerSchema = z.object({
  fullName: z.string().min(1),
  email: z.email(),
  phone: z.string().min(7),
  password: z.string().min(8),
});

export type RegisterValues = z.infer<typeof registerSchema>;

export function useRegisterForm() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  return {
    form,
    passwordVisible,
    togglePassword: () => setPasswordVisible((current) => !current),
    submit: form.handleSubmit(() => undefined),
  };
}
