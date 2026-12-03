/* Explicit integration harness: all application writes use a fresh, disposable schema. */
const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
if (process.env.AL_FALLO_QA_ALLOW_DB_WRITES !== 'I_UNDERSTAND') throw new Error('Synthetic QA opt-in required.');
const schema = 'af_erasure_test_' + randomUUID().replaceAll('-', '');
const admin = new PrismaClient({datasources:{db:{url:process.env.DIRECT_URL || process.env.DATABASE_URL}}});
(async () => {
  let created = false;
  try {
    await admin.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
    created = true;
    const url = new URL(process.env.DIRECT_URL || process.env.DATABASE_URL);
    url.searchParams.set('schema', schema);
    const env = {...process.env, DATABASE_URL:url.href, DIRECT_URL:url.href, TEST_SCHEMA_NAME:schema};
    const push = spawnSync('./node_modules/.bin/prisma', ['db','push','--skip-generate'], {env,encoding:'utf8'});
    if (push.status !== 0) throw new Error('Unable to prepare disposable test schema: ' + push.stderr.slice(-800));
    const run = spawnSync('./node_modules/.bin/tsx', ['scripts/tests/client-erasure.integration.ts'], {env,stdio:'inherit'});
    if (run.status !== 0) process.exitCode = 1;
  } finally {
    if (created && /^af_erasure_test_[a-f0-9]{32}$/.test(schema)) {
      await admin.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
      console.log('TEST_SCHEMA_REMOVED; production application tables were not modified.');
    }
    await admin.$disconnect();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
