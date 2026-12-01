import { defineConfig } from 'prisma/config';

// A non-routable placeholder permits generate/validate without DB credentials.
// The migrate script validates DATABASE_URL_MIGRATION before any mutation.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'node --import tsx prisma/seed.ts' },
  datasource: {
    url: process.env.DATABASE_URL_MIGRATION ?? process.env.DATABASE_URL ?? 'postgresql://unconfigured:unconfigured@127.0.0.1:1/foodprices_unconfigured',
  },
});
