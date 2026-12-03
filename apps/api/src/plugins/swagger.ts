import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { AppInstance } from '../types.js';

export function registerSwagger(app: AppInstance): void {
  void app.register(swagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: 'RentFlow API',
        version: '1.0.0',
        description:
          'Vehicle rental API. Money values are integer cents. Currency is DOP or USD.',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  void app.register(swaggerUi, { routePrefix: '/docs' });
}
