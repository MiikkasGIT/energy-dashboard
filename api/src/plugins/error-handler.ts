import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from '@fastify/type-provider-zod';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyPlugin from 'fastify-plugin';

const FIRST_CLIENT_ERROR_STATUS = 400;
const FIRST_SERVER_ERROR_STATUS = 500;

function isClientErrorStatus(statusCode: number | undefined): statusCode is number {
  if (statusCode === undefined) {
    return false;
  }
  return statusCode >= FIRST_CLIENT_ERROR_STATUS && statusCode < FIRST_SERVER_ERROR_STATUS;
}

/** Thrown by a route for a parameter that the schema of the route cannot check by itself. */
export class InvalidRequestParametersError extends Error {}

/** True when the schema of the route or the route itself has rejected the request. */
function isValidationError(error: FastifyError): boolean {
  if (error instanceof InvalidRequestParametersError) {
    return true;
  }
  return hasZodFastifySchemaValidationErrors(error);
}

/**
 * The single place where errors become HTTP responses.
 * Clients only get short, neutral messages. Details go to the server log.
 */
function handleError(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  if (isValidationError(error)) {
    request.log.info({ err: error }, 'Request validation failed');
    reply.status(400).send({ message: 'Invalid request parameters' });
    return;
  }

  // A response that does not match the schema of its route is a bug on the server.
  if (isResponseSerializationError(error)) {
    request.log.error({ err: error }, 'Response does not match its schema');
    reply.status(500).send({ message: 'Internal server error' });
    return;
  }

  const statusCode = error.statusCode;
  if (isClientErrorStatus(statusCode)) {
    request.log.info({ err: error }, 'Request rejected');
    reply.status(statusCode).send({ message: 'Request could not be processed' });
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
