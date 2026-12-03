import { zodResolver } from '@hookform/resolvers/zod';
import type { PublicUser } from '@rentflow/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, errorMessage } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
import {
  toFormValues,
  toUserWrite,
  userFormSchema,
  type UserFormValues,
} from './schema.js';

export function useUserForm(
  open: boolean,
  user: PublicUser | null,
  onOpenChange: (open: boolean) => void,
) {
  const queryClient = useQueryClient();
  const [document, setDocument] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: toFormValues(user),
  });
  const role = form.watch('role');

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(user));
    setDocument(null);
    setShowPassword(false);
  }, [open, user, form]);

  const save = useMutation({
    mutationFn: (values: UserFormValues) => {
      const body = toUserWrite(values);
      const license = values.role === 'CLIENT' ? document : null;
      if (user) return api.updateUser(user.id, body, license);
      return api.createUser(
        {
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          role: body.role,
          password: body.password ?? '',
        },
        license,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      onOpenChange(false);
    },
  });

  function toggleShowPassword() {
    setShowPassword((value) => !value);
  }

  const error = save.error ? errorMessage(save.error) : null;

  return {
    form,
    role,
    save,
    document,
    setDocument,
    showPassword,
    toggleShowPassword,
    error,
  };
}
