import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Database } from './db/client';
import { errorHandlerPlugin } from './plugins/error-handler';
import { readingsRoutes } from './readings/readings.routes';

export interface AppOptions {
  database: Database;
  logger: boolean;
}

export function buildApp(options: AppOptions): FastifyInstance {
  const app = Fastify({ logger: options.logger });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(errorHandlerPlugin);
  app.register(readingsRoutes, { database: options.database });

  return app;
}
