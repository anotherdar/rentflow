export type AppConfig = {
  host: string;
  port: number;
  databaseUrl: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  jwtSecret: string;
  jwtExpiresIn: number;
  logLevel: string;
  corsOrigin: string;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  authRateLimitMax: number;
  trustProxy: boolean;
  seedOnStart: boolean;
  enableSwagger: boolean;
};

function integerSetting(
  value: string | undefined,
  fallback: number,
  name: string,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
  return parsed;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const jwtSecret = env.JWT_SECRET ?? 'dev-only-change-me';
  if (env.NODE_ENV === 'production' && jwtSecret === 'dev-only-change-me') {
    throw new Error('JWT_SECRET is required in production');
  }

  const corsOrigin = env.CORS_ORIGIN || '*';
  if (
    env.NODE_ENV === 'production' &&
    (corsOrigin.trim() === '' || corsOrigin.trim() === '*')
  ) {
    throw new Error('CORS_ORIGIN must list explicit origins in production');
  }

  const rateLimitMax = integerSetting(
    env.RATE_LIMIT_MAX,
    100,
    'RATE_LIMIT_MAX',
    1,
    100_000,
  );

  return {
    host: env.HOST || '0.0.0.0',
    port: integerSetting(env.PORT, 3001, 'PORT', 1, 65535),
    databaseUrl: env.DATABASE_URL || '',
    supabaseUrl: env.SUPABASE_URL || '',
    supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
    jwtSecret,
    jwtExpiresIn: integerSetting(
      env.JWT_EXPIRES_IN,
      86_400,
      'JWT_EXPIRES_IN',
      60,
      60 * 60 * 24 * 30,
    ),
    logLevel: env.LOG_LEVEL || 'info',
    corsOrigin,
    rateLimitMax,
    rateLimitWindowMs: integerSetting(
      env.RATE_LIMIT_WINDOW_MS,
      60_000,
      'RATE_LIMIT_WINDOW_MS',
      1_000,
      3_600_000,
    ),
    authRateLimitMax: Math.min(
      rateLimitMax,
      integerSetting(
        env.AUTH_RATE_LIMIT_MAX,
        10,
        'AUTH_RATE_LIMIT_MAX',
        1,
        100_000,
      ),
    ),
    trustProxy: env.TRUST_PROXY === 'true',
    seedOnStart: env.SEED_ON_START === 'true',
    enableSwagger:
      env.NODE_ENV === 'production' ? false : env.ENABLE_SWAGGER !== 'false',
  };
}
