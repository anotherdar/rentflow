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
    corsOrigin: env.CORS_ORIGIN || '*',
    seedOnStart: env.SEED_ON_START === 'true',
    enableSwagger: env.ENABLE_SWAGGER !== 'false',
  };
}
