import {
  ApiError,
  useUpdateProfile,
  useUploadMyDocument,
  type UploadFile,
} from '@rentflow/client';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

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

function licenseName(asset: ImagePicker.ImagePickerAsset) {
  if (asset.fileName) return asset.fileName;
  if (asset.mimeType === 'image/png') return 'license.png';
  if (asset.mimeType === 'image/webp') return 'license.webp';
  return 'license.jpg';
}

export function useProfileActions(fullName: string) {
  const { t } = useTranslation();
  const [editOpen, setEditOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [licenseError, setLicenseError] = useState<string | null>(null);
  const [licenseBusy, setLicenseBusy] = useState(false);
  const form = useForm<ProfileEditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { fullName },
  });
  const save = useUpdateProfile({
    onSuccess: () => {
      setFormError(null);
      setEditOpen(false);
    },
    onError: (error: Error) => {
      setFormError(profileMessage(error, t));
    },
  });
  const upload = useUploadMyDocument({
    onSuccess: () => {
      setLicenseError(null);
      setLicenseBusy(false);
    },
    onError: (error: Error) => {
      setLicenseBusy(false);
      setLicenseError(licenseMessage(error, t));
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
      setLicenseError(t('profile.permissionDenied'));
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.85,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.85,
          });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const file: UploadFile = {
      uri: asset.uri,
      name: licenseName(asset),
      type: asset.mimeType ?? 'image/jpeg',
    };
    setLicenseError(null);
    setLicenseBusy(true);
    upload.mutate(file);
  }

  return {
    editOpen,
    form,
    formError,
    licenseError,
    licenseBusy: licenseBusy || upload.isPending,
    saving: save.isPending,
    openEdit: () => {
      setFormError(null);
      form.reset({ fullName });
      setEditOpen(true);
    },
    closeEdit: () => {
      setEditOpen(false);
      setFormError(null);
    },
    saveEdit: form.handleSubmit((values) => {
      if (save.isPending) return;
      setFormError(null);
      save.mutate({ fullName: values.fullName.trim() });
    }),
    pickLicense: (source: 'camera' | 'library') => {
      void pickLicense(source);
    },
  };
}
