import type {
  ContractSummary,
  PublicUser,
  Reservation,
} from '@rentflow/shared';
import { useContractLicense } from '@rentflow/client';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { EmptyState, ErrorState } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DetailSkeleton, ListSkeleton } from '@/components/skeleton.js';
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
import {
  formatDate,
  formatDateRange,
  formatMoney,
  shortId,
} from '@/lib/format.js';
import { useContractInspection } from './use-contract-inspection.js';
import { useContractsPage } from './use-contracts-page.js';

export function ContractsPage() {
  const { t } = useTranslation();
  const {
    setSelectedId,
    reservationById,
    userById,
    isLoading,
    error,
    rows,
    activeId,
    active,
    refetch,
  } = useContractsPage();

  return (
    <PageFrame>
      <PageHeader
        title={t('contracts.title')}
        description={t('contracts.description')}
      />
      <PageScroll>
        {isLoading ? (
          <ListSkeleton label={t('contracts.loading')} columns={5} />
        ) : null}
        {error ? (
          <ErrorState message={errorMessage(error)} onRetry={refetch} />
        ) : null}
        {!isLoading && !error && rows.length === 0 ? (
          <EmptyState
            title={t('contracts.emptyTitle')}
            description={t('contracts.emptyDescription')}
          />
        ) : null}
        {!isLoading && !error && rows.length > 0 ? (
          <div className="grid items-start gap-gutter-xl xl:grid-cols-12">
            <Panel className="xl:col-span-7">
              <ResponsiveRecords
                table={
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('contracts.id')}</TableHead>
                        <TableHead>{t('common.client')}</TableHead>
                        <TableHead>{t('common.vehicle')}</TableHead>
                        <TableHead>{t('contracts.signedDate')}</TableHead>
                        <TableHead>{t('common.status')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-surface-container-high">
                      {rows.map((contract) => {
                        const reservation = reservationById.get(
                          contract.reservationId,
                        );
                        const client = reservation
                          ? userById.get(reservation.userId)
                          : undefined;
                        const selected = contract.id === activeId;
                        return (
                          <TableRow
                            key={contract.id}
                            className={
                              selected ? 'bg-surface-container-high' : undefined
                            }
                          >
                            <TableCell>
                              <button
                                type="button"
                                className="font-mono text-mono-md text-primary tabular-nums"
                                onClick={() => setSelectedId(contract.id)}
                              >
                                {shortId(contract.id)}
                              </button>
                            </TableCell>
                            <TableCell className="font-headline text-title-md">
                              {client?.fullName ?? t('common.unknownClient')}
                            </TableCell>
                            <TableCell className="text-on-surface-variant">
                              {reservation
                                ? `${reservation.vehicle.brand} ${reservation.vehicle.model}`
                                : t('common.unknownVehicle')}
                            </TableCell>
                            <TableCell className="tabular-nums text-on-surface-variant">
                              {formatDate(contract.signedAt)}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status="SIGNED" />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                }
                cards={rows.map((contract) => {
                  const reservation = reservationById.get(
                    contract.reservationId,
                  );
                  const client = reservation
                    ? userById.get(reservation.userId)
                    : undefined;
                  const selected = contract.id === activeId;
                  return (
                    <li key={contract.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(contract.id)}
                        className={
                          selected
                            ? 'flex w-full flex-col gap-gutter-sm bg-surface-container-high px-gutter-lg py-gutter-lg text-left'
                            : 'flex w-full flex-col gap-gutter-sm px-gutter-lg py-gutter-lg text-left'
                        }
                      >
                        <div className="flex items-start justify-between gap-gutter-md">
                          <p className="min-w-0 font-headline text-title-md">
                            {client?.fullName ?? t('common.unknownClient')}
                          </p>
                          <StatusBadge status="SIGNED" />
                        </div>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {reservation
                            ? `${reservation.vehicle.brand} ${reservation.vehicle.model}`
                            : t('common.unknownVehicle')}
                        </p>
                        <p className="font-mono text-mono-md text-primary tabular-nums">
                          {shortId(contract.id)} ·{' '}
                          {formatDate(contract.signedAt)}
                        </p>
                      </button>
                    </li>
                  );
                })}
              />
            </Panel>
            {activeId ? (
              <Inspection
                contractId={activeId}
                summary={active.summary}
                reservation={active.reservation}
                client={active.client}
              />
            ) : null}
          </div>
        ) : null}
      </PageScroll>
    </PageFrame>
  );
}

function Inspection({
  contractId,
  summary,
  reservation,
  client,
}: {
  contractId: string;
  summary?: ContractSummary;
  reservation?: Reservation;
  client?: PublicUser;
}) {
  const { t } = useTranslation();
  const { detail, pdfPending, openPdf } = useContractInspection(contractId);

  return (
    <aside
      aria-label={t('contracts.inspection')}
      className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl xl:col-span-5"
    >
      <header className="flex flex-col gap-gutter-sm border-b border-surface-container-high pb-gutter-md sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-mono-md text-primary tabular-nums">
            {shortId(contractId)}
          </p>
          <h2 className="font-display text-headline-md wrap-break-word">
            {client?.fullName ?? t('common.unknownClient')}
            {reservation
              ? ` · ${reservation.vehicle.brand} ${reservation.vehicle.model}`
              : ''}
          </h2>
        </div>
        <StatusBadge status="SIGNED" />
      </header>
      {detail.isLoading ? (
        <DetailSkeleton label={t('contracts.loadingDetail')} />
      ) : null}
      {detail.error ? (
        <ErrorState
          message={errorMessage(detail.error)}
          onRetry={() => void detail.refetch()}
        />
      ) : null}
      {detail.data ? (
        <ContractPreview
          contract={detail.data}
          reservation={reservation}
          client={client}
        />
      ) : null}
      {summary ? (
        <p className="font-body text-body-sm text-on-surface-variant">
          {t('contracts.signedOn', { date: formatDate(summary.signedAt) })}
        </p>
      ) : null}
      <Button
        className="w-full"
        onClick={() => void openPdf()}
        disabled={pdfPending}
      >
        {pdfPending ? t('contracts.preparing') : t('contracts.download')}
      </Button>
    </aside>
  );
}

function ContractPreview({
  contract,
  reservation,
  client,
}: {
  contract: ContractSummary;
  reservation?: Reservation;
  client?: PublicUser;
}) {
  const { t } = useTranslation();
  const license = useContractLicense(contract.id);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!license.data) {
      setSrc(null);
      return;
    }
    const url = URL.createObjectURL(license.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [license.data]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs font-body text-body-md">
        <span className="text-label-md text-on-surface-variant">
          {t('common.customer')}
        </span>
        <span>{client?.fullName ?? t('common.unknownClient')}</span>
        <span className="text-on-surface-variant">
          {client?.email ?? t('common.noEmail')}
        </span>
        <span className="font-mono text-mono-md text-on-surface-variant">
          {client?.phone ?? t('common.noPhoneOnFile')}
        </span>
      </div>
      {reservation ? (
        <div className="flex flex-col gap-gutter-xs font-body text-body-md">
          <span className="text-label-md text-on-surface-variant">
            {t('reservations.detailFallback')}
          </span>
          <span>
            {reservation.vehicle.brand} {reservation.vehicle.model} ·{' '}
            {reservation.vehicle.licensePlate}
          </span>
          <span className="tabular-nums text-on-surface-variant">
            {formatDateRange(reservation.startDate, reservation.endDate)} ·{' '}
            {formatMoney(reservation.totalCost, reservation.currency)}
          </span>
          <StatusBadge status={reservation.status} />
        </div>
      ) : null}
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-body text-label-md text-on-surface-variant">
          {t('contracts.license')}
        </span>
        {license.isLoading ? (
          <p className="font-body text-body-md text-on-surface-variant">
            {t('contracts.loadingDetail')}
          </p>
        ) : null}
        {license.error || (!license.isLoading && !src) ? (
          <p className="font-body text-body-md text-on-surface-variant">
            {t('contracts.licenseGone')}
          </p>
        ) : null}
        {src && license.data?.type === 'application/pdf' ? (
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="font-body text-body-md text-primary"
          >
            {t('contracts.openPdf', { label: t('contracts.license') })}
          </a>
        ) : null}
        {src && license.data?.type !== 'application/pdf' ? (
          <img
            src={src}
            alt={t('contracts.license')}
            className="max-h-48 w-full rounded border border-surface-container-high bg-surface object-contain"
          />
        ) : null}
      </div>
      <p className="font-body text-body-md text-on-surface-variant">
        {t('contracts.signatureOnPdf')}
      </p>
    </div>
  );
}
