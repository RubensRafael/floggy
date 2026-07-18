import 'dotenv/config';
import z from 'zod';
import { EnvSchema } from '../config/env';

// eslint-disable-next-line no-restricted-syntax
const result = EnvSchema.safeParse(process.env);

if (result.error) {
  console.error('❌ Environment validation failed:\n');
  console.error(z.prettifyError(result.error));
  process.exit(1);
}

console.log('✅ Environment variables valid');
