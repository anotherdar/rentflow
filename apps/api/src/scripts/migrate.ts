import { createDatabase } from '@rentflow/database';
import { loadConfig } from '../config.js';
import { loadEnvFile } from '../load-env.js';

loadEnvFile();

const config = loadConfig();
const connection = await createDatabase(config.databaseUrl);
await connection.migrate();
await connection.close();
