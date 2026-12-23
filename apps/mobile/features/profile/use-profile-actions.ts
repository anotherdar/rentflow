import { ApiError, useUpdateProfile } from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { notify } from '@/components/toaster';

const editSchema = z.object({
  fullName: z.string().trim().min(1).max(200),
});

export type ProfileEditValues = z.infer<typeof editSchema>;

function profileMessage(error: Error, t: (key: string) => string) {
  if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
    return t('profile.saveInvalid');
  }
  return t('profile.saveFailed');
}

export function useProfileActions(fullName: string) {
  const { t } = useTranslation();
  const [editOpen, setEditOpen] = useState(false);
  const form = useForm<ProfileEditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { fullName },
  });
  const save = useUpdateProfile({
    onSuccess: () => {
      setEditOpen(false);
      notify.success(t('profile.saved'));
    },
    onError: (error: Error) => {
      notify.error(profileMessage(error, t));
    },
  });

  useEffect(() => {
    form.reset({ fullName });
  }, [form, fullName]);

  return {
    editOpen,
    form,
    saving: save.isPending,
    openEdit: () => {
      form.reset({ fullName });
      setEditOpen(true);
    },
    closeEdit: () => {
      setEditOpen(false);
    },
    saveEdit: form.handleSubmit((values) => {
      if (save.isPending) return;
      save.mutate({ fullName: values.fullName.trim() });
    }),
  };
}
