import type { AuthResult } from '@rentflow/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import type { RegisterAgencyBody } from '../agencies/interface.js';
import { login, register, registerAgency } from './api.js';
import type { LoginBody, RegisterBody } from './interface.js';

export function useRegister(
  handlers?: MutationHandlers<AuthResult, RegisterBody>,
) {
  const client = useRentflowClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: RegisterBody) => register(client, body),
    onSuccess: async (data, variables) => {
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useRegisterAgency(
  handlers?: MutationHandlers<AuthResult, RegisterAgencyBody>,
) {
  const client = useRentflowClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (body: RegisterAgencyBody) => registerAgency(client, body),
    onSuccess: async (data, variables) => {
      await handlersRef.current?.onSuccess?.(data, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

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
