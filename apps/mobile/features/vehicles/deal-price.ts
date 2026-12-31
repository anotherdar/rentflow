import { dateInRange, utcToday, type Vehicle } from '@rentflow/shared';

export function catalogDealRate(vehicle: Vehicle): number | null {
  if (
    vehicle.dealDailyRate == null ||
    !vehicle.dealStartsAt ||
    !vehicle.dealEndsAt
  ) {
    return null;
  }
  if (!dateInRange(utcToday(), vehicle.dealStartsAt, vehicle.dealEndsAt)) {
    return null;
  }
  return vehicle.dealDailyRate;
}

export function bookingDealRate(vehicle: Vehicle, startDate: string): number {
  if (
    vehicle.dealDailyRate != null &&
    vehicle.dealStartsAt &&
    vehicle.dealEndsAt &&
    dateInRange(startDate, vehicle.dealStartsAt, vehicle.dealEndsAt)
  ) {
    return vehicle.dealDailyRate;
  }
  return vehicle.dailyRate;
}
