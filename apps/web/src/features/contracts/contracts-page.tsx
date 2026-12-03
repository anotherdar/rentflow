import type {
  Contract,
  ContractSummary,
  PublicUser,
  Reservation,
} from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Button } from '@/components/button.js';
import { EmptyState, ErrorState } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DetailSkeleton, ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { api, errorMessage, fetchContractPdf } from '@/lib/api.js';
import {
  formatDate,
  formatDateRange,
  formatMoney,
  shortId,
} from '@/lib/format.js';
import { mediaPreview } from '@/lib/media.js';
import { queryKeys } from '@/lib/query-keys.js';

export function ContractsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const contracts = useQuery({
    queryKey: queryKeys.contracts,
    queryFn: () => api.contracts(),
  });
  const reservations = useQuery({
    queryKey: queryKeys.reservations(),
    queryFn: () => api.reservations(),
  });
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });

  const reservationById = useMemo(
    () => new Map((reservations.data ?? []).map((item) => [item.id, item])),
    [reservations.data],
  );
  const userById = useMemo(
    () => new Map((users.data ?? []).map((user) => [user.id, user])),
    [users.data],
  );

  const isLoading =
    contracts.isLoading || reservations.isLoading || users.isLoading;
  const error = contracts.error ?? reservations.error ?? users.error;
  const rows = contracts.data ?? [];
  const activeId = selectedId ?? rows[0]?.id ?? null;

  return (
    <div className="flex flex-col gap-gutter-xl">
      <PageHeader
        title="Signed Contracts Audit"
        description="Inspect signatures, driver licenses, and the generated agreement."
      />
      {isLoading ? (
        <ListSkeleton label="Loading contracts…" columns={5} />
      ) : null}
      {error ? (
        <ErrorState
          message={errorMessage(error)}
          onRetry={() => {
            void contracts.refetch();
            void reservations.refetch();
            void users.refetch();
          }}
        />
      ) : null}
      {!isLoading && !error && rows.length === 0 ? (
        <EmptyState
          title="No contracts"
          description="Signed agreements will appear here."
        />
      ) : null}
      {!isLoading && !error && rows.length > 0 ? (
        <div className="grid items-start gap-gutter-xl xl:grid-cols-12">
          <Panel className="xl:col-span-7">
            <ResponsiveRecords
              table={
                <Table>
                  <THead>
                    <Th>Contract ID</Th>
                    <Th>Client</Th>
                    <Th>Vehicle</Th>
                    <Th>Signed Date</Th>
                    <Th>Status</Th>
                  </THead>
                  <tbody className="divide-y divide-surface-container-high">
                    {rows.map((contract) => {
                      const reservation = reservationById.get(
                        contract.reservationId,
                      );
                      const client = reservation
                        ? userById.get(reservation.userId)
                        : undefined;
                      const selected = contract.id === activeId;
                      return (
                        <tr
                          key={contract.id}
                          className={
                            selected ? 'bg-surface-container-high' : undefined
                          }
                        >
                          <Td>
                            <button
                              type="button"
                              className="font-mono text-mono-md text-primary tabular-nums"
                              onClick={() => setSelectedId(contract.id)}
                            >
                              {shortId(contract.id)}
                            </button>
                          </Td>
                          <Td className="font-headline text-title-md">
                            {client?.fullName ?? 'Unknown client'}
                          </Td>
                          <Td className="text-on-surface-variant">
                            {reservation
                              ? `${reservation.vehicle.brand} ${reservation.vehicle.model}`
                              : 'Unknown vehicle'}
                          </Td>
                          <Td className="tabular-nums text-on-surface-variant">
                            {formatDate(contract.signedAt)}
                          </Td>
                          <Td>
                            <StatusBadge status="SIGNED" />
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              }
              cards={rows.map((contract) => {
                const reservation = reservationById.get(contract.reservationId);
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
                          {client?.fullName ?? 'Unknown client'}
                        </p>
                        <StatusBadge status="SIGNED" />
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant">
                        {reservation
                          ? `${reservation.vehicle.brand} ${reservation.vehicle.model}`
                          : 'Unknown vehicle'}
                      </p>
                      <p className="font-mono text-mono-md text-primary tabular-nums">
                        {shortId(contract.id)} · {formatDate(contract.signedAt)}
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
              summary={rows.find((contract) => contract.id === activeId)}
              reservation={
                rows.find((contract) => contract.id === activeId)
                  ? reservationById.get(
                      rows.find((contract) => contract.id === activeId)!
                        .reservationId,
                    )
                  : undefined
              }
              client={(() => {
                const summary = rows.find(
                  (contract) => contract.id === activeId,
                );
                const reservation = summary
                  ? reservationById.get(summary.reservationId)
                  : undefined;
                return reservation
                  ? userById.get(reservation.userId)
                  : undefined;
              })()}
            />
          ) : null}
        </div>
      ) : null}
    </div>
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
  const detail = useQuery({
    queryKey: queryKeys.contract(contractId),
    queryFn: () => api.contract(contractId),
  });
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfPending, setPdfPending] = useState(false);

  async function openPdf() {
    setPdfError(null);
    setPdfPending(true);
    try {
      const blob = await fetchContractPdf(contractId);
      const url = URL.createObjectURL(blob);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `${contractId}.pdf`;
        anchor.click();
      }
    } catch (error) {
      setPdfError(errorMessage(error));
    } finally {
      setPdfPending(false);
    }
  }

  return (
    <aside
      aria-label="Contract inspection"
      className="flex flex-col gap-gutter-lg rounded-md border border-surface-container-high bg-surface-container p-gutter-lg sm:p-gutter-xl xl:col-span-5"
    >
      <header className="flex flex-col gap-gutter-sm border-b border-surface-container-high pb-gutter-md sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-mono-md text-primary tabular-nums">
            {shortId(contractId)}
          </p>
          <h2 className="font-display text-headline-md break-words">
            {client?.fullName ?? 'Unknown client'}
            {reservation
              ? ` · ${reservation.vehicle.brand} ${reservation.vehicle.model}`
              : ''}
          </h2>
        </div>
        <StatusBadge status="SIGNED" />
      </header>
      {detail.isLoading ? <DetailSkeleton label="Loading contract…" /> : null}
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
          Signed {formatDate(summary.signedAt)}
        </p>
      ) : null}
      {pdfError ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {pdfError}
        </p>
      ) : null}
      <Button
        className="w-full"
        onClick={() => void openPdf()}
        disabled={pdfPending}
      >
        {pdfPending ? 'Preparing PDF…' : 'Download PDF'}
      </Button>
    </aside>
  );
}

function ContractPreview({
  contract,
  reservation,
  client,
}: {
  contract: Contract;
  reservation?: Reservation;
  client?: PublicUser;
}) {
  const license = mediaPreview(contract.driverLicenseBase64);
  const signature = mediaPreview(contract.signatureBase64);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-xs font-body text-body-md">
        <span className="text-label-md text-on-surface-variant">Customer</span>
        <span>{client?.fullName ?? 'Unknown client'}</span>
        <span className="text-on-surface-variant">
          {client?.email ?? 'No email'}
        </span>
        <span className="font-mono text-mono-md text-on-surface-variant">
          {client?.phone ?? 'No phone on file'}
        </span>
      </div>
      {reservation ? (
        <div className="flex flex-col gap-gutter-xs font-body text-body-md">
          <span className="text-label-md text-on-surface-variant">
            Reservation
          </span>
          <span>
            {reservation.vehicle.brand} {reservation.vehicle.model} ·{' '}
            {reservation.vehicle.licensePlate}
          </span>
          <span className="tabular-nums text-on-surface-variant">
            {formatDateRange(reservation.startDate, reservation.endDate)} ·{' '}
            {formatMoney(reservation.totalCost)}
          </span>
          <StatusBadge status={reservation.status} />
        </div>
      ) : null}
      <Preview label="Driver license" media={license} alt="Driver license" />
      <Preview
        label="Customer signature"
        media={signature}
        alt="Customer signature"
      />
    </div>
  );
}

function Preview({
  label,
  media,
  alt,
}: {
  label: string;
  media: ReturnType<typeof mediaPreview>;
  alt: string;
}) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-body text-label-md text-on-surface-variant">
        {label}
      </span>
      {media.kind === 'pdf' ? (
        <a
          href={media.src}
          target="_blank"
          rel="noreferrer"
          className="font-body text-body-md text-primary"
        >
          Open {label.toLowerCase()} PDF
        </a>
      ) : (
        <img
          src={media.src}
          alt={alt}
          className={
            alt === 'Customer signature'
              ? 'h-32 w-full rounded border border-surface-container-high bg-signature-canvas object-contain p-gutter-md'
              : 'max-h-48 w-full rounded border border-surface-container-high bg-surface object-contain'
          }
        />
      )}
    </div>
  );
}
