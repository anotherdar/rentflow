import type { PublicUser, UserRole } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api.js';
import { queryKeys } from '@/lib/query-keys.js';

type RoleFilter = 'ALL' | UserRole;

export function useUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PublicUser | null>(null);
  const [viewing, setViewing] = useState<PublicUser | null>(null);
  const [deleting, setDeleting] = useState<PublicUser | null>(null);
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.me(),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (users.data ?? []).filter((user) => {
      if (role !== 'ALL' && user.role !== role) return false;
      if (!needle) return true;
      return `${user.fullName} ${user.email} ${user.phone ?? ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [users.data, role, search]);

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteUser(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      setDeleting(null);
      setFormOpen(false);
    },
  });

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(user: PublicUser) {
    setEditing(user);
    setFormOpen(true);
  }

  return {
    search,
    setSearch,
    role,
    setRole,
    formOpen,
    setFormOpen,
    editing,
    viewing,
    setViewing,
    deleting,
    setDeleting,
    me,
    users,
    rows,
    remove,
    openCreate,
    openEdit,
  };
}
