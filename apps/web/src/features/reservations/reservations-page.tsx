import type { PublicUser, Reservation } from '@rentflow/shared';
import { reservationStatuses } from '@rentflow/shared';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ConfirmDialog } from '@/components/confirm-dialog.js';
import { QueryBody } from '@/components/feedback.js';
import { FilterPills } from '@/components/filter-pills.js';
import { Dialog } from '@/components/dialog.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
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
    reservations,
    users,
    approve,
    reject,
    updateStatus,
    error,
    rows,
    refetch,
    approveReservation,
    requestReject,
    onDetailOpenChange,
    onStatus,
    onPendingOpenChange,
    confirmPending,
  } = useReservationsPage();

  return (
    <div className="flex flex-col gap-gutter-xl">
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
      {approve.error || updateStatus.error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {errorMessage(approve.error ?? updateStatus.error)}
        </p>
      ) : null}
      <QueryBody
        isLoading={reservations.isLoading || users.isLoading}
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
                            onApprove={() => approveReservation(reservation.id)}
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
                      {formatMoney(reservation.totalCost, reservation.currency)}
                    </span>
                  </div>
                  <ReservationActions
                    reservation={reservation}
                    pending={
                      approve.isPending && approve.variables === reservation.id
                    }
                    stacked
                    onApprove={() => approveReservation(reservation.id)}
                    onReject={() => requestReject(reservation)}
                    onInspect={() => setSelected(reservation)}
                  />
                </li>
              );
            })}
          />
        </Panel>
      </QueryBody>
      <ReservationDetail
        reservation={selected}
        client={selected ? names.get(selected.userId) : undefined}
        pending={updateStatus.isPending}
        onOpenChange={onDetailOpenChange}
        onStatus={onStatus}
      />
      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction?.kind === 'cancel'
            ? t('reservations.cancelTitle')
            : t('reservations.rejectTitle')
        }
        description={
          pendingAction?.kind === 'cancel'
            ? t('reservations.cancelDescription')
            : t('reservations.rejectDescription')
        }
        confirmLabel={
          pendingAction?.kind === 'cancel'
            ? t('reservations.cancelConfirm')
            : t('reservations.rejectConfirm')
        }
        pending={reject.isPending || updateStatus.isPending}
        error={
          reject.error
            ? errorMessage(reject.error)
            : updateStatus.error
              ? errorMessage(updateStatus.error)
              : null
        }
        onOpenChange={onPendingOpenChange}
        onConfirm={confirmPending}
      />
    </div>
  );
}

function ReservationDetail({
  reservation,
  client,
  pending,
  onOpenChange,
  onStatus,
}: {
  reservation: Reservation | null;
  client?: PublicUser;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onStatus: (status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED') => void;
}) {
  const { t } = useTranslation();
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
          <div className="flex flex-col gap-gutter-sm border-t border-surface-container-high pt-gutter-md sm:flex-row sm:flex-wrap sm:justify-end">
            {reservation.status === 'APPROVED' ? (
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('ACTIVE')}
              >
                {pending ? t('common.updating') : t('reservations.markActive')}
              </Button>
            ) : null}
            {reservation.status === 'ACTIVE' ? (
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('COMPLETED')}
              >
                {pending
                  ? t('common.updating')
                  : t('reservations.markCompleted')}
              </Button>
            ) : null}
            {reservation.status === 'APPROVED' ||
            reservation.status === 'ACTIVE' ? (
              <Button
                variant="destructive"
                size="sm"
                className="w-full sm:w-auto"
                disabled={pending}
                onClick={() => onStatus('CANCELLED')}
              >
                {t('reservations.cancel')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}

function ReservationActions({
  reservation,
  pending,
  stacked = false,
  onApprove,
  onReject,
  onInspect,
}: {
  reservation: Reservation;
  pending: boolean;
  stacked?: boolean;
  onApprove: () => void;
  onReject: () => void;
  onInspect: () => void;
}) {
  const { t } = useTranslation();
  if (reservation.status === 'PENDING') {
    return (
      <div
        className={
          stacked
            ? 'grid grid-cols-2 gap-gutter-sm'
            : 'inline-flex gap-gutter-xs'
        }
      >
        <Button
          variant="success"
          size="sm"
          className={stacked ? 'w-full' : undefined}
          disabled={pending}
          onClick={onApprove}
        >
          {pending ? t('reservations.approving') : t('reservations.approve')}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          className={stacked ? 'w-full' : undefined}
          onClick={onReject}
        >
          {t('reservations.reject')}
        </Button>
      </div>
    );
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      className={stacked ? 'w-full' : undefined}
      onClick={onInspect}
    >
      {t('reservations.inspect')}
    </Button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-gutter-xs sm:flex-row sm:items-start sm:justify-between sm:gap-gutter-md">
      <span className="shrink-0 text-on-surface-variant">{label}</span>
      <span className="min-w-0 break-words sm:text-right">{value}</span>
    </div>
  );
}
