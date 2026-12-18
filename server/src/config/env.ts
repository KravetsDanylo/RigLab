import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(currentDir, '../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://riglab:riglab_dev_password@localhost:5432/riglab?schema=public'),
  JWT_SECRET: z
    .string()
    .min(16)
    .default('riglab-dev-fallback-secret-minimum-32-chars'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Некоректні змінні середовища:', parsed.error.flatten().fieldErrors);
  throw new Error('Помилка конфігурації змінних середовища сервера');
}

export const env = parsed.data;
