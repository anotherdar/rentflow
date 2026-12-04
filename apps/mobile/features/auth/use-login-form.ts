import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

export type LoginValues = z.infer<typeof loginSchema>;

export function useLoginForm() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'alex.mercer@rentflow.io',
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
