import type { FastifyInstance } from 'fastify';
import { healthStatus } from '@rentflow/shared';

export function registerHealthRoute(app: FastifyInstance): void {
  app.get('/health', async () => healthStatus);
}
