import { databasePackage } from '@rentflow/database';
import { packageName } from '@rentflow/shared';
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { loadEnvFile } from './load-env.js';
import { seedDatabase } from './scripts/seed.js';

loadEnvFile();

const config = loadConfig();

const shutdown = async (
  app: Awaited<ReturnType<typeof buildApp>>,
  signal: string,
) => {
  app.log.info({ signal }, 'shutting down');
  await app.close();
  process.exit(0);
};

try {
  const app = await buildApp({
    logger: { level: config.logLevel },
    swagger: config.enableSwagger,
  });

  process.once('SIGINT', () => {
    void shutdown(app, 'SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown(app, 'SIGTERM');
  });

  if (config.seedOnStart) {
    await seedDatabase(app.db);
  }

  await app.listen({ port: config.port, host: config.host });
  app.log.info(
    { shared: packageName, database: databasePackage },
    'workspace packages loaded',
  );
} catch (error) {
  console.error(error);
  process.exit(1);
}
