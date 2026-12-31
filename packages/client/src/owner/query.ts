import type {
  OwnerAgencyDetail,
  OwnerAgencyRow,
  OwnerUser,
  OwnerUserDetail,
  Page,
} from '@rentflow/shared';
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useRentflowClient, type MutationHandlers } from '../client.js';
import {
  createOwnerBoost,
  createOwnerCampaign,
  createOwnerStaff,
  deleteOwnerBoost,
  deleteOwnerCampaign,
  getOwnerAgency,
  getOwnerReport,
  getOwnerUser,
  listOwnerAgencies,
  listOwnerBoosts,
  listOwnerCampaigns,
  listOwnerPayments,
  listOwnerUsers,
  recordOwnerPayment,
  restoreOwnerAgency,
  restoreOwnerUser,
  setOwnerPlan,
  suspendOwnerAgency,
  suspendOwnerUser,
  unlockOwnerUser,
} from './api.js';
import type {
  OwnerAgencyFilter,
  OwnerStaffCreate,
  OwnerUserFilter,
} from './interface.js';

export const ownerKeys = {
  agencies: ['owner', 'agencies'] as const,
  agency: (id: string) => ['owner', 'agencies', id] as const,
  users: ['owner', 'users'] as const,
  user: (id: string) => ['owner', 'users', id] as const,
  report: ['owner', 'report'] as const,
  payments: (id: string) => ['owner', 'agencies', id, 'payments'] as const,
  boosts: (id: string) => ['owner', 'agencies', id, 'boosts'] as const,
  campaigns: (id: string) => ['owner', 'agencies', id, 'campaigns'] as const,
};

export function useOwnerAgencies(): UseQueryResult<OwnerAgencyRow[]>;
export function useOwnerAgencies(
  query:
    { page: number; pageSize?: number } | { page?: number; pageSize: number },
): UseQueryResult<Page<OwnerAgencyRow>>;
export function useOwnerAgencies(
  query?: OwnerAgencyFilter,
): UseQueryResult<OwnerAgencyRow[] | Page<OwnerAgencyRow>> {
  const client = useRentflowClient();
  const paged = query?.page !== undefined || query?.pageSize !== undefined;
  return useQuery<OwnerAgencyRow[] | Page<OwnerAgencyRow>>({
    queryKey: paged
      ? ([
          ...ownerKeys.agencies,
          query?.page ?? 'all',
          query?.pageSize ?? 'all',
        ] as const)
      : ownerKeys.agencies,
    queryFn: () => {
      if (
        !query ||
        (query.page === undefined && query.pageSize === undefined)
      ) {
        return listOwnerAgencies(client);
      }
      if (query.page !== undefined && query.pageSize !== undefined) {
        return listOwnerAgencies(client, {
          page: query.page,
          pageSize: query.pageSize,
        });
      }
      if (query.page !== undefined) {
        return listOwnerAgencies(client, { page: query.page });
      }
      if (query.pageSize === undefined) throw new Error('pageSize is required');
      return listOwnerAgencies(client, { pageSize: query.pageSize });
    },
  });
}

export function useOwnerAgency(id: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.agency(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('Agency is required');
      return getOwnerAgency(client, id);
    },
    enabled: Boolean(id),
  });
}

export function useOwnerUsers(): UseQueryResult<OwnerUser[]>;
export function useOwnerUsers(
  query: OwnerUserFilter &
    ({ page: number; pageSize?: number } | { page?: number; pageSize: number }),
): UseQueryResult<Page<OwnerUser>>;
export function useOwnerUsers(
  query?: OwnerUserFilter,
): UseQueryResult<OwnerUser[] | Page<OwnerUser>> {
  const client = useRentflowClient();
  const paged = query?.page !== undefined || query?.pageSize !== undefined;
  return useQuery<OwnerUser[] | Page<OwnerUser>>({
    queryKey: [
      ...ownerKeys.users,
      query?.role ?? 'ALL',
      query?.q ?? '',
      paged ? (query?.page ?? 'all') : 'all',
      paged ? (query?.pageSize ?? 'all') : 'all',
    ] as const,
    queryFn: () => {
      if (!query) return listOwnerUsers(client);
      if (query.page !== undefined && query.pageSize !== undefined) {
        return listOwnerUsers(client, {
          role: query.role,
          q: query.q,
          page: query.page,
          pageSize: query.pageSize,
        });
      }
      if (query.page !== undefined) {
        return listOwnerUsers(client, {
          role: query.role,
          q: query.q,
          page: query.page,
        });
      }
      if (query.pageSize !== undefined) {
        return listOwnerUsers(client, {
          role: query.role,
          q: query.q,
          pageSize: query.pageSize,
        });
      }
      return listOwnerUsers(client, { role: query.role, q: query.q });
    },
  });
}

export function useOwnerUser(id: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.user(id ?? ''),
    queryFn: () => {
      if (!id) throw new Error('User is required');
      return getOwnerUser(client, id);
    },
    enabled: Boolean(id),
  });
}

export function useOwnerReport() {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.report,
    queryFn: () => getOwnerReport(client),
  });
}

async function invalidateOwnerAgencies(
  queryClient: ReturnType<typeof useQueryClient>,
  id?: string,
) {
  await queryClient.invalidateQueries({ queryKey: ownerKeys.agencies });
  await queryClient.invalidateQueries({ queryKey: ownerKeys.report });
  if (id) {
    await queryClient.invalidateQueries({ queryKey: ownerKeys.agency(id) });
  }
}

async function invalidateOwnerUsers(
  queryClient: ReturnType<typeof useQueryClient>,
  id?: string,
) {
  await queryClient.invalidateQueries({ queryKey: ownerKeys.users });
  await queryClient.invalidateQueries({ queryKey: ownerKeys.report });
  if (id) {
    await queryClient.invalidateQueries({ queryKey: ownerKeys.user(id) });
  }
}

export function useSuspendOwnerAgency(
  handlers?: MutationHandlers<OwnerAgencyDetail, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => suspendOwnerAgency(client, id),
    onSuccess: async (agency, id) => {
      await invalidateOwnerAgencies(queryClient, id);
      await handlersRef.current?.onSuccess?.(agency, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useRestoreOwnerAgency(
  handlers?: MutationHandlers<OwnerAgencyDetail, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => restoreOwnerAgency(client, id),
    onSuccess: async (agency, id) => {
      await invalidateOwnerAgencies(queryClient, id);
      await handlersRef.current?.onSuccess?.(agency, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useCreateOwnerStaff(
  handlers?: MutationHandlers<OwnerUser, { body: OwnerStaffCreate }>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: { body: OwnerStaffCreate }) =>
      createOwnerStaff(client, input.body),
    onSuccess: async (user, variables) => {
      await invalidateOwnerUsers(queryClient);
      await handlersRef.current?.onSuccess?.(user, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useSuspendOwnerUser(
  handlers?: MutationHandlers<OwnerUser, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => suspendOwnerUser(client, id),
    onSuccess: async (user, id) => {
      await invalidateOwnerUsers(queryClient, id);
      await handlersRef.current?.onSuccess?.(user, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useRestoreOwnerUser(
  handlers?: MutationHandlers<OwnerUser, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => restoreOwnerUser(client, id),
    onSuccess: async (user, id) => {
      await invalidateOwnerUsers(queryClient, id);
      await handlersRef.current?.onSuccess?.(user, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useUnlockOwnerUser(
  handlers?: MutationHandlers<OwnerUser, string>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (id: string) => unlockOwnerUser(client, id),
    onSuccess: async (user, id) => {
      await invalidateOwnerUsers(queryClient, id);
      await handlersRef.current?.onSuccess?.(user, id);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useOwnerPayments(agencyId: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.payments(agencyId ?? ''),
    queryFn: () => listOwnerPayments(client, agencyId ?? ''),
    enabled: Boolean(agencyId),
  });
}

export function useOwnerBoosts(agencyId: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.boosts(agencyId ?? ''),
    queryFn: () => listOwnerBoosts(client, agencyId ?? ''),
    enabled: Boolean(agencyId),
  });
}

export function useOwnerCampaigns(agencyId: string | undefined) {
  const client = useRentflowClient();
  return useQuery({
    queryKey: ownerKeys.campaigns(agencyId ?? ''),
    queryFn: () => listOwnerCampaigns(client, agencyId ?? ''),
    enabled: Boolean(agencyId),
  });
}

export function useRecordOwnerPayment(
  handlers?: MutationHandlers<
    unknown,
    {
      agencyId: string;
      amountCents: number;
      kind: 'PLAN' | 'BOOST' | 'CAMPAIGN' | 'LATE_FEE';
      paidAt: string;
    }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      agencyId: string;
      amountCents: number;
      kind: 'PLAN' | 'BOOST' | 'CAMPAIGN' | 'LATE_FEE';
      paidAt: string;
    }) =>
      recordOwnerPayment(client, input.agencyId, {
        amountCents: input.amountCents,
        kind: input.kind,
        paidAt: input.paidAt,
      }),
    onSuccess: async (payment, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.payments(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(payment, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useSetOwnerPlan(
  handlers?: MutationHandlers<
    OwnerAgencyDetail,
    { agencyId: string; plan: 'FREE' | 'FLEET' | 'PLUS'; vehicleCap?: number }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      agencyId: string;
      plan: 'FREE' | 'FLEET' | 'PLUS';
      vehicleCap?: number;
    }) =>
      setOwnerPlan(client, input.agencyId, {
        plan: input.plan,
        vehicleCap: input.vehicleCap,
      }),
    onSuccess: async (agency, variables) => {
      queryClient.setQueryData(ownerKeys.agency(variables.agencyId), agency);
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.payments(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(agency, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useCreateOwnerBoost(
  handlers?: MutationHandlers<
    unknown,
    { agencyId: string; vehicleId: string; startsAt: string; endsAt: string }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      agencyId: string;
      vehicleId: string;
      startsAt: string;
      endsAt: string;
    }) =>
      createOwnerBoost(client, input.vehicleId, {
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      }),
    onSuccess: async (boost, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.boosts(variables.agencyId),
      });
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.payments(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(boost, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useDeleteOwnerBoost(
  handlers?: MutationHandlers<void, { agencyId: string; id: string }>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: { agencyId: string; id: string }) =>
      deleteOwnerBoost(client, input.id),
    onSuccess: async (result, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.boosts(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(result, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useCreateOwnerCampaign(
  handlers?: MutationHandlers<
    unknown,
    { agencyId: string; startsAt: string; endsAt: string }
  >,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: {
      agencyId: string;
      startsAt: string;
      endsAt: string;
    }) =>
      createOwnerCampaign(client, input.agencyId, {
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      }),
    onSuccess: async (campaign, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.campaigns(variables.agencyId),
      });
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.payments(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(campaign, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export function useDeleteOwnerCampaign(
  handlers?: MutationHandlers<void, { agencyId: string; id: string }>,
) {
  const client = useRentflowClient();
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  return useMutation({
    mutationFn: (input: { agencyId: string; id: string }) =>
      deleteOwnerCampaign(client, input.id),
    onSuccess: async (result, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ownerKeys.campaigns(variables.agencyId),
      });
      await handlersRef.current?.onSuccess?.(result, variables);
    },
    onError: (error) => {
      handlersRef.current?.onError?.(error);
    },
  });
}

export type { OwnerUserDetail };
