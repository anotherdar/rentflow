import type { Vehicle, VehicleStatus } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import {
  useRentflowClient,
  type MutationHandlers,
  type UploadFile,
} from '../client.js';
import {
  createVehicle,
  deleteVehicle,
  listVehicles,
  updateVehicle,
} from './api.js';
import type { VehicleCreate, VehicleWrite } from './interface.js';

export const vehicleKeys = {
  all: ['vehicles'] as const,
  list: (status?: VehicleStatus) => ['vehicles', status ?? 'ALL'] as const,
};

export function useVehicles(status?: VehicleStatus) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: vehicleKeys.list(status),
    queryFn: () => listVehicles(client, status),
  });
}

export function useCreateVehicle(
  handlers?: MutationHandlers<
    Vehicle,
    { body: VehicleCreate; image?: UploadFile | null }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: { body: VehicleCreate; image?: UploadFile | null }) =>
      createVehicle(client, input.body, input.image),
    onSuccess: async (vehicle, variables) => {
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
      await handlersRef.current?.onSuccess?.(vehicle, variables);
    },
  });
}

export function useUpdateVehicle(
  handlers?: MutationHandlers<
    Vehicle,
    { id: string; body: Partial<VehicleWrite>; image?: UploadFile | null }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      id: string;
      body: Partial<VehicleWrite>;
      image?: UploadFile | null;
    }) => updateVehicle(client, input.id, input.body, input.image),
    onSuccess: async (vehicle, variables) => {
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
      await handlersRef.current?.onSuccess?.(vehicle, variables);
    },
  });
}

export function useDeleteVehicle(handlers?: MutationHandlers<void, string>) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => deleteVehicle(client, id),
    onSuccess: async (data, id) => {
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.all });
      await handlersRef.current?.onSuccess?.(data, id);
    },
  });
}
