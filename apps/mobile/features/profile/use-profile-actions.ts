import {
  ApiError,
  useUpdateProfile,
  useUploadMyDocument,
} from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { File as ExpoFile } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { notify } from '@/components/toaster';
import { licensePickerOptions, prepareLicensePhoto } from '@/lib/license-photo';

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

function licenseMessage(error: Error, t: (key: string) => string) {
  if (error instanceof ApiError && error.code === 'VALIDATION_ERROR') {
    return t('profile.licenseInvalid');
  }
  return t('profile.licenseFailed');
}

export function useProfileActions(fullName: string) {
  const { t } = useTranslation();
  const [editOpen, setEditOpen] = useState(false);
  const [licenseBusy, setLicenseBusy] = useState(false);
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
  const upload = useUploadMyDocument({
    onSuccess: () => {
      setLicenseBusy(false);
      notify.success(t('profile.licenseUploaded'));
    },
    onError: (error: Error) => {
      setLicenseBusy(false);
      notify.error(licenseMessage(error, t));
    },
  });

  useEffect(() => {
    form.reset({ fullName });
  }, [form, fullName]);

  async function pickLicense(source: 'camera' | 'library') {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify.error(t('profile.permissionDenied'));
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(licensePickerOptions)
        : await ImagePicker.launchImageLibraryAsync(licensePickerOptions);
    if (result.canceled || !result.assets[0]) return;
    setLicenseBusy(true);
    try {
      const uri = await prepareLicensePhoto(result.assets[0]);
      upload.mutate(new ExpoFile(uri));
    } catch {
      setLicenseBusy(false);
      notify.error(t('profile.licenseFailed'));
    }
  }

  return {
    editOpen,
    form,
    licenseBusy: licenseBusy || upload.isPending,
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
    pickLicense: (source: 'camera' | 'library') => {
      void pickLicense(source);
    },
  };
}
