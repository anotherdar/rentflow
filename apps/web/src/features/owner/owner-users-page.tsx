import type { OwnerUser, UserRole } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { ListToolbar, SearchField } from '@/components/search-field.js';
import {
  PageFrame,
  PageHeader,
  PageScroll,
  Panel,
  StatusBadge,
} from '@/components/status.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.js';
import { errorMessage } from '@/lib/error-message.js';
import { formatDate } from '@/lib/format.js';
import { OwnerStaffForm } from './owner-staff-form.js';
import { isUserLocked, useOwnerUsersPage } from './use-owner-users-page.js';

export function OwnerUsersPage() {
  const { t } = useTranslation();
  const {
    search,
    setSearch,
    role,
    setRole,
    formOpen,
    setFormOpen,
    suspending,
    setSuspending,
    restoring,
    setRestoring,
    unlocking,
    setUnlocking,
    me,
    users,
    rows,
    suspend,
    restore,
    unlock,
  } = useOwnerUsersPage();

  return (
    <PageFrame>
      <PageHeader
        title={t('owner.usersTitle')}
        description={t('owner.usersDescription')}
        action={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="size-4" />
            {t('owner.createStaff')}
          </Button>
        }
      />
      <ListToolbar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            label={t('owner.usersSearchLabel')}
            placeholder={t('users.searchPlaceholder')}
          />
        }
      >
        <FilterPills
          label={t('users.filters')}
          value={role}
          options={(
            [
              ['ALL', 'common.all'],
              ['OWNER', 'status.OWNER'],
              ['AGENCY', 'status.AGENCY'],
              ['STAFF', 'status.STAFF'],
              ['CLIENT', 'status.CLIENT'],
            ] as const
          ).map(([value, key]) => ({ value, label: t(key) }))}
          onChange={setRole}
        />
      </ListToolbar>
      <PageScroll className="max-lg:pb-20">
        <QueryBody
          isLoading={users.isLoading}
          isError={users.isError}
          errorMessage={users.error ? errorMessage(users.error) : undefined}
          isEmpty={!users.isLoading && rows.length === 0}
          loadingLabel={t('owner.usersLoading')}
          skeleton={<ListSkeleton label={t('owner.usersLoading')} columns={6} />}
          emptyTitle={t('owner.usersEmptyTitle')}
          emptyDescription={
            search || role !== 'ALL'
              ? t('users.emptyFilter')
              : t('owner.usersEmpty')
          }
          onRetry={() => void users.refetch()}
        >
          <Panel>
            <ResponsiveRecords
              table={
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('users.user')}</TableHead>
                      <TableHead>{t('users.contact')}</TableHead>
                      <TableHead>{t('common.role')}</TableHead>
                      <TableHead>{t('common.status')}</TableHead>
                      <TableHead>{t('users.joined')}</TableHead>
                      <TableHead className="text-right">
                        {t('common.actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-surface-container-high">
                    {rows.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <Link
                            to="/owner/users/$id"
                            params={{ id: user.id }}
                            className="font-headline text-title-md text-primary"
                          >
                            {user.fullName}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <span className="flex flex-col">
                            <span>{user.email}</span>
                            <span className="font-mono text-mono-md text-on-surface-variant">
                              {user.phone ?? '—'}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>
                          <RoleLabel role={user.role} />
                        </TableCell>
                        <TableCell>
                          <AccountStatus user={user} />
                        </TableCell>
                        <TableCell className="text-on-surface-variant tabular-nums">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <UserActions
                            user={user}
                            self={user.id === me.data?.id}
                            onSuspend={() => setSuspending(user)}
                            onRestore={() => setRestoring(user)}
                            onUnlock={() => setUnlocking(user)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              }
              cards={rows.map((user) => (
                <li
                  key={user.id}
                  className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <Link
                      to="/owner/users/$id"
                      params={{ id: user.id }}
                      className="min-w-0 font-headline text-title-md text-primary"
                    >
                      {user.fullName}
                    </Link>
                    <AccountStatus user={user} />
                  </div>
                  <p className="break-all font-body text-body-sm text-on-surface-variant">
                    {user.email}
                  </p>
                  <RoleLabel role={user.role} />
                  <UserActions
                    user={user}
                    self={user.id === me.data?.id}
                    wide
                    onSuspend={() => setSuspending(user)}
                    onRestore={() => setRestoring(user)}
                    onUnlock={() => setUnlocking(user)}
                  />
                </li>
              ))}
            />
          </Panel>
        </QueryBody>
      </PageScroll>
      <OwnerStaffForm open={formOpen} onOpenChange={setFormOpen} />
      <ConfirmDialog
        open={suspending !== null}
        title={t('owner.suspendUserTitle')}
        description={
          suspending
            ? t('owner.suspendUserDescription', { name: suspending.fullName })
            : ''
        }
        confirmLabel={t('owner.suspend')}
        pending={suspend.isPending}
        onConfirm={() => {
          if (suspending) suspend.mutate(suspending.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setSuspending(null);
            suspend.reset();
          }
        }}
      />
      <ConfirmDialog
        open={restoring !== null}
        title={t('owner.restoreUserTitle')}
        description={
          restoring
            ? t('owner.restoreUserDescription', { name: restoring.fullName })
            : ''
        }
        confirmLabel={t('owner.restore')}
        confirmVariant="default"
        pending={restore.isPending}
        onConfirm={() => {
          if (restoring) restore.mutate(restoring.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setRestoring(null);
            restore.reset();
          }
        }}
      />
      <ConfirmDialog
        open={unlocking !== null}
        title={t('owner.unlockUserTitle')}
        description={
          unlocking
            ? t('owner.unlockUserDescription', { name: unlocking.fullName })
            : ''
        }
        confirmLabel={t('owner.unlock')}
        confirmVariant="default"
        pending={unlock.isPending}
        onConfirm={() => {
          if (unlocking) unlock.mutate(unlocking.id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setUnlocking(null);
            unlock.reset();
          }
        }}
      />
    </PageFrame>
  );
}

function RoleLabel({ role }: { role: UserRole }) {
  const { t } = useTranslation();
  return (
    <span className="font-body text-label-sm uppercase text-on-surface">
      {t(`status.${role}`)}
    </span>
  );
}

export function AccountStatus({ user }: { user: OwnerUser }) {
  if (user.suspendedAt) return <StatusBadge status="SUSPENDED" />;
  if (isUserLocked(user)) return <StatusBadge status="LOCKED" />;
  return <StatusBadge status="ACTIVE" />;
}

function UserActions({
  user,
  self,
  wide = false,
  onSuspend,
  onRestore,
  onUnlock,
}: {
  user: OwnerUser;
  self: boolean;
  wide?: boolean;
  onSuspend: () => void;
  onRestore: () => void;
  onUnlock: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={
        wide
          ? 'flex w-full flex-col gap-gutter-sm'
          : 'inline-flex items-center gap-gutter-xs'
      }
    >
      {user.suspendedAt ? (
        <Button variant="secondary" onClick={onRestore}>
          {t('owner.restore')}
        </Button>
      ) : (
        <Button variant="destructive" disabled={self} onClick={onSuspend}>
          {t('owner.suspend')}
        </Button>
      )}
      {isUserLocked(user) ? (
        <Button variant="secondary" onClick={onUnlock}>
          {t('owner.unlock')}
        </Button>
      ) : null}
    </div>
  );
}
