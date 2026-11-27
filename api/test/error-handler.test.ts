import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildApp } from '../src/app';
import type { DatabaseConnection } from '../src/db/client';
import { connectToTestDatabase } from './test-database';

describe('error handler', () => {
  let connection: DatabaseConnection;
  let app: FastifyInstance;

  beforeAll(async () => {
    connection = await connectToTestDatabase();
    app = buildApp({ database: connection.database, logger: false });
    app.get('/test/unexpected-error', () => {
      throw new Error('connection to db-internal:5432 failed for user energy');
    });
    app.get(
      '/test/wrong-response',
      { schema: { response: { 200: z.object({ count: z.number() }) } } },
      () => {
        return { count: 'three' };
      },
    );
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await connection.pool.end();
  });

  it('hides the details of an unexpected error', async () => {
    const response = await app.inject({ method: 'GET', url: '/test/unexpected-error' });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ message: 'Internal server error' });
  });

  it('answers with a neutral 500 when a response does not match its schema', async () => {
    const response = await app.inject({ method: 'GET', url: '/test/wrong-response' });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ message: 'Internal server error' });
  });

  it('answers unknown routes with a neutral 404', async () => {
    const response = await app.inject({ method: 'GET', url: '/does-not-exist' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: 'Not found' });
  });
});
