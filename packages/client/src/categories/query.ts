import type { Page, VehicleCategory } from '@rentflow/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import {
  deleteCategory,
  listActiveCategories,
  listCategories,
  saveCategory,
} from './api.js';
import type { CategorySave } from './interface.js';

export const categoryKeys = {
  list: ['vehicle-categories'] as const,
  active: (agencyId?: string) =>
    ['vehicle-categories', 'active', agencyId ?? 'ALL'] as const,
};

export function useActiveCategories(agencyId?: string) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: categoryKeys.active(agencyId),
    queryFn: () => listActiveCategories(client, agencyId),
  });
}

type QueryOptions = {
  enabled?: boolean;
  page?: number;
  pageSize?: number;
};

export function useCategories(options?: {
  enabled?: boolean;
}): UseQueryResult<VehicleCategory[]>;
export function useCategories(
  options:
    | { enabled?: boolean; page: number; pageSize?: number }
    | { enabled?: boolean; page?: number; pageSize: number },
): UseQueryResult<Page<VehicleCategory>>;
export function useCategories(
  options?: QueryOptions,
): UseQueryResult<VehicleCategory[] | Page<VehicleCategory>> {
  const client = useRentflowClient();
  const paged = options?.page !== undefined || options?.pageSize !== undefined;
  return useQuery<VehicleCategory[] | Page<VehicleCategory>>({
    queryKey: paged
      ? ([
          ...categoryKeys.list,
          options?.page ?? 'all',
          options?.pageSize ?? 'all',
        ] as const)
      : categoryKeys.list,
    queryFn: () => {
      if (
        !options ||
        (options.page === undefined && options.pageSize === undefined)
      ) {
        return listCategories(client);
      }
      if (options.page !== undefined && options.pageSize !== undefined) {
        return listCategories(client, {
          page: options.page,
          pageSize: options.pageSize,
        });
      }
      if (options.page !== undefined) {
        return listCategories(client, { page: options.page });
      }
      if (options.pageSize === undefined) {
        throw new Error('pageSize is required');
      }
      return listCategories(client, { pageSize: options.pageSize });
    },
    ...(options?.enabled !== undefined ? { enabled: options.enabled } : {}),
  });
}

export function useSaveCategory(
  handlers?: MutationHandlers<VehicleCategory, CategorySave>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (values: CategorySave) => saveCategory(client, values),
    onSuccess: async (category, variables) => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.list });
      await handlersRef.current?.onSuccess?.(category, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useDeleteCategory(handlers?: MutationHandlers<void, string>) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => deleteCategory(client, id),
    onSuccess: async (data, id) => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.list });
      await handlersRef.current?.onSuccess?.(data, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
