export const databasePackage = '@rentflow/database' as const;

export { createDatabase } from './client.js';
export type { DatabaseConnection, RentFlowDatabase } from './client.js';
export {
  contracts,
  reservations,
  users,
  vehicleCategories,
  vehicles,
} from './schema.js';
