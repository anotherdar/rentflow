import type { AuthResult } from '@rentflow/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import { login } from './api.js';
import type { LoginBody } from './interface.js';

export function useLogin(handlers?: MutationHandlers<AuthResult, LoginBody>) {
  const client = useRentflowClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: LoginBody) => login(client, body),
    onSuccess: async (data, variables) => {
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}
