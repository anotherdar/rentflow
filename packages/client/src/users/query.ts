import type { PublicUser } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import {
  useRentflowClient,
  type MutationHandlers,
  type UploadFile,
} from '../client.js';
import {
  changePassword,
  createUser,
  currentUser,
  deleteUser,
  fetchUserDocument,
  listUsers,
  updateProfile,
  updateUser,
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

export function useUsers() {
  const client = useRentflowClient();
  return useQuery({
    queryKey: userKeys.list,
    queryFn: () => listUsers(client),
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
  });
}

export function useChangePassword(
  handlers?: MutationHandlers<void, PasswordChange>,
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
  });
}
