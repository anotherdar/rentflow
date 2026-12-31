import { createDatabase } from '@rentflow/database';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import Fastify from 'fastify';
import { loadConfig } from './config.js';
import { AppError } from './errors.js';
import './modules/media/compress.js';
import { registerAgencyRoutes } from './modules/agencies/routes.js';
import { registerDealRoutes } from './modules/deals/routes.js';
import { registerAuthRoutes } from './modules/auth/routes.js';
import { registerContractRoutes } from './modules/contracts/routes.js';
import {
  ensureStorageBuckets,
  maxStoredObjectBytes,
  supabaseObjectStore,
  type ObjectStore,
} from './modules/media/object-store.js';
import { registerOwnerRoutes } from './modules/owner/routes.js';
import { registerRentalTermsRoutes } from './modules/rental-terms/routes.js';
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
  databaseUrl?: string;
  jwtSecret?: string;
  jwtExpiresIn?: number;
  objectStore?: ObjectStore;
  corsOrigin?: string;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  authRateLimitMax?: number;
  trustProxy?: boolean;
  swagger?: boolean;
};

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<AppInstance> {
  const config = loadConfig();
  const databaseUrl = options.databaseUrl ?? config.databaseUrl;
  if (!databaseUrl) throw new Error('DATABASE_URL is required');

  const connection = await createDatabase(databaseUrl);
  try {
    await connection.migrate();
  } catch (error) {
    await connection.close();
    throw error;
  }

  let objectStore = options.objectStore;
  if (!objectStore) {
    try {
      await ensureStorageBuckets(
        config.supabaseUrl,
        config.supabaseServiceRoleKey,
      );
      objectStore = supabaseObjectStore(
        config.supabaseUrl,
        config.supabaseServiceRoleKey,
      );
    } catch (error) {
      await connection.close();
      throw error;
    }
  }

  const loggerOption = options.logger ?? false;
  const app = Fastify({
    trustProxy:
      options.trustProxy ??
      (config.trustProxy
        ? (_address: string, hop: number) => hop === 0
        : false),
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
  app.decorate('objectStore', objectStore);
  app.addHook('onClose', async () => {
    await connection.close();
  });

  const corsOrigin = options.corsOrigin ?? config.corsOrigin;
  const allowedOrigins =
    corsOrigin.trim() === '*'
      ? true
      : corsOrigin
          .split(',')
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0);
  if (allowedOrigins !== true && allowedOrigins.length === 0) {
    throw new Error('CORS_ORIGIN must list explicit origins');
  }

  const enableSwagger =
    options.swagger ??
    (process.env.NODE_ENV !== 'test' && config.enableSwagger);

  await app.register(helmet, {
    ...(enableSwagger ? { contentSecurityPolicy: false as const } : {}),
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    xFrameOptions: { action: 'deny' },
  });
  await app.register(cors, {
    origin: allowedOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
  });

  const rateLimitMax = options.rateLimitMax ?? config.rateLimitMax;
  const rateLimitWindowMs =
    options.rateLimitWindowMs ?? config.rateLimitWindowMs;
  const authRateLimitMax = Math.min(
    rateLimitMax,
    options.authRateLimitMax ?? config.authRateLimitMax,
  );
  await app.register(rateLimit, {
    global: true,
    max: rateLimitMax,
    timeWindow: rateLimitWindowMs,
    errorResponseBuilder: () =>
      new AppError(429, 'RATE_LIMITED', 'Too many requests'),
  });
  await app.register(jwt, {
    secret: options.jwtSecret ?? config.jwtSecret,
    sign: { expiresIn: options.jwtExpiresIn ?? config.jwtExpiresIn },
  });
  await app.register(multipart, {
    limits: {
      fileSize: maxStoredObjectBytes,
      files: 2,
      fields: 8,
    },
  });

  if (enableSwagger) {
    await registerSwagger(app);
  }

  registerErrorHandler(app);
  registerHealthRoute(app);
  void app.register(
    (instance) => {
      registerAuthRoutes(instance, {
        max: authRateLimitMax,
        timeWindow: rateLimitWindowMs,
      });
      registerAgencyRoutes(instance, {
        max: authRateLimitMax,
        timeWindow: rateLimitWindowMs,
      });
      registerUserRoutes(instance);
      registerOwnerRoutes(instance);
      registerVehicleCategoryRoutes(instance);
      registerVehicleRoutes(instance);
      registerReservationRoutes(instance);
      registerContractRoutes(instance);
      registerRentalTermsRoutes(instance);
      registerDealRoutes(instance);
    },
    { prefix: '/api/v1' },
  );

  return app;
}
