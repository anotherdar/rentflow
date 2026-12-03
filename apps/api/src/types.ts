import type { RentFlowDatabase } from '@rentflow/database';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type {
  FastifyBaseLogger,
  FastifyInstance,
  RawServerDefault,
} from 'fastify';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ObjectStore } from './modules/media/object-store.js';

declare module 'fastify' {
  interface FastifyInstance {
    db: RentFlowDatabase;
    objectStore: ObjectStore;
  }
}

export type AppInstance = FastifyInstance<
  RawServerDefault,
  IncomingMessage,
  ServerResponse<IncomingMessage>,
  FastifyBaseLogger,
  TypeBoxTypeProvider
>;
