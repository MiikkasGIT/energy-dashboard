import path from 'node:path';
import { asc } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { DatabaseConnection } from '../src/db/client';
import { energyReadings } from '../src/db/schema';
import { loadReadings } from '../src/import/load-readings';
import { connectToTestDatabase, deleteAllReadings } from './test-database';

const FIXTURES_FOLDER = path.resolve(import.meta.dirname, 'fixtures');
const VALID_CSV = path.join(FIXTURES_FOLDER, 'valid-reordered-columns.csv');
const INVALID_CSV = path.join(FIXTURES_FOLDER, 'invalid-price-level.csv');
const REAL_CSV = path.resolve(import.meta.dirname, '../../data/energy_readings.csv');

describe('loadReadings', () => {
  let connection: DatabaseConnection;

  beforeAll(async () => {
    connection = await connectToTestDatabase();
  });

  beforeEach(async () => {
    await deleteAllReadings(connection);
  });

  afterAll(async () => {
    await connection.pool.end();
  });

  it('reads columns by header name and stores real types', async () => {
    const insertedCount = await loadReadings(connection.database, VALID_CSV);

    const rows = await connection.database
      .select()
      .from(energyReadings)
      .orderBy(asc(energyReadings.externalId));

    expect(insertedCount).toBe(3);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      externalId: 'T00001',
      asset: 'Compressed air station',
      assetType: 'compressor',
      measuredAt: new Date('2026-11-15T23:00:00.000Z'),
      energyKwh: 169.1,
      priceEurMwh: 41.2,
      priceLevel: 'LOW',
    });
    expect(rows[0]?.id).not.toBe(rows[0]?.externalId);
    expect(rows[2]?.priceEurMwh).toBe(-3.5);
  });

  it('does not create duplicates when the import runs twice', async () => {
    await loadReadings(connection.database, VALID_CSV);
    const secondInsertedCount = await loadReadings(connection.database, VALID_CSV);

    const rowCount = await connection.database.$count(energyReadings);

    expect(secondInsertedCount).toBe(0);
    expect(rowCount).toBe(3);
  });

  it('rejects the whole file when one row is invalid', async () => {
    await expect(loadReadings(connection.database, INVALID_CSV)).rejects.toThrow(
      'Invalid CSV record 2',
    );

    const rowCount = await connection.database.$count(energyReadings);
    expect(rowCount).toBe(0);
  });

  it('fails when the file does not exist', async () => {
    const missingFile = path.join(FIXTURES_FOLDER, 'missing.csv');

    await expect(loadReadings(connection.database, missingFile)).rejects.toThrow();
  });

  it('imports the full data file in batches', async () => {
    const insertedCount = await loadReadings(connection.database, REAL_CSV);

    expect(insertedCount).toBe(8837);
  });
});
