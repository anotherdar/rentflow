import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Pencil, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage, mediaUrl } from '@/lib/api.js';
import { formatDailyRate } from '@/lib/format.js';
import { queryKeys } from '@/lib/query-keys.js';
import { vehicleStatusOptions } from './schema.js';
import { VehicleFormDialog } from './vehicle-form.js';

export function VehiclesPage() {
  const [status, setStatus] = useState<VehicleStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Vehicle | null | 'create'>(null);
  const [pendingDelete, setPendingDelete] = useState<Vehicle | null>(null);
  const queryClient = useQueryClient();
  const vehicles = useQuery({
    queryKey: queryKeys.vehicles(status === 'ALL' ? undefined : status),
    queryFn: () => api.vehicles(status === 'ALL' ? undefined : status),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteVehicle(id),
    onSuccess: async () => {
      setPendingDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (vehicles.data ?? []).filter((vehicle) => {
      if (!needle) return true;
      return `${vehicle.licensePlate} ${vehicle.brand} ${vehicle.model}`
        .toLowerCase()
        .includes(needle);
    });
  }, [vehicles.data, search]);

  return (
    <div className="flex flex-col gap-gutter-xl max-lg:pb-20">
      <PageHeader
        title="Fleet Management"
        description="Add, edit, and monitor vehicle availability."
        action={
          <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:border-t max-lg:border-surface-container-high max-lg:bg-surface max-lg:px-gutter-lg max-lg:py-gutter-md">
            <Button onClick={() => setEditor('create')}>Add Vehicle</Button>
          </div>
        }
      />
      <div className="flex flex-col gap-gutter-lg lg:flex-row lg:items-center lg:justify-between">
        <label className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search fleet"
            placeholder="Search plate, brand, or model"
            className="w-full rounded-md border border-surface-container-high bg-surface-container py-gutter-sm pr-gutter-lg pl-10 font-body text-body-md outline-none placeholder:text-on-surface-variant focus:border-primary"
          />
        </label>
        <FilterPills
          label="Fleet status filters"
          value={status}
          options={vehicleStatusOptions}
          onChange={setStatus}
        />
      </div>
      <QueryBody
        isLoading={vehicles.isLoading}
        isError={vehicles.isError}
        errorMessage={vehicles.error ? errorMessage(vehicles.error) : undefined}
        isEmpty={!vehicles.isLoading && rows.length === 0}
        loadingLabel="Loading fleet…"
        skeleton={<ListSkeleton label="Loading fleet…" columns={6} />}
        emptyTitle="No vehicles"
        emptyDescription={
          search
            ? 'No vehicles match that search.'
            : 'Add a vehicle to start the fleet.'
        }
        onRetry={() => void vehicles.refetch()}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <THead>
                  <Th>Thumbnail</Th>
                  <Th>Plate</Th>
                  <Th>Brand and Model</Th>
                  <Th>Year</Th>
                  <Th>Daily Rate</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Actions</Th>
                </THead>
                <tbody className="divide-y divide-surface-container-high">
                  {rows.map((vehicle) => (
                    <tr key={vehicle.id}>
                      <Td>
                        <VehicleThumb vehicle={vehicle} />
                      </Td>
                      <Td className="font-mono text-mono-md tabular-nums">
                        {vehicle.licensePlate}
                      </Td>
                      <Td className="font-headline text-title-md">
                        {vehicle.brand} {vehicle.model}
                      </Td>
                      <Td className="tabular-nums text-on-surface-variant">
                        {vehicle.year}
                      </Td>
                      <Td className="font-mono text-mono-md tabular-nums">
                        {formatDailyRate(vehicle.dailyRate)}
                      </Td>
                      <Td>
                        <StatusBadge status={vehicle.status} />
                      </Td>
                      <Td className="text-right">
                        <VehicleActions
                          vehicle={vehicle}
                          onEdit={() => setEditor(vehicle)}
                          onDelete={() => {
                            remove.reset();
                            setPendingDelete(vehicle);
                          }}
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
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
                    {vehicle.year} · {formatDailyRate(vehicle.dailyRate)}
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
      <VehicleFormDialog
        open={editor !== null}
        vehicle={editor === 'create' || editor === null ? null : editor}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete vehicle"
        description={
          pendingDelete
            ? `Remove ${pendingDelete.brand} ${pendingDelete.model} (${pendingDelete.licensePlate}) from the fleet.`
            : ''
        }
        confirmLabel="Delete vehicle"
        pending={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete.id);
        }}
      />
    </div>
  );
}

function VehicleThumb({ vehicle }: { vehicle: Vehicle }) {
  if (vehicle.imageUrl) {
    return (
      <img
        src={mediaUrl(vehicle.imageUrl) ?? undefined}
        alt={`${vehicle.brand} ${vehicle.model}`}
        className="h-10 w-16 shrink-0 rounded-sm bg-surface-container-high object-cover"
      />
    );
  }
  return (
    <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-sm bg-surface-container-high">
      <Car className="size-4 text-on-surface-variant" />
    </div>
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
  return (
    <div className="inline-flex gap-gutter-xs">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Edit ${vehicle.brand} ${vehicle.model}`}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${vehicle.brand} ${vehicle.model}`}
        onClick={onDelete}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}
