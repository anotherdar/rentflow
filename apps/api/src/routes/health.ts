import { sql } from 'drizzle-orm';
import { healthStatus } from '@rentflow/shared';
import type { AppInstance } from '../types.js';

export function registerHealthRoute(app: AppInstance): void {
  app.get(
    '/health',
    { config: { rateLimit: false } },
    async (_request, reply) => {
      try {
        await app.db.execute(sql`select 1`);
      } catch (error) {
        app.log.error(error);
        return reply.code(503).send({ status: 'error' });
      }

      return healthStatus;
    },
  );
}
