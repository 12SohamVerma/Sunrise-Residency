import { execSync } from 'child_process';
import { config } from 'dotenv';
import * as path from 'path';

// Runs once, in the main Jest process, before any test file/worker starts. Applies
// pending Prisma migrations to the test database so `npm test` is self-sufficient
// once DATABASE_URL_TEST points at an existing (but possibly stale) test database.
export default async function globalSetup(): Promise<void> {
  config({ path: path.resolve(__dirname, '../.env') });

  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) {
    throw new Error(
      'DATABASE_URL_TEST is not set. Copy apps/api/.env.example to apps/api/.env, create the ' +
        'societyos_test database, and set DATABASE_URL_TEST before running tests.',
    );
  }

  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: testUrl },
  });
}
