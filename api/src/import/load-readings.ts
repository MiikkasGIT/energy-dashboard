import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream';
import { parse } from 'csv-parse';
import { z } from 'zod';
import type { Database, DatabaseTransaction } from '../db/client';
import { energyReadings, priceLevelEnum, type NewEnergyReading } from '../db/schema';

const BATCH_SIZE = 500;

const numberFromText = z.string().min(1).pipe(z.coerce.number());

// The only place where CSV header names are translated to column names.
const csvRowSchema = z
  .object({
    readingId: z.string().min(1),
    asset: z.string().min(1),
    assetType: z.string().min(1),
    timestamp: z.iso.datetime({ offset: true }),
    energyKwh: numberFromText,
    priceEurMwh: numberFromText,
    priceLevel: z.enum(priceLevelEnum.enumValues),
  })
  .transform((row): NewEnergyReading => {
    const { readingId, timestamp, ...unchangedFields } = row;
    return { ...unchangedFields, externalId: readingId, measuredAt: new Date(timestamp) };
  });

function parseRow(record: unknown, recordNumber: number): NewEnergyReading {
  const result = csvRowSchema.safeParse(record);
  if (!result.success) {
    throw new Error(`Invalid CSV record ${recordNumber}`, { cause: result.error });
  }
  return result.data;
}

async function insertBatch(
  transaction: DatabaseTransaction,
  batch: NewEnergyReading[],
): Promise<number> {
  const insertedRows = await transaction
    .insert(energyReadings)
    .values(batch)
    .onConflictDoNothing({ target: energyReadings.externalId })
    .returning({ id: energyReadings.id });
  return insertedRows.length;
}

/**
 * Streams the CSV file and inserts the readings in batches inside one transaction.
 * Readings that already exist (same external id) are skipped, so the import can run on every start.
 * Returns the number of newly inserted readings.
 */
export async function loadReadings(database: Database, csvFilePath: string): Promise<number> {
  const csvParser = parse({ columns: true, skip_empty_lines: true, trim: true });
  // pipeline forwards a file error (for example a missing file) to the parser, the loop below then throws.
  pipeline(createReadStream(csvFilePath), csvParser, () => {});

  let insertedCount = 0;
  await database.transaction(async (transaction) => {
    let batch: NewEnergyReading[] = [];
    let recordNumber = 0;
    for await (const record of csvParser) {
      recordNumber += 1;
      batch.push(parseRow(record, recordNumber));
      if (batch.length >= BATCH_SIZE) {
        insertedCount += await insertBatch(transaction, batch);
        batch = [];
      }
    }
    if (batch.length > 0) {
      insertedCount += await insertBatch(transaction, batch);
    }
  });
  return insertedCount;
}
