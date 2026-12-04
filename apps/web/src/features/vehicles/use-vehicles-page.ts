import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import { useDeleteVehicle, useVehicles } from '@rentflow/client';
import { useMemo, useState } from 'react';
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';

export function useVehiclesPage() {
  const [status, setStatus] = useState<VehicleStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Vehicle | null | 'create'>(null);
  const [pendingDelete, setPendingDelete] = useState<Vehicle | null>(null);
  const vehicles = useVehicles(status === 'ALL' ? undefined : status);
  const remove = useDeleteVehicle({
    onSuccess: () => {
      notify.success(i18n.t('toast.vehicleDeleted'));
      setPendingDelete(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.deleteFailed'), {
        description: errorMessage(error),
      }),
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

  return {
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
  };
}
