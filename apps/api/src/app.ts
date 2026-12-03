import { createDatabase, runMigrations } from '@rentflow/database';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify from 'fastify';
import { loadConfig } from './config.js';
import { registerAuthRoutes } from './modules/auth/routes.js';
import { registerContractRoutes } from './modules/contracts/routes.js';
import { registerReservationRoutes } from './modules/reservations/routes.js';
import { registerUserRoutes } from './modules/users/routes.js';
import { registerVehicleCategoryRoutes } from './modules/vehicle-categories/routes.js';
import { registerVehicleRoutes } from './modules/vehicles/routes.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { registerSwagger } from './plugins/swagger.js';
import { registerHealthRoute } from './routes/health.js';
import type { AppInstance } from './types.js';

export type BuildAppOptions = {
  logger?: boolean | { level: string };
  databasePath?: string;
  jwtSecret?: string;
  jwtExpiresIn?: number;
  storageDir?: string;
  corsOrigin?: string;
  swagger?: boolean;
};

export function buildApp(options: BuildAppOptions = {}): AppInstance {
  const config = loadConfig();
  const databasePath = options.databasePath ?? config.databasePath;
  const storageDir = options.storageDir ?? config.storageDir;
  const connection = createDatabase(databasePath);
  runMigrations(connection.db);

  const loggerOption = options.logger ?? false;
  const app = Fastify({
    logger:
      loggerOption === false
        ? false
        : {
            level:
              typeof loggerOption === 'object'
                ? loggerOption.level
                : config.logLevel,
            redact: ['req.headers.authorization'],
          },
    ajv: {
      customOptions: {
        removeAdditional: true,
      },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  app.decorate('db', connection.db);
  app.decorate('storageDir', storageDir);
  app.addHook('onClose', async () => {
    connection.close();
  });

  const corsOrigin = options.corsOrigin ?? config.corsOrigin;
  void app.register(cors, {
    origin:
      corsOrigin === '*'
        ? true
        : corsOrigin.split(',').map((origin) => origin.trim()),
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
  });
  void app.register(jwt, {
    secret: options.jwtSecret ?? config.jwtSecret,
    sign: { expiresIn: options.jwtExpiresIn ?? config.jwtExpiresIn },
  });
  void app.register(multipart, {
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 2,
      fields: 8,
    },
  });

  const enableSwagger =
    options.swagger ??
    (process.env.NODE_ENV !== 'test' && config.enableSwagger);
  if (enableSwagger) {
    registerSwagger(app);
  }

  registerErrorHandler(app);
  registerHealthRoute(app);
  void app.register(
    (instance) => {
      registerAuthRoutes(instance);
      registerUserRoutes(instance);
      registerVehicleCategoryRoutes(instance);
      registerVehicleRoutes(instance);
      registerReservationRoutes(instance);
      registerContractRoutes(instance);
    },
    { prefix: '/api/v1' },
  );

  return app;
}
