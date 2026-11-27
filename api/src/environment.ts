import { z } from 'zod';
import { DEFAULT_DATABASE_URL } from './db/client';

const DEFAULT_PORT = 3000;

const environmentSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(DEFAULT_PORT),
  DATABASE_URL: z.string().min(1).default(DEFAULT_DATABASE_URL),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Reads the settings of the server. An invalid value stops the start with a message that names it. */
export function readEnvironment(variables: NodeJS.ProcessEnv): Environment {
  const result = environmentSchema.safeParse(variables);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
