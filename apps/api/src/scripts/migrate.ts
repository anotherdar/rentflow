import { createDatabase, runMigrations } from '@rentflow/database';
import { loadConfig } from '../config.js';
import { loadEnvFile } from '../load-env.js';

loadEnvFile();

const config = loadConfig();
const connection = createDatabase(config.databasePath);
runMigrations(connection.db);
connection.close();
