/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testRegex: '.*\\.e2e-spec\\.ts$|.*\\.spec\\.ts$',
  moduleFileExtensions: ['js', 'json', 'ts'],
  globalSetup: '<rootDir>/test/jest-global-setup.ts',
  setupFiles: ['<rootDir>/test/jest-setup-env.ts'],
  testTimeout: 30000,
};
