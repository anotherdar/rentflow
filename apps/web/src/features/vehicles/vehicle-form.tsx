import { zodResolver } from '@hookform/resolvers/zod';
import { vehicleCategories, vehicleStatuses } from '@rentflow/shared';
import type { Vehicle } from '@rentflow/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input, Select } from '@/components/field.js';
import { api, errorMessage, mediaUrl } from '@/lib/api.js';
import {
  toFormValues,
  toVehicleWrite,
  vehicleFormSchema,
  type VehicleFormValues,
} from './schema.js';

const categoryLabels: Record<(typeof vehicleCategories)[number], string> = {
  SEDAN: 'Sedan',
  SUV: 'SUV',
  COMPACT: 'Compact',
};

export function VehicleFormDialog({
  open,
  vehicle,
  onOpenChange,
}: {
  open: boolean;
  vehicle: Vehicle | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: toFormValues(vehicle),
  });

  useEffect(() => {
    if (!open) return;
    form.reset(toFormValues(vehicle));
    setPhoto(null);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }, [open, vehicle, form]);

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

  const existingPhoto = mediaUrl(vehicle?.imageUrl ?? null);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={vehicle ? 'Edit Vehicle' : 'Register New Vehicle'}
    >
      <form
        className="flex flex-col gap-gutter-md"
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
      >
        <div className="grid grid-cols-2 gap-gutter-md">
          <Field
            label="License Plate"
            error={form.formState.errors.licensePlate?.message}
          >
            <Input
              className="font-mono"
              placeholder="e.g. 9RF-4021"
              {...form.register('licensePlate')}
            />
          </Field>
          <Field label="Year" error={form.formState.errors.year?.message}>
            <Input
              className="font-mono"
              inputMode="numeric"
              placeholder="2026"
              {...form.register('year')}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-gutter-md">
          <Field label="Brand" error={form.formState.errors.brand?.message}>
            <Input placeholder="e.g. Polestar" {...form.register('brand')} />
          </Field>
          <Field label="Model" error={form.formState.errors.model?.message}>
            <Input placeholder="e.g. Polestar 4" {...form.register('model')} />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-gutter-md">
          <Field
            label="Category"
            error={form.formState.errors.category?.message}
          >
            <Select {...form.register('category')}>
              {vehicleCategories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabels[category]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Daily Rate ($/day)"
            error={form.formState.errors.dailyRate?.message}
          >
            <Input
              className="font-mono"
              inputMode="decimal"
              placeholder="95"
              {...form.register('dailyRate')}
            />
          </Field>
          <Field label="Status" error={form.formState.errors.status?.message}>
            <Select {...form.register('status')}>
              {vehicleStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0) + status.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <label className="mt-gutter-xs flex cursor-pointer flex-col items-center justify-center gap-gutter-xs rounded-md border-2 border-dashed border-surface-container-high bg-surface px-gutter-lg py-gutter-lg transition-colors duration-100 ease-out hover:bg-surface-container-high">
          {preview || existingPhoto ? (
            <img
              src={preview ?? existingPhoto ?? ''}
              alt=""
              className="h-24 w-full rounded object-cover"
            />
          ) : (
            <ImagePlus className="size-6 text-primary" aria-hidden="true" />
          )}
          <span className="font-body text-label-md text-on-surface">
            Upload Vehicle Studio Photo
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {photo ? photo.name : 'PNG or JPG, 16:9 recommended'}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Upload Vehicle Studio Photo"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setPhoto(file);
              setPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return file ? URL.createObjectURL(file) : null;
              });
            }}
          />
        </label>
        {save.error ? (
          <p role="alert" className="font-body text-body-sm text-error">
            {errorMessage(save.error)}
          </p>
        ) : null}
        <footer className="flex items-center justify-end gap-gutter-md border-t border-surface-container-high pt-gutter-md">
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={save.isPending}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save Vehicle'}
          </Button>
        </footer>
      </form>
    </Dialog>
  );
}
