import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  resolve: { alias: {
    '@foodprices/data': `${root}packages/data/src/index.ts`,
    '@foodprices/domain': `${root}packages/domain/src/index.ts`,
    '@foodprices/connectors': `${root}packages/connectors/src/index.ts`
  } },
  test: { environment: 'node', include: ['packages/**/*.test.ts', 'apps/**/*.test.ts'], exclude: ['**/node_modules/**', '**/generated/**'], testTimeout: 10000 }
});
