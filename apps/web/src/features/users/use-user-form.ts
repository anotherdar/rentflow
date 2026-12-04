import { zodResolver } from '@hookform/resolvers/zod';
import { useCreateUser, useUpdateUser } from '@rentflow/client';
import type { PublicUser } from '@rentflow/shared';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';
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
  const [document, setDocument] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: toFormValues(user),
  });
  const role = form.watch('role');
  const createUser = useCreateUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userCreated'));
      onOpenChange(false);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const updateUser = useUpdateUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userUpdated'));
      onOpenChange(false);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(user));
    setDocument(null);
    setShowPassword(false);
  }, [open, user, form]);

  function saveUser(values: UserFormValues) {
    const body = toUserWrite(values);
    const license = values.role === 'CLIENT' ? document : null;
    if (user) {
      updateUser.mutate({ id: user.id, body, document: license });
      return;
    }
    createUser.mutate({
      body: {
        fullName: body.fullName,
        email: body.email,
        phone: body.phone,
        role: body.role,
        password: body.password ?? '',
      },
      document: license,
    });
  }

  function toggleShowPassword() {
    setShowPassword((value) => !value);
  }

  const save = {
    mutate: saveUser,
    isPending: createUser.isPending || updateUser.isPending,
  };

  return {
    form,
    role,
    save,
    document,
    setDocument,
    showPassword,
    toggleShowPassword,
  };
}
