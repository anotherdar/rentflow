import type { OwnerAgencyRow } from '@rentflow/shared';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button.js';
import { ResponsiveRecords } from '@/components/responsive-records.js';
import { Panel, StatusBadge } from '@/components/status.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table.js';
import { formatMoney } from '@/lib/format.js';

export function AgencyRecords({
  rows,
  actions = false,
  onSuspend,
  onRestore,
}: {
  rows: OwnerAgencyRow[];
  actions?: boolean;
  onSuspend?: (agency: OwnerAgencyRow) => void;
  onRestore?: (agency: OwnerAgencyRow) => void;
}) {
  const { t } = useTranslation();

  return (
    <Panel>
      <ResponsiveRecords
        table={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('owner.agency')}</TableHead>
                <TableHead>{t('owner.city')}</TableHead>
                <TableHead>{t('common.status')}</TableHead>
                <TableHead>{t('owner.rentals')}</TableHead>
                <TableHead>{t('owner.revenue')}</TableHead>
                {actions ? (
                  <TableHead className="text-right">
                    {t('common.actions')}
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-surface-container-high">
              {rows.map((agency) => (
                <TableRow key={agency.id}>
                  <TableCell>
                    <Link
                      to="/owner/agencies/$id"
                      params={{ id: agency.id }}
                      className="font-headline text-title-md text-primary"
                    >
                      {agency.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-on-surface-variant">
                    {agency.city}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={agency.status} />
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {rentalCount(agency)}
                  </TableCell>
                  <TableCell className="font-mono text-mono-md tabular-nums">
                    <RevenuePair revenue={agency.revenue} />
                  </TableCell>
                  {actions ? (
                    <TableCell className="text-right">
                      <AgencyStatusAction
                        agency={agency}
                        onSuspend={onSuspend}
                        onRestore={onRestore}
                      />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
        cards={rows.map((agency) => (
          <li
            key={agency.id}
            className="flex flex-col gap-gutter-sm px-gutter-lg py-gutter-lg"
          >
            <div className="flex items-start justify-between gap-gutter-md">
              <Link
                to="/owner/agencies/$id"
                params={{ id: agency.id }}
                className="min-w-0 font-headline text-title-md text-primary"
              >
                {agency.name}
              </Link>
              <StatusBadge status={agency.status} />
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              {agency.city}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {t('owner.rentalSummary', {
                pending: agency.reservationsByStatus.PENDING,
                active: agency.reservationsByStatus.ACTIVE,
                completed: agency.reservationsByStatus.COMPLETED,
              })}
            </p>
            <RevenuePair revenue={agency.revenue} />
            {actions ? (
              <AgencyStatusAction
                agency={agency}
                wide
                onSuspend={onSuspend}
                onRestore={onRestore}
              />
            ) : null}
          </li>
        ))}
      />
    </Panel>
  );
}

function rentalCount(agency: OwnerAgencyRow): number {
  return (
    agency.reservationsByStatus.PENDING +
    agency.reservationsByStatus.APPROVED +
    agency.reservationsByStatus.ACTIVE +
    agency.reservationsByStatus.COMPLETED +
    agency.reservationsByStatus.CANCELLED
  );
}

function RevenuePair({
  revenue,
}: {
  revenue: OwnerAgencyRow['revenue'];
}) {
  return (
    <span className="flex flex-col">
      <span>{formatMoney(revenue.USD, 'USD')}</span>
      <span className="text-on-surface-variant">
        {formatMoney(revenue.DOP, 'DOP')}
      </span>
    </span>
  );
}

function AgencyStatusAction({
  agency,
  wide = false,
  onSuspend,
  onRestore,
}: {
  agency: OwnerAgencyRow;
  wide?: boolean;
  onSuspend?: (agency: OwnerAgencyRow) => void;
  onRestore?: (agency: OwnerAgencyRow) => void;
}) {
  const { t } = useTranslation();
  if (agency.status === 'SUSPENDED') {
    return (
      <Button
        variant="secondary"
        className={wide ? 'w-full' : undefined}
        onClick={() => onRestore?.(agency)}
      >
        {t('owner.restore')}
      </Button>
    );
  }
  return (
    <Button
      variant="destructive"
      className={wide ? 'w-full' : undefined}
      onClick={() => onSuspend?.(agency)}
    >
      {t('owner.suspend')}
    </Button>
  );
}
