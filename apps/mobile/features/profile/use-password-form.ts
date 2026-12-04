import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .check((context) => {
    if (context.value.newPassword === context.value.confirmPassword) return;
    context.issues.push({
      code: 'custom',
      path: ['confirmPassword'],
      message: 'mismatch',
      input: context.value.confirmPassword,
    });
  });

export type PasswordValues = z.infer<typeof passwordSchema>;

export function usePasswordForm() {
  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  return {
    form,
    visible,
    toggle: (field: keyof typeof visible) => {
      setVisible((current) => ({ ...current, [field]: !current[field] }));
    },
    submit: form.handleSubmit(() => undefined),
  };
}
