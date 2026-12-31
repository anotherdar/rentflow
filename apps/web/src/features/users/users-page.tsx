import type { PublicUser, UserRole } from '@rentflow/shared';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { Dialog } from '@/components/dialog.js';
import { ErrorState, QueryBody } from '@/components/feedback.js';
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
import { cn } from '@/lib/cn.js';
import { formatDate } from '@/lib/format.js';
import { useLicenseDocument } from './use-license-document.js';
import { useUsersPage } from './use-users-page.js';
import { UserFormDialog } from './user-form.js';
import { useCurrentAgency } from '@rentflow/client';
import { PremiumButton } from '@/components/premium-button.js';
import { UpsellDialog } from '@/components/upsell-dialog.js';
import { planLocked, upsellKey } from '@/lib/plan-lock.js';
import { useState } from 'react';

function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '');
  return letters.join('') || '?';
}

function licenseStatus(user: PublicUser): 'VERIFIED' | 'MISSING' | 'NA' {
  if (user.role === 'AGENCY' || user.role === 'STAFF') return 'NA';
  return user.documentUrl ? 'VERIFIED' : 'MISSING';
}

function canDeleteUser(user: PublicUser, selfId: string | undefined): boolean {
  if (user.role === 'AGENCY') return false;
  return user.id !== selfId;
}

export function UsersPage() {
  const { t } = useTranslation();
  const {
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
  } = useUsersPage();
  const agency = useCurrentAgency();
  const [upsell, setUpsell] = useState(false);
  const locked = planLocked(agency.data, 'staff');

  return (
    <PageFrame>
      <PageHeader
        title={t('users.title')}
        description={t('users.description')}
        action={
          <PremiumButton
            locked={locked}
            onClick={() => {
              if (locked) {
                setUpsell(true);
                return;
              }
              openCreate();
            }}
          >
            <Plus className="size-4" />
            {t('users.create')}
          </PremiumButton>
        }
      />
      <ListToolbar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            label={t('users.searchLabel')}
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
              ['AGENCY', 'users.agency'],
              ['STAFF', 'users.staff'],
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
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('users.user')}</TableHead>
                      <TableHead>{t('users.contact')}</TableHead>
                      <TableHead>{t('common.role')}</TableHead>
                      <TableHead>{t('users.license')}</TableHead>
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
                          <span className="flex items-center gap-gutter-md">
                            <Avatar
                              name={user.fullName}
                              admin={user.role === 'AGENCY'}
                            />
                            <span className="font-headline text-title-md">
                              {user.fullName}
                            </span>
                          </span>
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
                          <RoleBadge role={user.role} />
                        </TableCell>
                        <TableCell>
                          <LicenseLabel user={user} />
                        </TableCell>
                        <TableCell className="text-on-surface-variant tabular-nums">
                          {formatDate(user.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <UserActions
                            user={user}
                            self={!canDeleteUser(user, me.data?.id)}
                            onView={() => setViewing(user)}
                            onEdit={() => openEdit(user)}
                            onDelete={() => setDeleting(user)}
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
                    <span className="flex min-w-0 items-center gap-gutter-md">
                      <Avatar
                        name={user.fullName}
                        admin={user.role === 'AGENCY'}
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
                    self={!canDeleteUser(user, me.data?.id)}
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
      </PageScroll>
      <UserFormDialog
        open={formOpen}
        user={editing}
        canDelete={editing !== null && canDeleteUser(editing, me.data?.id)}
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
      <UpsellDialog
        open={upsell}
        message={t(upsellKey(agency.data?.plan ?? 'FREE', 'staff'))}
        onOpenChange={setUpsell}
      />
    </PageFrame>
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
        role === 'AGENCY'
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
  const canView = licenseStatus(user) !== 'NA';
  return (
    <div
      className={cn('inline-flex items-center gap-gutter-xs', wide && 'w-full')}
    >
      <Button
        size="icon"
        variant="secondary"
        aria-label={t('common.viewLicenseNamed', { name: user.fullName })}
        disabled={!canView}
        onClick={onView}
      >
        <Eye className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="secondary"
        aria-label={t('common.editNamed', { name: user.fullName })}
        onClick={onEdit}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        size="icon"
        variant="destructive"
        aria-label={t('common.deleteNamed', { name: user.fullName })}
        disabled={self}
        onClick={onDelete}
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
  const { document, src, image } = useLicenseDocument(user);

  return (
    <Dialog
      open={user !== null}
      onOpenChange={onOpenChange}
      title={user?.fullName ?? t('users.licenseTitle')}
      description={t('users.licenseDescription')}
      layout="drawer"
    >
      {!user?.documentUrl ? (
        <p className="font-body text-body-md text-on-surface-variant">
          {t('users.noLicense')}
        </p>
      ) : document.isLoading ? (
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
