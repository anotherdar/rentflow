import type { PublicUser, Reservation } from '@rentflow/shared';
import { reservationStatuses } from '@rentflow/shared';
import { Check, Eye, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { Dialog } from '@/components/dialog.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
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
import { formatDateRange, formatMoney, shortId } from '@/lib/format.js';
import { useReservationsPage } from './use-reservations-page.js';

export function ReservationsPage() {
  const { t } = useTranslation();
  const {
    status,
    setStatus,
    selected,
    setSelected,
    pendingAction,
    names,
    signedReservationIds,
    reservations,
    clients,
    contracts,
    approve,
    reject,
    updateStatus,
    error,
    rows,
    refetch,
    requestApprove,
    requestReject,
    onDetailOpenChange,
    onStatus,
    onPendingOpenChange,
    confirmPending,
  } = useReservationsPage();
  const confirmCopy = pendingConfirmCopy(t, pendingAction?.kind);

  return (
    <PageFrame>
      <PageHeader
        title={t('reservations.title')}
        description={t('reservations.description')}
      />
      <FilterPills
        label={t('reservations.filters')}
        value={status}
        options={[
          { value: 'ALL' as const, label: t('status.ALL') },
          ...reservationStatuses.map((value) => ({
            value,
            label: t(`status.${value}`),
          })),
        ]}
        onChange={setStatus}
      />
      <PageScroll>
        <QueryBody
          isLoading={
            reservations.isLoading || clients.isLoading || contracts.isLoading
          }
          isError={Boolean(error)}
          errorMessage={error ? errorMessage(error) : undefined}
          isEmpty={!reservations.isLoading && rows.length === 0}
          loadingLabel={t('reservations.loading')}
          skeleton={
            <ListSkeleton label={t('reservations.loading')} columns={6} />
          }
          emptyTitle={t('reservations.emptyTitle')}
          emptyDescription={t('reservations.emptyDescription')}
          onRetry={refetch}
        >
          <Panel>
            <ResponsiveRecords
              table={
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('reservations.id')}</TableHead>
                      <TableHead>{t('reservations.client')}</TableHead>
                      <TableHead>{t('reservations.vehiclePlate')}</TableHead>
                      <TableHead>{t('reservations.dateRange')}</TableHead>
                      <TableHead>{t('reservations.totalCost')}</TableHead>
                      <TableHead>{t('common.status')}</TableHead>
                      <TableHead className="text-right">
                        {t('common.actions')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-surface-container-high">
                    {rows.map((reservation) => {
                      const client = names.get(reservation.userId);
                      return (
                        <TableRow key={reservation.id}>
                          <TableCell className="font-mono text-mono-md tabular-nums">
                            <button
                              type="button"
                              className="text-primary"
                              onClick={() => setSelected(reservation)}
                            >
                              {shortId(reservation.id)}
                            </button>
                          </TableCell>
                          <TableCell className="font-headline text-title-md">
                            {client?.fullName ?? t('common.unknownClient')}
                          </TableCell>
                          <TableCell className="text-on-surface-variant">
                            {reservation.vehicle.brand}{' '}
                            {reservation.vehicle.model} ·{' '}
                            {reservation.vehicle.licensePlate}
                          </TableCell>
                          <TableCell className="tabular-nums text-on-surface-variant">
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
                          <TableCell className="text-right">
                            <ReservationActions
                              reservation={reservation}
                              pending={
                                approve.isPending &&
                                approve.variables === reservation.id
                              }
                              onApprove={() => requestApprove(reservation)}
                              onReject={() => requestReject(reservation)}
                              onInspect={() => setSelected(reservation)}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              }
              cards={rows.map((reservation) => {
                const client = names.get(reservation.userId);
                return (
                  <li
                    key={reservation.id}
                    className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
                  >
                    <div className="flex items-start justify-between gap-gutter-md">
                      <div className="min-w-0">
                        <p className="font-headline text-title-md">
                          {client?.fullName ?? t('common.unknownClient')}
                        </p>
                        <button
                          type="button"
                          className="font-mono text-mono-md text-primary"
                          onClick={() => setSelected(reservation)}
                        >
                          {shortId(reservation.id)}
                        </button>
                      </div>
                      <StatusBadge status={reservation.status} />
                    </div>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {reservation.vehicle.brand} {reservation.vehicle.model} ·{' '}
                      {reservation.vehicle.licensePlate}
                    </p>
                    <div className="flex items-center justify-between gap-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums">
                      <span>
                        {formatDateRange(
                          reservation.startDate,
                          reservation.endDate,
                        )}
                      </span>
                      <span className="font-mono text-mono-md text-on-surface">
                        {formatMoney(
                          reservation.totalCost,
                          reservation.currency,
                        )}
                      </span>
                    </div>
                    <ReservationActions
                      reservation={reservation}
                      pending={
                        approve.isPending &&
                        approve.variables === reservation.id
                      }
                      onApprove={() => requestApprove(reservation)}
                      onReject={() => requestReject(reservation)}
                      onInspect={() => setSelected(reservation)}
                    />
                  </li>
                );
              })}
            />
          </Panel>
        </QueryBody>
      </PageScroll>
      <ReservationDetail
        reservation={selected}
        client={selected ? names.get(selected.userId) : undefined}
        hasSignedContract={
          selected ? signedReservationIds.has(selected.id) : false
        }
        pending={updateStatus.isPending}
        onOpenChange={onDetailOpenChange}
        onStatus={onStatus}
      />
      <ConfirmDialog
        open={pendingAction !== null}
        title={confirmCopy.title}
        description={confirmCopy.description}
        confirmLabel={confirmCopy.confirmLabel}
        confirmVariant={confirmCopy.confirmVariant}
        pending={
          approve.isPending || reject.isPending || updateStatus.isPending
        }
        onOpenChange={onPendingOpenChange}
        onConfirm={confirmPending}
      />
    </PageFrame>
  );
}

function pendingConfirmCopy(
  t: (key: string) => string,
  kind: 'approve' | 'reject' | 'cancel' | undefined,
) {
  if (kind === 'approve') {
    return {
      title: t('reservations.approveTitle'),
      description: t('reservations.approveDescription'),
      confirmLabel: t('reservations.approveConfirm'),
      confirmVariant: 'success' as const,
    };
  }
  if (kind === 'cancel') {
    return {
      title: t('reservations.cancelTitle'),
      description: t('reservations.cancelDescription'),
      confirmLabel: t('reservations.cancelConfirm'),
      confirmVariant: 'destructive' as const,
    };
  }
  return {
    title: t('reservations.rejectTitle'),
    description: t('reservations.rejectDescription'),
    confirmLabel: t('reservations.rejectConfirm'),
    confirmVariant: 'destructive' as const,
  };
}

function ReservationDetail({
  reservation,
  client,
  hasSignedContract,
  pending,
  onOpenChange,
  onStatus,
}: {
  reservation: Reservation | null;
  client?: PublicUser;
  hasSignedContract: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onStatus: (status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED') => void;
}) {
  const { t } = useTranslation();
  const canMarkActive = reservation?.status === 'APPROVED' && hasSignedContract;
  const actions =
    reservation &&
    (reservation.status === 'APPROVED' || reservation.status === 'ACTIVE') ? (
      <div
        className={
          canMarkActive || reservation.status === 'ACTIVE'
            ? 'grid grid-cols-1 gap-gutter-sm lg:grid-cols-2'
            : 'grid grid-cols-1 gap-gutter-sm'
        }
      >
        <Button
          variant="destructive"
          className="w-full"
          disabled={pending}
          onClick={() => onStatus('CANCELLED')}
        >
          {t('reservations.cancel')}
        </Button>
        {canMarkActive ? (
          <Button
            className="w-full"
            loading={pending}
            onClick={() => onStatus('ACTIVE')}
          >
            {t('reservations.markActive')}
          </Button>
        ) : null}
        {reservation.status === 'ACTIVE' ? (
          <Button
            className="w-full"
            loading={pending}
            onClick={() => onStatus('COMPLETED')}
          >
            {t('reservations.markCompleted')}
          </Button>
        ) : null}
      </div>
    ) : undefined;

  return (
    <Dialog
      open={reservation !== null}
      onOpenChange={onOpenChange}
      title={
        reservation
          ? t('reservations.detailTitle', { id: shortId(reservation.id) })
          : t('reservations.detailFallback')
      }
      description={t('reservations.detailDescription')}
      layout="drawer"
      footer={actions}
    >
      {reservation ? (
        <div className="flex flex-col gap-gutter-md font-body text-body-md">
          <Detail
            label={t('common.customer')}
            value={client?.fullName ?? t('common.unknownClient')}
          />
          <Detail
            label={t('common.email')}
            value={client?.email ?? t('common.unavailable')}
          />
          <Detail
            label={t('common.phone')}
            value={client?.phone ?? t('common.noPhoneOnFile')}
          />
          <Detail
            label={t('common.vehicle')}
            value={`${reservation.vehicle.brand} ${reservation.vehicle.model} · ${reservation.vehicle.licensePlate}`}
          />
          <Detail
            label={t('common.dates')}
            value={formatDateRange(reservation.startDate, reservation.endDate)}
          />
          <Detail
            label={t('common.total')}
            value={formatMoney(reservation.totalCost, reservation.currency)}
          />
          <div className="flex items-center justify-between">
            <span className="text-on-surface-variant">
              {t('common.status')}
            </span>
            <StatusBadge status={reservation.status} />
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

function ReservationActions({
  reservation,
  pending,
  onApprove,
  onReject,
  onInspect,
}: {
  reservation: Reservation;
  pending: boolean;
  onApprove: () => void;
  onReject: () => void;
  onInspect: () => void;
}) {
  const { t } = useTranslation();
  if (reservation.status === 'PENDING') {
    return (
      <div className="inline-flex gap-gutter-xs">
        <Button
          variant="success"
          size="xs"
          loading={pending}
          onClick={onApprove}
        >
          <Check aria-hidden="true" className="size-3" />
          {t('reservations.approve')}
        </Button>
        <Button variant="destructive" size="xs" onClick={onReject}>
          <X aria-hidden="true" className="size-3" />
          {t('reservations.reject')}
        </Button>
      </div>
    );
  }
  return (
    <div className="inline-flex">
      <Button variant="secondary" size="xs" onClick={onInspect}>
        <Eye aria-hidden="true" className="size-3" />
        {t('reservations.inspect')}
      </Button>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs sm:flex-row sm:items-start sm:justify-between sm:gap-gutter-md">
      <span className="shrink-0 text-on-surface-variant">{label}</span>
      <span className="min-w-0 wrap-break-word sm:text-right">{value}</span>
    </div>
  );
}
