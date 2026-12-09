const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('node:crypto');
const { spawnSync, spawn } = require('node:child_process');
const fs = require('node:fs');
if (process.env.AL_FALLO_QA_ALLOW_DB_WRITES !== 'I_UNDERSTAND') throw new Error('Synthetic QA opt-in required.');
const schema = 'af_progress_test_' + randomUUID().replaceAll('-', '');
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
    const run = spawnSync('./node_modules/.bin/tsx', ['scripts/tests/client-progress.integration.ts'], {env,stdio:'inherit'});
    if (run.status !== 0) { process.exitCode = 1; return; }
    if (process.argv.includes('--serve')) {
      const qa = spawn('./node_modules/.bin/next', ['dev','--port','3027','--hostname','127.0.0.1'], {
        env: {...env, DEV_BYPASS_AUTH:'false'}, stdio:'inherit',
      });
      fs.writeFileSync('/tmp/al-fallo-progress-qa.json', JSON.stringify({schema, pid:process.pid, serverPid:qa.pid}));
      await new Promise(resolve => {
        const timer = setTimeout(() => qa.kill('SIGTERM'), 25 * 60 * 1000);
        const stop = () => qa.kill('SIGTERM');
        process.once('SIGTERM', stop);
        process.once('SIGINT', stop);
        qa.once('exit', () => { clearTimeout(timer); resolve(); });
      });
    }
  } finally {
    if (created && /^af_progress_test_[a-f0-9]{32}$/.test(schema)) {
      await admin.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
      console.log('TEST_SCHEMA_REMOVED; production application records were not modified.');
    }
    await admin.$disconnect();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
