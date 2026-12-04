import { zodResolver } from '@hookform/resolvers/zod';
import {
  useCategories,
  useCreateVehicle,
  useMediaUrl,
  useUpdateVehicle,
} from '@rentflow/client';
import type { Vehicle } from '@rentflow/shared';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';
import {
  toFormValues,
  toVehicleWrite,
  vehicleFormSchema,
  type VehicleFormValues,
} from './schema.js';

export function useVehicleForm(
  open: boolean,
  vehicle: Vehicle | null,
  onOpenChange: (open: boolean) => void,
) {
  const categories = useCategories({ enabled: open });
  const mediaUrl = useMediaUrl();
  const [photo, setPhotoState] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: toFormValues(vehicle),
  });
  const createVehicle = useCreateVehicle({
    onSuccess: () => {
      notify.success(i18n.t('toast.vehicleCreated'));
      onOpenChange(false);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });
  const updateVehicle = useUpdateVehicle({
    onSuccess: () => {
      notify.success(i18n.t('toast.vehicleUpdated'));
      onOpenChange(false);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.saveFailed'), {
        description: errorMessage(error),
      }),
  });

  const categoryOptions = useMemo(
    () =>
      (categories.data ?? []).filter(
        (category) =>
          category.status === 'ACTIVE' || category.id === vehicle?.categoryId,
      ),
    [categories.data, vehicle?.categoryId],
  );

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(vehicle));
    setPhotoState(null);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }, [open, vehicle, form]);

  useEffect(() => {
    if (!open || vehicle) return;
    if (form.getValues('categoryId')) return;
    const first = categories.data?.find(
      (category) => category.status === 'ACTIVE',
    );
    if (first) form.setValue('categoryId', first.id);
  }, [open, vehicle, categories.data, form]);

  function saveVehicle(values: VehicleFormValues) {
    const body = toVehicleWrite(values);
    if (vehicle) {
      updateVehicle.mutate({ id: vehicle.id, body, image: photo });
      return;
    }
    createVehicle.mutate({
      body: photo ? body : { ...body, imageUrl: null },
      image: photo,
    });
  }

  function setPhoto(file: File | null) {
    setPhotoState(file);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  const existingPhoto = mediaUrl(vehicle?.imageUrl ?? null);
  const save = {
    mutate: saveVehicle,
    isPending: createVehicle.isPending || updateVehicle.isPending,
  };

  return {
    form,
    categoryOptions,
    photo,
    preview,
    existingPhoto,
    setPhoto,
    save,
  };
}
