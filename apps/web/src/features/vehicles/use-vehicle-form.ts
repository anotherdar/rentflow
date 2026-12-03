import { zodResolver } from '@hookform/resolvers/zod';
import type { Vehicle } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, mediaUrl } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';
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
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.vehicleCategories(),
    enabled: open,
  });
  const [photo, setPhotoState] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: toFormValues(vehicle),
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

  const save = useMutation({
    mutationFn: (values: VehicleFormValues) => {
      const body = toVehicleWrite(values);
      if (vehicle) return api.updateVehicle(vehicle.id, body, photo);
      return api.createVehicle(
        photo ? body : { ...body, imageUrl: null },
        photo,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      onOpenChange(false);
    },
  });

  function setPhoto(file: File | null) {
    setPhotoState(file);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  const existingPhoto = mediaUrl(vehicle?.imageUrl ?? null);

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
