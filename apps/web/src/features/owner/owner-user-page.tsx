import {
  useMe,
  useOwnerUser,
  useRestoreOwnerUser,
  useSuspendOwnerUser,
  useUnlockOwnerUser,
} from '@rentflow/client';
import { useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DetailSkeleton } from '@/components/skeleton.js';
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
import { notify } from '@/components/toaster.js';
import i18n from '@/i18n/index.js';
import { errorMessage } from '@/lib/error-message.js';
import {
  formatDate,
  formatDateRange,
  formatMoney,
  shortId,
} from '@/lib/format.js';
import { AccountStatus } from './owner-users-page.js';
import { isUserLocked } from './use-owner-users-page.js';

export function OwnerUserPage() {
  const { t } = useTranslation();
  const params = useParams({ strict: false });
  const id = typeof params.id === 'string' ? params.id : undefined;
  const me = useMe();
  const user = useOwnerUser(id);
  const [confirm, setConfirm] = useState<
    'suspend' | 'restore' | 'unlock' | null
  >(null);
  const suspend = useSuspendOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userSuspended'));
      setConfirm(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const restore = useRestoreOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userRestored'));
      setConfirm(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const unlock = useUnlockOwnerUser({
    onSuccess: () => {
      notify.success(i18n.t('toast.userUnlocked'));
      setConfirm(null);
    },
    onError: (error) =>
      notify.error(i18n.t('toast.actionFailed'), {
        description: errorMessage(error),
      }),
  });
  const data = user.data;
  const self = data?.id === me.data?.id;
  const pending =
    suspend.isPending || restore.isPending || unlock.isPending;

  return (
    <PageFrame>
      <PageHeader
        title={data?.fullName ?? t('owner.userTitle')}
        description={t('owner.userDescription')}
        action={userAction(data, self, setConfirm, t)}
      />
      <PageScroll>
        <QueryBody
          isLoading={user.isLoading}
          isError={user.isError}
          errorMessage={user.error ? errorMessage(user.error) : undefined}
          isEmpty={false}
          loadingLabel={t('owner.userLoading')}
          skeleton={<DetailSkeleton label={t('owner.userLoading')} />}
          emptyTitle=""
          emptyDescription=""
          onRetry={() => void user.refetch()}
        >
          {data ? (
            <div className="flex flex-col gap-gutter-xl">
              <section className="flex flex-col gap-gutter-md rounded-md border border-surface-container-high bg-surface-container p-gutter-lg">
                <div className="flex items-start justify-between gap-gutter-md">
                  <h2 className="font-headline text-title-md">
                    {t('owner.account')}
                  </h2>
                  <AccountStatus user={data} />
                </div>
                <dl className="grid gap-gutter-md sm:grid-cols-2">
                  <Detail label={t('common.email')} value={data.email} />
                  <Detail
                    label={t('common.phone')}
                    value={data.phone ?? t('common.noPhone')}
                  />
                  <Detail
                    label={t('common.role')}
                    value={t(`status.${data.role}`)}
                  />
                  <Detail
                    label={t('owner.joined')}
                    value={formatDate(data.createdAt)}
                  />
                </dl>
                {isUserLocked(data) ? (
                  <Button
                    variant="secondary"
                    className="self-start"
                    onClick={() => setConfirm('unlock')}
                  >
                    {t('owner.unlock')}
                  </Button>
                ) : null}
              </section>
              <Panel>
                <div className="border-b border-surface-container-high px-gutter-lg py-gutter-md">
                  <h2 className="font-headline text-title-md">
                    {t('owner.reservations')}
                  </h2>
                </div>
                {data.reservations.length === 0 ? (
                  <p className="px-gutter-lg py-section font-body text-body-md text-on-surface-variant">
                    {t('owner.reservationsEmpty')}
                  </p>
                ) : (
                  <ResponsiveRecords
                    table={
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t('reservations.id')}</TableHead>
                            <TableHead>{t('owner.agency')}</TableHead>
                            <TableHead>{t('common.dates')}</TableHead>
                            <TableHead>{t('common.total')}</TableHead>
                            <TableHead>{t('common.status')}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-surface-container-high">
                          {data.reservations.map((reservation) => (
                            <TableRow key={reservation.id}>
                              <TableCell className="font-mono text-mono-md tabular-nums">
                                {shortId(reservation.id)}
                              </TableCell>
                              <TableCell>{reservation.agencyName}</TableCell>
                              <TableCell className="text-on-surface-variant tabular-nums">
                                {formatDateRange(
                                  reservation.startDate,
                                  reservation.endDate,
                                )}
                              </TableCell>
                              <TableCell className="font-mono text-mono-md tabular-nums">
                                {formatMoney(
                                  reservation.totalCost,
                                  reservation.currency,
                                )}
                              </TableCell>
                              <TableCell>
                                <StatusBadge status={reservation.status} />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    }
                    cards={data.reservations.map((reservation) => (
                      <li
                        key={reservation.id}
                        className="flex flex-col gap-gutter-sm px-gutter-lg py-gutter-lg"
                      >
                        <div className="flex items-start justify-between gap-gutter-md">
                          <p className="font-headline text-title-md">
                            {reservation.agencyName}
                          </p>
                          <StatusBadge status={reservation.status} />
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {formatDateRange(
                            reservation.startDate,
                            reservation.endDate,
                          )}
                        </p>
                        <div className="flex items-center justify-between gap-gutter-md">
                          <span className="font-mono text-mono-md text-on-surface-variant">
                            {shortId(reservation.id)}
                          </span>
                          <span className="font-mono text-mono-md tabular-nums">
                            {formatMoney(
                              reservation.totalCost,
                              reservation.currency,
                            )}
                          </span>
                        </div>
                      </li>
                    ))}
                  />
                )}
              </Panel>
            </div>
          ) : null}
        </QueryBody>
      </PageScroll>
      <ConfirmDialog
        open={confirm === 'suspend'}
        title={t('owner.suspendUserTitle')}
        description={
          data
            ? t('owner.suspendUserDescription', { name: data.fullName })
            : ''
        }
        confirmLabel={t('owner.suspend')}
        pending={pending}
        onConfirm={() => {
          if (id) suspend.mutate(id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            suspend.reset();
          }
        }}
      />
      <ConfirmDialog
        open={confirm === 'restore'}
        title={t('owner.restoreUserTitle')}
        description={
          data
            ? t('owner.restoreUserDescription', { name: data.fullName })
            : ''
        }
        confirmLabel={t('owner.restore')}
        confirmVariant="default"
        pending={pending}
        onConfirm={() => {
          if (id) restore.mutate(id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            restore.reset();
          }
        }}
      />
      <ConfirmDialog
        open={confirm === 'unlock'}
        title={t('owner.unlockUserTitle')}
        description={
          data ? t('owner.unlockUserDescription', { name: data.fullName }) : ''
        }
        confirmLabel={t('owner.unlock')}
        confirmVariant="default"
        pending={pending}
        onConfirm={() => {
          if (id) unlock.mutate(id);
        }}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            unlock.reset();
          }
        }}
      />
    </PageFrame>
  );
}

function userAction(
  data:
    | {
        suspendedAt: string | null;
      }
    | undefined,
  self: boolean,
  setConfirm: (value: 'suspend' | 'restore' | 'unlock') => void,
  t: (key: string) => string,
) {
  if (!data) return undefined;
  if (data.suspendedAt) {
    return (
      <Button onClick={() => setConfirm('restore')}>{t('owner.restore')}</Button>
    );
  }
  return (
    <Button
      variant="destructive"
      disabled={self}
      onClick={() => setConfirm('suspend')}
    >
      {t('owner.suspend')}
    </Button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <dt className="font-body text-label-md text-on-surface-variant">
        {label}
      </dt>
      <dd className="font-body text-body-md">{value}</dd>
    </div>
  );
}
