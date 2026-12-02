import Fastify, { type FastifyInstance } from 'fastify';
import { registerHealthRoute } from './routes/health.js';

type BuildAppOptions = {
  logger?: boolean;
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false,
  });

  registerHealthRoute(app);

  return app;
}
