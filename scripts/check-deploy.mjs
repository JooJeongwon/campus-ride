import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { URL } from 'node:url';

const environment = process.argv[2];
if (!['staging', 'production'].includes(environment) || process.argv.length !== 3) {
  throw new Error('Usage: node scripts/check-deploy.mjs staging|production');
}

if (environment === 'production') {
  console.error('별도 production Worker는 사용하지 않습니다. 기존 단일 Worker는 staging 배포 대상으로만 관리합니다.');
  process.exitCode = 1;
} else {
  const config = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  const staging = config.env?.staging;
  const database = staging?.d1_databases?.find((binding) => binding.binding === 'DB');
  const erasureDatabase = staging?.d1_databases?.find((binding) => binding.binding === 'ERASURE_DB');
  const validId = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id ?? '');
  const validDatabase = database?.database_name === 'campus-ride-production'
    && validId(database.database_id)
    && database.migrations_dir === 'migrations';
  const validErasureDatabase = erasureDatabase?.database_name === 'campus-ride-erasure-ledger'
    && validId(erasureDatabase.database_id) && erasureDatabase.database_id !== database?.database_id
    && erasureDatabase.migrations_dir === 'migrations/erasure-ledger';
  const appOrigin = new URL(staging?.vars?.APP_ORIGIN ?? 'https://invalid');
  const validOrigin = appOrigin.origin === 'https://ride.jwjoo.com'
    && staging?.vars?.APP_ORIGIN === 'https://ride.jwjoo.com';
  const validPolicies = ['TERMS', 'PRIVACY', 'LOCATION_COLLECTION', 'LOCATION_SHARING'].every((name) =>
    staging?.vars?.[`POLICY_${name}_VERSION`] === '2.0'
    && staging?.vars?.[`POLICY_${name}_URL`] === `https://ride.jwjoo.com/policies/${{
      TERMS: 'terms', PRIVACY: 'privacy', LOCATION_COLLECTION: 'location-collection', LOCATION_SHARING: 'location-sharing',
	  }[name]}`);
  const validDomainRoute = staging?.routes?.some((route) => route.pattern === 'ride.jwjoo.com' && route.custom_domain === true);
  if (!validDatabase || !validErasureDatabase || !validOrigin || !validDomainRoute || !validPolicies
    || staging?.workers_dev !== false || staging?.preview_urls !== false
    || staging?.vars?.APP_ENV !== 'staging' || staging?.vars?.SCHOOL_CONFIG_READY !== 'true'
    || staging?.vars?.ALLOW_DEV_AUTH !== 'false' || staging?.vars?.STAGING_AUTH_TEST_ONLY !== 'false'
    || staging?.vars?.STAGING_TEST_API_ENABLED !== 'false'
    || staging?.vars?.STAGING_TEST_EMAIL_ALLOWLIST || staging?.vars?.STAGING_TEST_EXPIRES_AT
    || staging?.vars?.SCHOOL_ID !== 'gachon-university' || staging?.vars?.CAMPUS_ID !== 'gachon-global-campus'
    || staging?.vars?.ALLOWED_EMAIL_DOMAINS !== 'gachon.ac.kr' || staging?.vars?.ALLOWED_HOSTED_DOMAINS !== 'gachon.ac.kr'
    || staging?.vars?.STUDENT_VERIFICATION_MODE !== 'SCHOOL_ASSERTION') {
    console.error('단일 Worker 배포 차단: 도메인·학교 제한·정책·두 D1 바인딩 설정을 확인하세요.');
    process.exitCode = 1;
  } else {
    const env = {
      ...process.env,
      CLOUDFLARE_ENV: 'staging',
      VITE_STAGING_AUTH_TEST_ONLY: 'false',
      VITE_STAGING_TEST_API_ENABLED: 'false',
    };
    const migrate = spawnSync('npm', ['run', 'db:migrate:staging'], { stdio: 'inherit', env });
    if (migrate.status !== 0) {
      process.exitCode = migrate.status ?? 1;
      process.exit();
    }
    const build = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', env });
    if (build.status !== 0) {
      process.exitCode = build.status ?? 1;
    } else {
      const deploy = spawnSync('npx', ['wrangler', 'deploy'], { stdio: 'inherit', env });
      process.exitCode = deploy.status ?? 1;
    }
  }
}
