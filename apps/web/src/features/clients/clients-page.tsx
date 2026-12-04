import type { PublicUser, Reservation } from '@rentflow/shared';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { Dialog } from '@/components/dialog.js';
import { ErrorState, QueryBody } from '@/components/feedback.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { DetailSkeleton, ListSkeleton } from '@/components/skeleton.js';
import { SearchField } from '@/components/search-field.js';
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
import { mediaPreview } from '@/lib/media.js';
import { useClientLicense } from './use-client-license.js';
import { useClientsPage } from './use-clients-page.js';

export function ClientsPage() {
  const { t } = useTranslation();
  const {
    search,
    setSearch,
    selected,
    setSelected,
    closeSelection,
    rows,
    history,
    licenseContractId,
    isLoading,
    error,
    refetch,
  } = useClientsPage();

  return (
    <PageFrame>
      <PageHeader
        title={t('clients.title')}
        description={t('clients.description')}
      />
      <SearchField
        value={search}
        onChange={setSearch}
        label={t('clients.searchLabel')}
        placeholder={t('clients.searchPlaceholder')}
      />
      <PageScroll>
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
        onRetry={refetch}
      >
        <Panel>
          <ResponsiveRecords
            table={
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('common.fullName')}</TableHead>
                    <TableHead>{t('common.email')}</TableHead>
                    <TableHead>{t('clients.phone')}</TableHead>
                    <TableHead>{t('clients.rentals')}</TableHead>
                    <TableHead>{t('clients.license')}</TableHead>
                    <TableHead className="text-right">
                      {t('common.action')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-surface-container-high">
                  {rows.map(({ client, rentalCount, verified }) => {
                    return (
                      <TableRow key={client.id}>
                        <TableCell className="font-headline text-title-md">
                          {client.fullName}
                        </TableCell>
                        <TableCell className="text-on-surface-variant">
                          {client.email}
                        </TableCell>
                        <TableCell className="font-mono text-mono-md text-on-surface-variant">
                          {client.phone ?? '—'}
                        </TableCell>
                        <TableCell className="font-mono text-mono-md tabular-nums">
                          {rentalCount}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={verified ? 'VERIFIED' : 'NOT_SUBMITTED'}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <ClientAction
                            verified={verified}
                            onOpen={() => setSelected(client)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            }
            cards={rows.map(({ client, rentalCount, verified }) => {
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
                        count: rentalCount,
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
      </PageScroll>
      <ClientDialog
        client={selected}
        history={history}
        contractId={licenseContractId}
        onOpenChange={(open) => {
          if (!open) closeSelection();
        }}
      />
    </PageFrame>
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
      variant={verified ? 'default' : 'link'}
      size={verified ? 'sm' : undefined}
      className={wide ? 'w-full justify-start' : undefined}
      onClick={onOpen}
    >
      {verified ? t('clients.viewLicense') : t('clients.viewHistory')}
    </Button>
  );
}

function ClientLicense({ contractId }: { contractId?: string }) {
  const { t } = useTranslation();
  const license = useClientLicense(contractId);

  if (!contractId) {
    return (
      <p className="font-body text-body-md text-on-surface-variant">
        {t('clients.noLicense')}
      </p>
    );
  }

  if (license.isLoading) {
    return <DetailSkeleton label={t('clients.loadingLicense')} />;
  }

  if (license.error) {
    return (
      <ErrorState
        message={errorMessage(license.error)}
        onRetry={() => void license.refetch()}
      />
    );
  }

  if (!license.data) {
    return null;
  }

  const preview = mediaPreview(license.data.driverLicenseBase64);

  if (preview.kind === 'image') {
    return (
      <img
        src={preview.src}
        alt={t('contracts.license')}
        className="max-h-56 w-full rounded border border-surface-container-high bg-surface object-contain"
      />
    );
  }

  return (
    <a
      href={preview.src}
      target="_blank"
      rel="noreferrer"
      className="text-primary"
    >
      {t('clients.openLicensePdf')}
    </a>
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

  return (
    <Dialog
      open={client !== null}
      onOpenChange={onOpenChange}
      title={client?.fullName ?? t('clients.fallbackTitle')}
      description={t('clients.dialogDescription')}
      layout="drawer"
      className="lg:w-[min(48rem,calc(100%-0.5rem))]"
      footer={
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onOpenChange(false)}
        >
          {t('common.close')}
        </Button>
      }
    >
      <ClientLicense contractId={contractId} />
      <div className="flex flex-col gap-gutter-sm">
        <h2 className="font-headline text-title-md">{t('clients.history')}</h2>
        {history.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            {t('clients.noRentals')}
          </p>
        ) : (
          <ResponsiveRecords
            cards={history.map((reservation) => (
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
            table={
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('reservations.detailFallback')}</TableHead>
                    <TableHead>{t('common.vehicle')}</TableHead>
                    <TableHead>{t('common.dates')}</TableHead>
                    <TableHead>{t('common.total')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-surface-container-high">
                  {history.map((reservation) => (
                    <TableRow key={reservation.id}>
                      <TableCell className="font-mono text-mono-md">
                        {shortId(reservation.id)}
                      </TableCell>
                      <TableCell>
                        {reservation.vehicle.brand} {reservation.vehicle.model}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDateRange(
                          reservation.startDate,
                          reservation.endDate,
                        )}
                      </TableCell>
                      <TableCell className="font-mono">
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
          />
        )}
      </div>
    </Dialog>
  );
}
