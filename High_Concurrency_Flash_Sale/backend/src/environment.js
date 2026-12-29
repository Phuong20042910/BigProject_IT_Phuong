export function resolveEnvironment(env = process.env) {
  const name = env.FLASHSTAGE_ENV ?? (env.NODE_ENV === 'production' || env.NODE_ENV === 'test' ? env.NODE_ENV : 'development');
  if (!['development', 'test', 'production'].includes(name)) {
    throw new Error('FLASHSTAGE_ENV phải là development, test hoặc production.');
  }

  const production = name === 'production';
  const demo = env.FLASHSTAGE_DEMO_MODE === 'true';
  if (production && demo) throw new Error('Không thể bật demo trong môi trường production.');
  const prefix = production ? '' : name === 'test' ? 'TEST_' : 'DEV_';
  const databaseUrl = demo ? undefined : env[`${prefix}DATABASE_URL`];
  if (production && !databaseUrl) throw new Error('Production cần DATABASE_URL của PostgreSQL.');
  if (databaseUrl && !production) {
    const identity = databaseIdentity(databaseUrl);
    const otherUrl = name === 'test' ? env.DEV_DATABASE_URL : env.TEST_DATABASE_URL;
    if ([env.DATABASE_URL, otherUrl].some(other => other && databaseIdentity(other) === identity)) {
      throw new Error('Các môi trường phải dùng cơ sở dữ liệu riêng.');
    }
  }

  return {
    production,
    demo,
    databaseUrl,
    sqliteFile: `flashstage-${name}${demo ? '-demo' : ''}.sqlite`,
    resendKey: env[`${prefix}RESEND_API_KEY`],
    invitationSender: env[`${prefix}INVITATION_FROM_EMAIL`],
    managerSetupToken: env[`${prefix}MANAGER_SETUP_TOKEN`],
  };
}

function databaseIdentity(connectionString) {
  const url = new URL(connectionString);
  if (/\.supabase\.(com|co)$/.test(url.hostname)) {
    const ref = /^db\.([a-z0-9]+)\./.exec(url.hostname)?.[1]
      ?? /^[^.]+\.([a-z0-9]+)$/.exec(decodeURIComponent(url.username))?.[1];
    if (ref) return `supabase/${ref}`;
  }
  return `${url.hostname}:${url.port || '5432'}${url.pathname}`;
}
