import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

export function useVehiclesPage() {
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
