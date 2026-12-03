import type {
  ContractSummary,
  PublicUser,
  Reservation,
} from '@rentflow/shared';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/button.js';
import { Dialog } from '@/components/dialog.js';
import { ErrorState, QueryBody } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DetailSkeleton, ListSkeleton } from '@/components/skeleton.js';
import { PageHeader, Panel, StatusBadge } from '@/components/status.js';
import { Table, Td, Th, THead } from '@/components/table.js';
import { useCompact } from '@/lib/use-compact.js';
import { api, errorMessage } from '@/lib/api.js';
import { formatDateRange, formatMoney, shortId } from '@/lib/format.js';
import { mediaPreview } from '@/lib/media.js';
import { queryKeys } from '@/lib/query-keys.js';

export function ClientsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<PublicUser | null>(null);
  const users = useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users(),
  });
  const reservations = useQuery({
    queryKey: queryKeys.reservations(),
    queryFn: () => api.reservations(),
  });
  const contracts = useQuery({
    queryKey: queryKeys.contracts,
    queryFn: () => api.contracts(),
  });

  const clients = useMemo(
    () => (users.data ?? []).filter((user) => user.role === 'CLIENT'),
    [users.data],
  );
  const reservationById = useMemo(
    () => new Map((reservations.data ?? []).map((item) => [item.id, item])),
    [reservations.data],
  );
  const latestContract = useMemo(() => {
    const map = new Map<string, ContractSummary>();
    for (const contract of contracts.data ?? []) {
      const reservation = reservationById.get(contract.reservationId);
      if (!reservation) continue;
      const current = map.get(reservation.userId);
      if (!current || current.signedAt < contract.signedAt) {
        map.set(reservation.userId, contract);
      }
    }
    return map;
  }, [contracts.data, reservationById]);

  const rows = clients.filter((client) => {
    const needle = search.trim().toLowerCase();
    if (!needle) return true;
    return `${client.fullName} ${client.email} ${client.phone ?? ''}`
      .toLowerCase()
      .includes(needle);
  });
  const history = (reservations.data ?? []).filter(
    (reservation) => reservation.userId === selected?.id,
  );
  const licenseContract = selected
    ? latestContract.get(selected.id)
    : undefined;
  const isLoading =
    users.isLoading || reservations.isLoading || contracts.isLoading;
  const error = users.error ?? reservations.error ?? contracts.error;

  return (
    <div className="flex flex-col gap-gutter-xl">
      <PageHeader
        title={t('clients.title')}
        description={t('clients.description')}
        action={
          <label className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label={t('clients.searchLabel')}
              placeholder={t('clients.searchPlaceholder')}
              className="w-full rounded-md border border-surface-container-high bg-surface-container py-gutter-sm pr-gutter-lg pl-10 font-body text-body-md outline-none placeholder:text-on-surface-variant focus:border-primary"
            />
          </label>
        }
      />
      <QueryBody
        isLoading={isLoading}
        isError={Boolean(error)}
        errorMessage={error ? errorMessage(error) : undefined}
        isEmpty={!isLoading && rows.length === 0}
        loadingLabel={t('clients.loading')}
        skeleton={<ListSkeleton label={t('clients.loading')} columns={5} />}
        emptyTitle={t('clients.emptyTitle')}
        emptyDescription={
          search ? t('clients.emptySearch') : t('clients.emptyDefault')
        }
        onRetry={() => {
          void users.refetch();
          void reservations.refetch();
          void contracts.refetch();
        }}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <THead>
                  <Th>{t('common.fullName')}</Th>
                  <Th>{t('common.email')}</Th>
                  <Th>{t('clients.phone')}</Th>
                  <Th>{t('clients.rentals')}</Th>
                  <Th>{t('clients.license')}</Th>
                  <Th className="text-right">{t('common.action')}</Th>
                </THead>
                <tbody className="divide-y divide-surface-container-high">
                  {rows.map((client) => {
                    const rentals = (reservations.data ?? []).filter(
                      (reservation) => reservation.userId === client.id,
                    );
                    const verified = latestContract.has(client.id);
                    return (
                      <tr key={client.id}>
                        <Td className="font-headline text-title-md">
                          {client.fullName}
                        </Td>
                        <Td className="text-on-surface-variant">
                          {client.email}
                        </Td>
                        <Td className="font-mono text-mono-md text-on-surface-variant">
                          {client.phone ?? '—'}
                        </Td>
                        <Td className="font-mono text-mono-md tabular-nums">
                          {rentals.length}
                        </Td>
                        <Td>
                          <StatusBadge
                            status={verified ? 'VERIFIED' : 'NOT_SUBMITTED'}
                          />
                        </Td>
                        <Td className="text-right">
                          <ClientAction
                            verified={verified}
                            onOpen={() => setSelected(client)}
                          />
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            }
            cards={rows.map((client) => {
              const rentals = (reservations.data ?? []).filter(
                (reservation) => reservation.userId === client.id,
              );
              const verified = latestContract.has(client.id);
              return (
                <li
                  key={client.id}
                  className="flex flex-col gap-gutter-md px-gutter-lg py-gutter-lg"
                >
                  <div className="flex items-start justify-between gap-gutter-md">
                    <div className="min-w-0">
                      <p className="font-headline text-title-md">
                        {client.fullName}
                      </p>
                      <p className="break-all font-body text-body-sm text-on-surface-variant">
                        {client.email}
                      </p>
                    </div>
                    <StatusBadge
                      status={verified ? 'VERIFIED' : 'NOT_SUBMITTED'}
                    />
                  </div>
                  <p className="font-mono text-body-sm text-on-surface-variant">
                    {t('clients.summary', {
                      phone: client.phone ?? t('common.noPhone'),
                      rentals: t('clients.rentalsCount', {
                        count: rentals.length,
                      }),
                    })}
                  </p>
                  <ClientAction
                    verified={verified}
                    wide
                    onOpen={() => setSelected(client)}
                  />
                </li>
              );
            })}
          />
        </Panel>
      </QueryBody>
      <ClientDialog
        client={selected}
        history={history}
        contractId={licenseContract?.id}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}

function ClientAction({
  verified,
  wide = false,
  onOpen,
}: {
  verified: boolean;
  wide?: boolean;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Button
      variant={verified ? 'primary' : 'ghost'}
      size="sm"
      className={wide ? 'w-full' : undefined}
      onClick={onOpen}
    >
      {verified ? t('clients.viewLicense') : t('clients.viewHistory')}
    </Button>
  );
}

function ClientDialog({
  client,
  history,
  contractId,
  onOpenChange,
}: {
  client: PublicUser | null;
  history: Reservation[];
  contractId?: string;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const license = useQuery({
    queryKey: queryKeys.contract(contractId ?? 'none'),
    queryFn: () => api.contract(contractId ?? ''),
    enabled: Boolean(contractId),
  });
  const compact = useCompact();
  const preview = license.data
    ? mediaPreview(license.data.driverLicenseBase64)
    : null;

  return (
    <Dialog
      open={client !== null}
      onOpenChange={onOpenChange}
      title={client?.fullName ?? t('clients.fallbackTitle')}
      description={t('clients.dialogDescription')}
      className="max-w-3xl"
    >
      {contractId ? (
        license.isLoading ? (
          <DetailSkeleton label={t('clients.loadingLicense')} />
        ) : license.error ? (
          <ErrorState
            message={errorMessage(license.error)}
            onRetry={() => void license.refetch()}
          />
        ) : preview?.kind === 'image' ? (
          <img
            src={preview.src}
            alt={t('contracts.license')}
            className="max-h-56 w-full rounded border border-surface-container-high bg-surface object-contain"
          />
        ) : preview ? (
          <a
            href={preview.src}
            target="_blank"
            rel="noreferrer"
            className="text-primary"
          >
            {t('clients.openLicensePdf')}
          </a>
        ) : null
      ) : (
        <p className="font-body text-body-md text-on-surface-variant">
          {t('clients.noLicense')}
        </p>
      )}
      <div className="flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-title-md">{t('clients.history')}</h2>
        {history.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            {t('clients.noRentals')}
          </p>
        ) : compact ? (
          <ul className="flex flex-col divide-y divide-surface-container-high">
            {history.map((reservation) => (
              <li
                key={reservation.id}
                className="flex flex-col gap-gutter-xs py-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-md">
                  <span className="font-mono text-mono-md">
                    {shortId(reservation.id)}
                  </span>
                  <StatusBadge status={reservation.status} />
                </div>
                <span className="font-body text-body-md">
                  {reservation.vehicle.brand} {reservation.vehicle.model}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {formatDateRange(reservation.startDate, reservation.endDate)}{' '}
                  · {formatMoney(reservation.totalCost, reservation.currency)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Table>
            <THead>
              <Th>{t('reservations.detailFallback')}</Th>
              <Th>{t('common.vehicle')}</Th>
              <Th>{t('common.dates')}</Th>
              <Th>{t('common.total')}</Th>
              <Th>{t('common.status')}</Th>
            </THead>
            <tbody className="divide-y divide-surface-container-high">
              {history.map((reservation) => (
                <tr key={reservation.id}>
                  <Td className="font-mono text-mono-md">
                    {shortId(reservation.id)}
                  </Td>
                  <Td>
                    {reservation.vehicle.brand} {reservation.vehicle.model}
                  </Td>
                  <Td className="tabular-nums">
                    {formatDateRange(
                      reservation.startDate,
                      reservation.endDate,
                    )}
                  </Td>
                  <Td className="font-mono">
                    {formatMoney(reservation.totalCost, reservation.currency)}
                  </Td>
                  <Td>
                    <StatusBadge status={reservation.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </Dialog>
  );
}
