import type { Page, PublicUser } from '@rentflow/shared';
import {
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
  changePassword,
  closeAccount,
  createUser,
  currentUser,
  deleteUser,
  fetchUserDocument,
  listUsers,
  updateProfile,
  updateUser,
  uploadMyDocument,
} from './api.js';
import type {
  PasswordChange,
  ProfileUpdate,
  UserCreate,
  UserUpdate,
} from './interface.js';

export const userKeys = {
  me: ['me'] as const,
  list: ['users'] as const,
  document: (userId: string | null) => ['users', userId, 'document'] as const,
};

type QueryOptions = {
  enabled?: boolean;
  retry?: boolean;
};

export function useMe(options?: QueryOptions) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: userKeys.me,
    queryFn: () => currentUser(client),
    ...(options?.enabled !== undefined ? { enabled: options.enabled } : {}),
    ...(options?.retry !== undefined ? { retry: options.retry } : {}),
  });
}

export function useUsers(): UseQueryResult<PublicUser[]>;
export function useUsers(
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): UseQueryResult<Page<PublicUser>>;
export function useUsers(query?: {
  page?: number;
  pageSize?: number;
}): UseQueryResult<PublicUser[] | Page<PublicUser>> {
  const client = useRentflowClient();
  const paged = query?.page !== undefined || query?.pageSize !== undefined;
  return useQuery<PublicUser[] | Page<PublicUser>>({
    queryKey: paged
      ? ([
          ...userKeys.list,
          query?.page ?? 'all',
          query?.pageSize ?? 'all',
        ] as const)
      : userKeys.list,
    queryFn: () => {
      if (
        !query ||
        (query.page === undefined && query.pageSize === undefined)
      ) {
        return listUsers(client);
      }
      if (query.page !== undefined && query.pageSize !== undefined) {
        return listUsers(client, {
          page: query.page,
          pageSize: query.pageSize,
        });
      }
      if (query.page !== undefined)
        return listUsers(client, { page: query.page });
      if (query.pageSize === undefined) throw new Error('pageSize is required');
      return listUsers(client, { pageSize: query.pageSize });
    },
  });
}

export function useUserDocument(userId: string | null, enabled: boolean) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: userKeys.document(userId),
    queryFn: () => {
      if (!userId) throw new Error('User is required');
      return fetchUserDocument(client, userId);
    },
    enabled,
  });
}

export function useUpdateProfile(
  handlers?: MutationHandlers<PublicUser, ProfileUpdate>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: ProfileUpdate) => updateProfile(client, body),
    onSuccess: async (user, variables) => {
      queryClient.setQueryData(userKeys.me, user);
      await queryClient.invalidateQueries({ queryKey: userKeys.list });
      await handlersRef.current?.onSuccess?.(user, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUploadMyDocument(
  handlers?: MutationHandlers<PublicUser, UploadFile>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (document: UploadFile) => uploadMyDocument(client, document),
    onSuccess: async (user, variables) => {
      queryClient.setQueryData(userKeys.me, user);
      await queryClient.invalidateQueries({
        queryKey: userKeys.document(user.id),
      });
      await handlersRef.current?.onSuccess?.(user, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useChangePassword(
  handlers?: MutationHandlers<{ accessToken: string }, PasswordChange>,
) {
  const client = useRentflowClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: PasswordChange) => changePassword(client, body),
    onSuccess: async (data, variables) => {
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useCreateUser(
  handlers?: MutationHandlers<
    PublicUser,
    { body: UserCreate; document?: UploadFile | null }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: { body: UserCreate; document?: UploadFile | null }) =>
      createUser(client, input.body, input.document),
    onSuccess: async (user, variables) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.list });
      await handlersRef.current?.onSuccess?.(user, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUpdateUser(
  handlers?: MutationHandlers<
    PublicUser,
    { id: string; body: UserUpdate; document?: UploadFile | null }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      id: string;
      body: UserUpdate;
      document?: UploadFile | null;
    }) => updateUser(client, input.id, input.body, input.document),
    onSuccess: async (user, variables) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.list });
      await handlersRef.current?.onSuccess?.(user, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useCloseAccount(handlers?: MutationHandlers<void, void>) {
  const client = useRentflowClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: () => closeAccount(client),
    onSuccess: async (data, variables) => {
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useDeleteUser(handlers?: MutationHandlers<void, string>) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => deleteUser(client, id),
    onSuccess: async (data, id) => {
      await queryClient.invalidateQueries({ queryKey: userKeys.list });
      await handlersRef.current?.onSuccess?.(data, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
