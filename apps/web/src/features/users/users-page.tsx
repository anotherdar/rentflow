import type { PublicUser, UserRole } from '@rentflow/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { Dialog } from '@/components/dialog.js';
import { ErrorState, QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage } from '@/lib/api.js';
import { cn } from '@/lib/cn.js';
import { formatDate } from '@/lib/format.js';
import { queryKeys } from '@/lib/query-keys.js';
import { UserFormDialog } from './user-form.js';

type RoleFilter = 'ALL' | UserRole;

function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '');
  return letters.join('') || '?';
}

function licenseStatus(user: PublicUser): 'VERIFIED' | 'MISSING' | 'NA' {
  if (user.role === 'ADMIN') return 'NA';
  return user.documentUrl ? 'VERIFIED' : 'MISSING';
}

export function UsersPage() {
  const { t } = useTranslation();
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

  return (
    <div className="flex flex-col gap-gutter-xl max-lg:pb-20">
      <div className="flex flex-col gap-gutter-lg">
        <PageHeader
          title={t('users.title')}
          description={t('users.description')}
          action={
            <div className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:border-t max-lg:border-surface-container-high max-lg:bg-surface max-lg:px-gutter-lg max-lg:py-gutter-md md:flex md:justify-end">
              <Button onClick={openCreate}>
                <Plus className="size-4" />
                {t('users.create')}
              </Button>
            </div>
          }
        />
        <label className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={t('users.searchLabel')}
            placeholder={t('users.searchPlaceholder')}
            className="w-full rounded border border-surface-container-high bg-surface-container py-gutter-sm pr-gutter-md pl-10 font-body text-body-md outline-none placeholder:text-on-surface-variant focus:border-primary"
          />
        </label>
        <FilterPills
          label={t('users.filters')}
          value={role}
          options={(
            [
              ['ALL', 'common.all'],
              ['CLIENT', 'users.clients'],
              ['ADMIN', 'users.admins'],
            ] as const
          ).map(([value, key]) => ({ value, label: t(key) }))}
          onChange={setRole}
        />
      </div>
      <QueryBody
        isLoading={users.isLoading}
        isError={users.isError}
        errorMessage={users.error ? errorMessage(users.error) : undefined}
        isEmpty={!users.isLoading && rows.length === 0}
        loadingLabel={t('users.loading')}
        skeleton={<ListSkeleton label={t('users.loading')} columns={6} />}
        emptyTitle={t('users.emptyTitle')}
        emptyDescription={
          search || role !== 'ALL'
            ? t('users.emptyFilter')
            : t('users.emptyDefault')
        }
        onRetry={() => void users.refetch()}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <THead>
                  <Th>{t('users.user')}</Th>
                  <Th>{t('users.contact')}</Th>
                  <Th>{t('common.role')}</Th>
                  <Th>{t('users.license')}</Th>
                  <Th>{t('users.joined')}</Th>
                  <Th className="text-right">{t('common.actions')}</Th>
                </THead>
                <tbody className="divide-y divide-surface-container-high">
                  {rows.map((user) => (
                    <tr key={user.id}>
                      <Td>
                        <span className="flex items-center gap-gutter-md">
                          <Avatar
                            name={user.fullName}
                            admin={user.role === 'ADMIN'}
                          />
                          <span className="font-headline text-title-md">
                            {user.fullName}
                          </span>
                        </span>
                      </Td>
                      <Td>
                        <span className="flex flex-col">
                          <span>{user.email}</span>
                          <span className="font-mono text-mono-md text-on-surface-variant">
                            {user.phone ?? '—'}
                          </span>
                        </span>
                      </Td>
                      <Td>
                        <RoleBadge role={user.role} />
                      </Td>
                      <Td>
                        <LicenseLabel user={user} />
                      </Td>
                      <Td className="text-on-surface-variant tabular-nums">
                        {formatDate(user.createdAt)}
                      </Td>
                      <Td className="text-right">
                        <UserActions
                          user={user}
                          self={user.id === me.data?.id}
                          onView={() => setViewing(user)}
                          onEdit={() => openEdit(user)}
                          onDelete={() => setDeleting(user)}
                        />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            }
            cards={rows.map((user) => (
              <li
                key={user.id}
                className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <span className="flex min-w-0 items-center gap-gutter-md">
                    <Avatar
                      name={user.fullName}
                      admin={user.role === 'ADMIN'}
                    />
                    <span className="min-w-0">
                      <span className="block font-headline text-title-md">
                        {user.fullName}
                      </span>
                      <span className="block break-all font-body text-body-sm text-on-surface-variant">
                        {user.email}
                      </span>
                    </span>
                  </span>
                  <RoleBadge role={user.role} />
                </div>
                <p className="font-mono text-body-sm text-on-surface-variant">
                  {t('users.meta', {
                    phone: user.phone ?? t('common.noPhone'),
                    date: formatDate(user.createdAt),
                  })}
                </p>
                <LicenseLabel user={user} />
                <UserActions
                  user={user}
                  self={user.id === me.data?.id}
                  wide
                  onView={() => setViewing(user)}
                  onEdit={() => openEdit(user)}
                  onDelete={() => setDeleting(user)}
                />
              </li>
            ))}
          />
        </Panel>
      </QueryBody>
      <UserFormDialog
        open={formOpen}
        user={editing}
        canDelete={editing !== null && editing.id !== me.data?.id}
        onDelete={() => {
          if (!editing) return;
          setDeleting(editing);
          setFormOpen(false);
        }}
        onOpenChange={setFormOpen}
      />
      <LicenseDialog
        user={viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={t('users.deleteTitle')}
        description={
          deleting
            ? t('users.deleteDescription', { name: deleting.fullName })
            : ''
        }
        confirmLabel={t('users.deleteConfirm')}
        pending={remove.isPending}
        error={remove.error ? errorMessage(remove.error) : null}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
            remove.reset();
          }
        }}
      />
    </div>
  );
}

function Avatar({ name, admin }: { name: string; admin: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded font-headline text-label-sm',
        admin
          ? 'border border-primary bg-primary-container text-on-primary-container'
          : 'border border-surface-container-high bg-surface text-on-surface',
      )}
    >
      {initials(name)}
    </span>
  );
}

function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-gutter-md py-gutter-xs font-body text-label-sm uppercase',
        role === 'ADMIN'
          ? 'bg-primary text-on-primary'
          : 'border border-outline-variant bg-surface-container-high text-on-surface',
      )}
    >
      {t(`status.${role}`)}
    </span>
  );
}

function LicenseLabel({ user }: { user: PublicUser }) {
  const { t } = useTranslation();
  const status = licenseStatus(user);
  if (status === 'NA') {
    return (
      <span className="font-mono text-mono-md text-on-surface-variant">
        {t('common.na')}
      </span>
    );
  }
  return <StatusBadge status={status} />;
}

function UserActions({
  user,
  self,
  wide = false,
  onView,
  onEdit,
  onDelete,
}: {
  user: PublicUser;
  self: boolean;
  wide?: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const canView = licenseStatus(user) === 'VERIFIED';
  return (
    <div
      className={cn('inline-flex items-center gap-gutter-xs', wide && 'w-full')}
    >
      <Button
        size="icon"
        variant="ghost"
        aria-label={t('common.viewLicenseNamed', { name: user.fullName })}
        disabled={!canView}
        onClick={onView}
      >
        <Eye className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={t('common.editNamed', { name: user.fullName })}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={t('common.deleteNamed', { name: user.fullName })}
        disabled={self}
        onClick={onDelete}
        className="text-on-surface-variant hover:bg-error hover:text-on-error"
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

function LicenseDialog({
  user,
  onOpenChange,
}: {
  user: PublicUser | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const document = useQuery({
    queryKey: ['users', user?.id ?? 'none', 'document'],
    queryFn: () => api.userDocument(user?.id ?? ''),
    enabled: Boolean(user?.documentUrl),
  });
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!document.data) return;
    const url = URL.createObjectURL(document.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [document.data]);

  const image = document.data?.type.startsWith('image/') ?? false;

  return (
    <Dialog
      open={user !== null}
      onOpenChange={onOpenChange}
      title={user?.fullName ?? t('users.licenseTitle')}
      description={t('users.licenseDescription')}
    >
      {document.isLoading ? (
        <p className="font-body text-body-md text-on-surface-variant">
          {t('users.loadingLicense')}
        </p>
      ) : document.error ? (
        <ErrorState
          message={errorMessage(document.error)}
          onRetry={() => void document.refetch()}
        />
      ) : src && image ? (
        <img
          src={src}
          alt={t('users.licenseAlt')}
          className="max-h-80 w-full rounded border border-surface-container-high bg-surface object-contain"
        />
      ) : (
        <p className="font-body text-body-md text-on-surface-variant">
          {t('users.noLicenseImage')}
        </p>
      )}
    </Dialog>
  );
}
