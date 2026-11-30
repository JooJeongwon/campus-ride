import { spawnSync } from 'node:child_process';

const target = process.argv[2];
if (!['local', 'staging'].includes(target) || process.argv.length !== 3) {
  throw new Error('Usage: node scripts/migrate.mjs local|staging');
}

for (const binding of ['DB', 'ERASURE_DB']) {
  const args = ['wrangler', 'd1', 'migrations', 'apply', binding,
    ...(target === 'local' ? ['--local'] : ['--remote', '--env', 'staging'])];
  const result = spawnSync('npx', args, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
