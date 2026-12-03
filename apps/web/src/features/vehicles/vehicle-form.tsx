import { currencies, vehicleStatuses } from '@rentflow/shared';
import type { Vehicle } from '@rentflow/shared';
import { ImagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { Field, Input, Select } from '@/components/field.js';
import { errorMessage } from '@/lib/error-message.js';
import { useVehicleForm } from './use-vehicle-form.js';

export function VehicleFormDialog({
  open,
  vehicle,
  onOpenChange,
}: {
  open: boolean;
  vehicle: Vehicle | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const {
    form,
    categoryOptions,
    photo,
    preview,
    existingPhoto,
    setPhoto,
    save,
  } = useVehicleForm(open, vehicle, onOpenChange);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      layout="drawer"
      title={vehicle ? t('vehicles.editTitle') : t('vehicles.createTitle')}
    >
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-gutter-md overflow-y-auto">
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <Field
              label={t('vehicles.plate')}
              error={form.formState.errors.licensePlate?.message}
            >
              <Input
                className="font-mono"
                placeholder={t('vehicles.platePlaceholder')}
                {...form.register('licensePlate')}
              />
            </Field>
            <Field
              label={t('vehicles.year')}
              error={form.formState.errors.year?.message}
            >
              <Input
                className="font-mono"
                inputMode="numeric"
                placeholder={t('vehicles.yearPlaceholder')}
                {...form.register('year')}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <Field
              label={t('vehicles.brand')}
              error={form.formState.errors.brand?.message}
            >
              <Input
                placeholder={t('vehicles.brandPlaceholder')}
                {...form.register('brand')}
              />
            </Field>
            <Field
              label={t('vehicles.model')}
              error={form.formState.errors.model?.message}
            >
              <Input
                placeholder={t('vehicles.modelPlaceholder')}
                {...form.register('model')}
              />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <Field
              label={t('vehicles.category')}
              error={form.formState.errors.categoryId?.message}
            >
              <Select {...form.register('categoryId')}>
                <option value="">{t('vehicles.chooseCategory')}</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={t('vehicles.currency')}
              error={form.formState.errors.currency?.message}
            >
              <Select {...form.register('currency')}>
                {currencies.map((currency) => (
                  <option key={currency} value={currency}>
                    {t(`currency.${currency}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={t('vehicles.rate')}
              error={form.formState.errors.dailyRate?.message}
            >
              <Input
                className="font-mono"
                inputMode="decimal"
                placeholder={t('vehicles.ratePlaceholder')}
                {...form.register('dailyRate')}
              />
            </Field>
            <Field
              label={t('common.status')}
              error={form.formState.errors.status?.message}
            >
              <Select {...form.register('status')}>
                {vehicleStatuses.map((status) => (
                  <option key={status} value={status}>
                    {t(`status.${status}`)}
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
              {t('vehicles.upload')}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {photo ? photo.name : t('vehicles.uploadHint')}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label={t('vehicles.upload')}
              className="sr-only"
              onChange={(event) => {
                setPhoto(event.target.files?.[0] ?? null);
              }}
            />
          </label>
          {save.error ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {errorMessage(save.error)}
            </p>
          ) : null}
        </div>
        <footer className="flex shrink-0 flex-col-reverse gap-gutter-sm border-t border-surface-container-high pt-gutter-md lg:flex-row lg:justify-end">
          <Button
            variant="secondary"
            className="w-full lg:w-auto"
            onClick={() => onOpenChange(false)}
            disabled={save.isPending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            className="w-full lg:w-auto"
            disabled={save.isPending}
          >
            {save.isPending ? t('common.saving') : t('vehicles.save')}
          </Button>
        </footer>
      </form>
    </Dialog>
  );
}
