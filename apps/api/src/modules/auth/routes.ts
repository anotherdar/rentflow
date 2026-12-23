import type { AppInstance } from '../../types.js';
import { authenticate } from '../../plugins/auth.js';
import {
  bumpTokenVersion,
  loginUser,
  registerUser,
  tokenClaims,
} from './service.js';
import {
  AuthResponseSchema,
  LoginBodySchema,
  RegisterBodySchema,
} from './schemas.js';

export function registerAuthRoutes(
  app: AppInstance,
  limits: { max: number; timeWindow: number },
): void {
  const rateLimit = { max: limits.max, timeWindow: limits.timeWindow };

  app.post(
    '/auth/register',
    {
      config: { rateLimit },
      schema: {
        tags: ['auth'],
        body: RegisterBodySchema,
        response: { 201: AuthResponseSchema },
      },
    },
    async (request, reply) => {
      const user = await registerUser(app.db, request.body);
      const accessToken = app.jwt.sign(await tokenClaims(app.db, user.id));
      return reply.code(201).send({ accessToken, user });
    },
  );

  app.post(
    '/auth/login',
    {
      config: { rateLimit },
      schema: {
        tags: ['auth'],
        body: LoginBodySchema,
        response: { 200: AuthResponseSchema },
      },
    },
    async (request, reply) => {
      const user = await loginUser(app.db, request.body);
      const accessToken = app.jwt.sign(await tokenClaims(app.db, user.id));
      return reply.code(200).send({ accessToken, user });
    },
  );

  app.post(
    '/auth/logout',
    {
      preHandler: authenticate,
      schema: {
        tags: ['auth'],
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      await bumpTokenVersion(app.db, request.user.sub);
      return reply.code(204).send();
    },
  );
}
