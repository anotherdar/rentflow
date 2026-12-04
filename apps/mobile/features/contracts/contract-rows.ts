import type {
  ContractSummary,
  Reservation,
  ReservationStatus,
} from '@rentflow/shared';

export type ContractTab = 'active' | 'history';

export type ContractRow = {
  key: string;
  contractId: string | null;
  reservationId: string;
  name: string;
  plate: string | null;
  dates: string | null;
  status: ReservationStatus | null;
  action: 'pdf' | 'sign' | 'none';
};

function reservationRow(
  reservation: Reservation,
  formatRange: (start: string, end: string) => string,
  action: 'sign' | 'none',
): ContractRow {
  return {
    key: `${action}-${reservation.id}`,
    contractId: null,
    reservationId: reservation.id,
    name: `${reservation.vehicle.brand} ${reservation.vehicle.model}`,
    plate: reservation.vehicle.licensePlate,
    dates: formatRange(reservation.startDate, reservation.endDate),
    status: reservation.status,
    action,
  };
}

export function buildContractRows(
  contracts: ContractSummary[],
  reservations: Reservation[],
  formatRange: (start: string, end: string) => string,
): ContractRow[] {
  const byId = new Map(reservations.map((row) => [row.id, row]));
  const signedIds = new Set(contracts.map((row) => row.reservationId));

  const signed = contracts.map((contract) => {
    const reservation = byId.get(contract.reservationId);
    if (!reservation) {
      return {
        key: contract.id,
        contractId: contract.id,
        reservationId: contract.reservationId,
        name: contract.id.slice(0, 8).toUpperCase(),
        plate: null,
        dates: null,
        status: null,
        action: 'pdf' as const,
      };
    }
    return {
      key: contract.id,
      contractId: contract.id,
      reservationId: reservation.id,
      name: `${reservation.vehicle.brand} ${reservation.vehicle.model}`,
      plate: reservation.vehicle.licensePlate,
      dates: formatRange(reservation.startDate, reservation.endDate),
      status: reservation.status,
      action: 'pdf' as const,
    };
  });

  const pending = reservations
    .filter((reservation) => reservation.status === 'PENDING')
    .map((reservation) => reservationRow(reservation, formatRange, 'none'));

  const unsigned = reservations
    .filter(
      (reservation) =>
        reservation.status === 'APPROVED' && !signedIds.has(reservation.id),
    )
    .map((reservation) => reservationRow(reservation, formatRange, 'sign'));

  return [...pending, ...signed, ...unsigned];
}

export function filterContractRows(
  rows: ContractRow[],
  tab: ContractTab,
): ContractRow[] {
  return rows.filter((row) => {
    const history = row.status === 'COMPLETED' || row.status === 'CANCELLED';
    return tab === 'history' ? history : !history;
  });
}
