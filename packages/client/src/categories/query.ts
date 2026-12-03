import type { VehicleCategory } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import { deleteCategory, listCategories, saveCategory } from './api.js';
import type { CategorySave } from './interface.js';

export const categoryKeys = {
  list: ['vehicle-categories'] as const,
};

type QueryOptions = {
  enabled?: boolean;
};

export function useCategories(options?: QueryOptions) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: categoryKeys.list,
    queryFn: () => listCategories(client),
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
  });
}
