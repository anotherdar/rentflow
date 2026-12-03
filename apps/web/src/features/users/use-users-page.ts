import { useDeleteUser, useMe, useUsers } from '@rentflow/client';
import type { PublicUser, UserRole } from '@rentflow/shared';
import { useMemo, useState } from 'react';

type RoleFilter = 'ALL' | UserRole;

export function useUsersPage() {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PublicUser | null>(null);
  const [viewing, setViewing] = useState<PublicUser | null>(null);
  const [deleting, setDeleting] = useState<PublicUser | null>(null);
  const me = useMe();
  const users = useUsers();
  const remove = useDeleteUser({
    onSuccess: () => {
      setDeleting(null);
      setFormOpen(false);
    },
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
