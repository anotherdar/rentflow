import type { Page, Vehicle, VehicleStatus } from '@rentflow/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRef } from 'react';
import {
  useRentflowClient,
  type MutationHandlers,
  type UploadFile,
} from '../client.js';
import {
  createVehicle,
  deleteVehicle,
  getVehicle,
  listVehicleCatalog,
  listVehicles,
  updateVehicle,
} from './api.js';
import type { VehicleCreate, VehicleWrite } from './interface.js';

export const vehicleKeys = {
  all: ['vehicles'] as const,
  list: (status?: VehicleStatus) => ['vehicles', status ?? 'ALL'] as const,
  detail: (id: string) => ['vehicles', 'detail', id] as const,
  catalog: (q: string, category: string, agencySlug: string) =>
    ['vehicles', 'catalog', q, category, agencySlug] as const,
};

export const catalogPageSize = 12;

export function useVehicleCatalog(input: {
  q?: string;
  categoryId?: string;
  category?: string;
  agencyId?: string;
  agencySlug?: string;
}) {
  const client = useRentflowClient();
  const q = input.q?.trim() ?? '';
  const category = input.category ?? input.categoryId ?? 'ALL';
  const agencySlug = input.agencySlug ?? 'ALL';
  return useInfiniteQuery({
    queryKey: vehicleKeys.catalog(q, category, agencySlug),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      listVehicleCatalog(client, {
        q: q || undefined,
        categoryId: input.categoryId,
        category: input.category,
        agencyId: input.agencyId,
        agencySlug: input.agencySlug,
        page: pageParam,
        pageSize: catalogPageSize,
      }),
    getNextPageParam: (page) => {
      if (page.page * page.pageSize >= page.total) return undefined;
      return page.page + 1;
    },
  });
}

export function useVehicle(id: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: vehicleKeys.detail(id ?? ''),
    queryFn: () => getVehicle(client, id ?? ''),
    enabled: Boolean(id),
  });
}

export function useVehicles(status?: VehicleStatus): UseQueryResult<Vehicle[]>;
export function useVehicles(
  status: VehicleStatus | undefined,
  page:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): UseQueryResult<Page<Vehicle>>;
export function useVehicles(
  status?: VehicleStatus,
  page?: { page?: number; pageSize?: number },
): UseQueryResult<Vehicle[] | Page<Vehicle>> {
  const client = useRentflowClient();
  const paged = page?.page !== undefined || page?.pageSize !== undefined;
  return useQuery<Vehicle[] | Page<Vehicle>>({
    queryKey: paged
      ? ([
          ...vehicleKeys.list(status),
          page?.page ?? 'all',
          page?.pageSize ?? 'all',
        ] as const)
      : vehicleKeys.list(status),
    queryFn: () => {
      if (!page || (page.page === undefined && page.pageSize === undefined)) {
        if (status === undefined) return listVehicles(client);
        return listVehicles(client, { status });
      }
      if (page.page !== undefined && page.pageSize !== undefined) {
        return listVehicles(client, {
          status,
          page: page.page,
          pageSize: page.pageSize,
        });
      }
      if (page.page !== undefined) {
        return listVehicles(client, { status, page: page.page });
      }
      if (page.pageSize === undefined) {
        throw new Error('pageSize is required');
      }
      return listVehicles(client, { status, pageSize: page.pageSize });
    },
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
    onError: (error) => {
      handlersRef.current?.onError?.(error);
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
    onError: (error) => {
      handlersRef.current?.onError?.(error);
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
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
