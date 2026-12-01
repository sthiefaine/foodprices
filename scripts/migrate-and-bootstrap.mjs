import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { initialiseMediaDirectories } from './init-media.mjs';

const required = ['DATABASE_URL_MIGRATION', 'DB_WEB_PASSWORD', 'DB_WORKER_PASSWORD'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`${key} doit être renseigné avant la migration.`);
}
const schema = process.env.PGBOSS_SCHEMA || 'pgboss';
if (!/^[a-z_][a-z0-9_]{0,49}$/.test(schema)) throw new Error('PGBOSS_SCHEMA invalide.');
const require = createRequire(new URL('../packages/db/package.json', import.meta.url));
const { Client } = require('pg');
const client = new Client({ connectionString: process.env.DATABASE_URL_MIGRATION, connectionTimeoutMillis: 10_000, application_name: 'foodprices-migrations' });

function run(args) {
  const result = spawnSync('pnpm', args, { stdio: 'inherit', env: process.env });
  if (result.error || result.status !== 0) throw new Error('Une étape de migration a échoué ; aucun service applicatif ne doit démarrer.');
}
async function role(name, password) {
  const exists = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [name]);
  const statement = await client.query("SELECT format($1::text, $2::text, $3::text) AS sql", [
    exists.rowCount ? 'ALTER ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOINHERIT NOBYPASSRLS PASSWORD %L' : 'CREATE ROLE %I LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOINHERIT NOBYPASSRLS PASSWORD %L', name, password,
  ]);
  await client.query(statement.rows[0].sql);
}

try {
  if (process.env.MEDIA_ROOT) await initialiseMediaDirectories(process.env.MEDIA_ROOT);
  await client.connect();
  // One migration coordinator at a time, including schema-jobs bootstrap.
  await client.query("SELECT pg_advisory_lock(hashtext('foodprices:release-migration'))");
  run(['--filter', '@foodprices/db', 'db:migrate']);
  run(['--filter', '@foodprices/worker', 'jobs:bootstrap']);
  await role('foodprices_web', process.env.DB_WEB_PASSWORD);
  await role('foodprices_worker', process.env.DB_WORKER_PASSWORD);
  const memberships = await client.query('SELECT 1 FROM pg_auth_members membership JOIN pg_roles member ON member.oid = membership.member WHERE member.rolname = ANY($1::text[]) LIMIT 1', [['foodprices_web', 'foodprices_worker']]);
  if (memberships.rowCount) throw new Error('Les rôles runtime ont une appartenance non prévue ; revue des privilèges requise.');
  const database = (await client.query('SELECT current_database() AS name')).rows[0].name;
  const grantConnect = await client.query("SELECT format('GRANT CONNECT ON DATABASE %I TO foodprices_web, foodprices_worker', $1::text) AS sql", [database]);
  await client.query(grantConnect.rows[0].sql);
  await client.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
  await client.query('REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM foodprices_web, foodprices_worker');
  await client.query('REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM foodprices_web, foodprices_worker');
  await client.query('REVOKE ALL PRIVILEGES ON SCHEMA public FROM foodprices_web, foodprices_worker');
  await client.query('GRANT USAGE ON SCHEMA public TO foodprices_web, foodprices_worker');
  await client.query('GRANT SELECT ON public.cities, public.retailers, public.stores, public.sales_contexts, public.comparison_families, public.product_lines, public.pack_versions, public.identifiers, public.pack_identifiers, public.offers, public.collection_runs, public.collection_attempts, public.price_observations, public.promotions, public.observation_revisions, public.commodity_series, public.commodity_observations, public.ingredient_links, public.review_decisions TO foodprices_web');
  await client.query('GRANT SELECT ON public.cities, public.retailers, public.stores, public.sales_contexts, public.comparison_families, public.product_lines, public.pack_versions, public.identifiers, public.pack_identifiers, public.offers, public.collection_runs, public.collection_attempts, public.price_observations, public.promotions, public.proofs, public.observation_revisions, public.commodity_series, public.commodity_publications, public.commodity_observations, public.ingredient_links, public.review_decisions, public.outbox_events TO foodprices_worker');
  await client.query('GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_sessions TO foodprices_web');
  await client.query('GRANT INSERT ON public.review_decisions, public.observation_revisions, public.outbox_events TO foodprices_web');
  await client.query('GRANT SELECT, INSERT, UPDATE ON public.collection_runs, public.collection_attempts, public.outbox_events TO foodprices_worker');
  await client.query('GRANT INSERT ON public.pack_versions, public.identifiers, public.pack_identifiers, public.offers, public.price_observations, public.promotions, public.proofs, public.observation_revisions, public.commodity_publications, public.commodity_observations TO foodprices_worker');
  await client.query('GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO foodprices_web, foodprices_worker');
  const statements = [
    'REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA %I FROM foodprices_web, foodprices_worker',
    'REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA %I FROM foodprices_web, foodprices_worker',
    'REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA %I FROM foodprices_web, foodprices_worker',
    'REVOKE ALL PRIVILEGES ON SCHEMA %I FROM foodprices_web, foodprices_worker',
    'GRANT USAGE ON SCHEMA %I TO foodprices_worker',
    'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA %I TO foodprices_worker',
    'GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA %I TO foodprices_worker',
    'GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA %I TO foodprices_worker',
  ];
  for (const template of statements) {
    const result = await client.query('SELECT format($1::text, $2::text) AS sql', [template, schema]);
    await client.query(result.rows[0].sql);
  }
  console.log(JSON.stringify({ event: 'release-migration-complete', runtimeRoles: ['foodprices_web', 'foodprices_worker'], pgBossSchema: schema }));
} catch (error) {
  console.error(JSON.stringify({ event: 'release-migration-failed', errorType: error instanceof Error ? error.name : 'UnknownError' }));
  process.exitCode = 1;
} finally {
  try { await client.query("SELECT pg_advisory_unlock(hashtext('foodprices:release-migration'))"); } catch {}
  await client.end();
}
