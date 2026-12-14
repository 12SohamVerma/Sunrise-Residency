import { config } from 'dotenv';
import * as path from 'path';

// Runs inside every Jest worker before its test files load, so PrismaService always
// connects to the dedicated test database, never the dev one.
config({ path: path.resolve(__dirname, '../.env') });

if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
}
