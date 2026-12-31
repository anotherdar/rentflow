export const databasePackage = '@rentflow/database' as const;

export { createDatabase } from './client.js';
export type { DatabaseConnection, RentFlowDatabase } from './client.js';
export {
  agencies,
  agencyCampaigns,
  agencyPayments,
  contracts,
  rentalTerms,
  reservations,
  users,
  vehicleBoosts,
  vehicleCategories,
  vehicleDeals,
  vehicles,
} from './schema.js';
