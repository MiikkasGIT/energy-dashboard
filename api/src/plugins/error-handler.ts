import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import { ZodError } from 'zod';

const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;

function isClientError(error: FastifyError): boolean {
  if (typeof error.statusCode !== 'number') {
    return false;
  }
  return (
    error.statusCode >= FIRST_CLIENT_ERROR_STATUS && error.statusCode < FIRST_SERVER_ERROR_STATUS
  );
}

/**
 * The single place where errors become HTTP responses.
 * Clients only get short, neutral messages. Details go to the server log.
 */
function handleError(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  if (error instanceof ZodError) {
    request.log.info({ err: error }, 'Request validation failed');
    reply.status(400).send({ message: 'Invalid request parameters' });
    return;
  }

  if (isClientError(error)) {
    request.log.info({ err: error }, 'Request rejected');
    reply.status(error.statusCode ?? 400).send({ message: 'Request could not be processed' });
    return;
  }

  request.log.error({ err: error }, 'Unexpected error');
  reply.status(500).send({ message: 'Internal server error' });
}

function handleNotFound(request: FastifyRequest, reply: FastifyReply): void {
  reply.status(404).send({ message: 'Not found' });
}

function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler(handleError);
  app.setNotFoundHandler(handleNotFound);
}

export const errorHandlerPlugin = fastifyPlugin(registerErrorHandler);
