import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import { useDeleteVehicle, useVehicles } from '@rentflow/client';
import { useMemo, useState } from 'react';

export function useVehiclesPage() {
  const [status, setStatus] = useState<VehicleStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Vehicle | null | 'create'>(null);
  const [pendingDelete, setPendingDelete] = useState<Vehicle | null>(null);
  const vehicles = useVehicles(status === 'ALL' ? undefined : status);
  const remove = useDeleteVehicle({
    onSuccess: () => setPendingDelete(null),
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
