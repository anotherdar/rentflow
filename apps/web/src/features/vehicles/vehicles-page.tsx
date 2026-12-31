import { useMediaUrl } from '@rentflow/client';
import type { Vehicle } from '@rentflow/shared';
import { Car, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { Dialog } from '@/components/dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { ListToolbar, SearchField } from '@/components/search-field.js';
import {
  PageFrame,
  PageHeader,
  PageScroll,
  Panel,
  StatusBadge,
} from '@/components/status.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.js';
import { errorMessage } from '@/lib/error-message.js';
import { formatDailyRate } from '@/lib/format.js';
import { vehicleStatusFilters } from './schema.js';
import { useVehiclesPage } from './use-vehicles-page.js';
import { VehicleFormDialog } from './vehicle-form.js';
import { useCurrentAgency } from '@rentflow/client';
import { PremiumButton } from '@/components/premium-button.js';
import { UpsellDialog } from '@/components/upsell-dialog.js';
import { planLocked, upsellKey } from '@/lib/plan-lock.js';

export function VehiclesPage() {
  const { t } = useTranslation();
  const {
    status,
    setStatus,
    search,
    setSearch,
    editor,
    setEditor,
    pendingDelete,
    setPendingDelete,
    vehicles,
    rows,
    remove,
  } = useVehiclesPage();
  const agency = useCurrentAgency();
  const [carUpsell, setCarUpsell] = useState(false);
  const [boostUpsell, setBoostUpsell] = useState(false);

  return (
    <PageFrame>
      <PageHeader
        title={t('vehicles.title')}
        description={t('vehicles.description')}
        action={
          <div className="flex flex-wrap gap-gutter-sm">
            <PremiumButton
              locked={planLocked(agency.data, 'boosts')}
              onClick={() => {
                if (planLocked(agency.data, 'boosts')) setBoostUpsell(true);
              }}
            >
              {t('vehicles.feature')}
            </PremiumButton>
            <PremiumButton
              locked={planLocked(agency.data, 'cars')}
              onClick={() => {
                if (planLocked(agency.data, 'cars')) {
                  setCarUpsell(true);
                  return;
                }
                setEditor('create');
              }}
            >
              {t('vehicles.add')}
            </PremiumButton>
          </div>
        }
      />
      <ListToolbar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            label={t('vehicles.searchLabel')}
            placeholder={t('vehicles.searchPlaceholder')}
          />
        }
      >
        <FilterPills
          label={t('vehicles.filters')}
          value={status}
          options={vehicleStatusFilters.map((value) => ({
            value,
            label: t(`status.${value}`),
          }))}
          onChange={setStatus}
        />
      </ListToolbar>
      <PageScroll className="max-lg:pb-20">
        <QueryBody
          isLoading={vehicles.isLoading}
          isError={vehicles.isError}
          errorMessage={
            vehicles.error ? errorMessage(vehicles.error) : undefined
          }
          isEmpty={!vehicles.isLoading && rows.length === 0}
          loadingLabel={t('vehicles.loading')}
          skeleton={<ListSkeleton label={t('vehicles.loading')} columns={6} />}
          emptyTitle={t('vehicles.emptyTitle')}
          emptyDescription={
            search ? t('vehicles.emptySearch') : t('vehicles.emptyDefault')
          }
          onRetry={() => void vehicles.refetch()}
        >
          <Panel>
            <ResponsiveRecords
              table={
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('vehicles.thumbnail')}</TableHead>
                      <TableHead>{t('vehicles.plate')}</TableHead>
                      <TableHead>{t('vehicles.brandModel')}</TableHead>
                      <TableHead>{t('vehicles.year')}</TableHead>
                      <TableHead>{t('vehicles.dailyRate')}</TableHead>
                      <TableHead>{t('common.status')}</TableHead>
                      <TableHead className="text-right">
                        {t('common.actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-surface-container-high">
                    {rows.map((vehicle) => (
                      <TableRow key={vehicle.id}>
                        <TableCell>
                          <VehicleThumb vehicle={vehicle} />
                        </TableCell>
                        <TableCell className="font-mono text-mono-md tabular-nums">
                          {vehicle.licensePlate}
                        </TableCell>
                        <TableCell className="font-headline text-title-md">
                          {vehicle.brand} {vehicle.model}
                        </TableCell>
                        <TableCell className="tabular-nums text-on-surface-variant">
                          {vehicle.year}
                        </TableCell>
                        <TableCell className="font-mono text-mono-md tabular-nums">
                          {formatDailyRate(vehicle.dailyRate, vehicle.currency)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={vehicle.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <VehicleActions
                            vehicle={vehicle}
                            onEdit={() => setEditor(vehicle)}
                            onDelete={() => {
                              remove.reset();
                              setPendingDelete(vehicle);
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              }
              cards={rows.map((vehicle) => (
                <li
                  key={vehicle.id}
                  className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
                >
                  <div className="flex items-start gap-gutter-md">
                    <VehicleThumb vehicle={vehicle} />
                    <div className="min-w-0 flex-1">
                      <p className="font-headline text-title-md">
                        {vehicle.brand} {vehicle.model}
                      </p>
                      <p className="font-mono text-mono-md text-on-surface-variant">
                        {vehicle.licensePlate}
                      </p>
                    </div>
                    <StatusBadge status={vehicle.status} />
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {vehicle.year} ·{' '}
                      {formatDailyRate(vehicle.dailyRate, vehicle.currency)}
                    </p>
                    <VehicleActions
                      vehicle={vehicle}
                      onEdit={() => setEditor(vehicle)}
                      onDelete={() => {
                        remove.reset();
                        setPendingDelete(vehicle);
                      }}
                    />
                  </div>
                </li>
              ))}
            />
          </Panel>
        </QueryBody>
      </PageScroll>
      <VehicleFormDialog
        open={editor !== null}
        vehicle={editor === 'create' || editor === null ? null : editor}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('vehicles.deleteTitle')}
        description={
          pendingDelete
            ? t('vehicles.deleteDescription', {
                name: `${pendingDelete.brand} ${pendingDelete.model}`,
                plate: pendingDelete.licensePlate,
              })
            : ''
        }
        confirmLabel={t('vehicles.deleteConfirm')}
        pending={remove.isPending}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete.id);
        }}
      />
      <UpsellDialog
        open={carUpsell}
        message={t(upsellKey(agency.data?.plan ?? 'FREE', 'cars'))}
        onOpenChange={setCarUpsell}
      />
      <UpsellDialog
        open={boostUpsell}
        message={t(upsellKey(agency.data?.plan ?? 'FREE', 'boosts'))}
        onOpenChange={setBoostUpsell}
      />
    </PageFrame>
  );
}

function VehicleThumb({ vehicle }: { vehicle: Vehicle }) {
  const { t } = useTranslation();
  const mediaUrl = useMediaUrl();
  const [open, setOpen] = useState(false);
  const name = `${vehicle.brand} ${vehicle.model}`;
  const src = vehicle.imageUrl ? mediaUrl(vehicle.imageUrl) : null;

  if (!src) {
    return (
      <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-container-high">
        <Car className="size-4 text-on-surface-variant" />
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('vehicles.viewPhoto', { name })}
        className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <img
          src={src}
          alt={name}
          className="h-10 w-16 rounded-sm bg-surface-container-high object-cover"
        />
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={name}
        className="lg:max-w-3xl"
      >
        <img
          src={src}
          alt={name}
          className="max-h-[70vh] w-full rounded border border-surface-container-high bg-surface object-contain"
        />
      </Dialog>
    </>
  );
}

function VehicleActions({
  vehicle,
  onEdit,
  onDelete,
}: {
  vehicle: Vehicle;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const name = `${vehicle.brand} ${vehicle.model}`;
  return (
    <div className="inline-flex gap-gutter-xs">
      <Button
        variant="secondary"
        size="icon"
        aria-label={t('common.editNamed', { name })}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="destructive"
        size="icon"
        aria-label={t('common.deleteNamed', { name })}
        onClick={onDelete}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
