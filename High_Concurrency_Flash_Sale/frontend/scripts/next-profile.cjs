const { spawnSync } = require("node:child_process");
const { existsSync, readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { parseEnv } = require("node:util");

const [profile, ...nextArgs] = process.argv.slice(2);
const profiles = {
  development: { apiKey: "NEXT_PUBLIC_DEV_API_URL", defaultPort: 4000 },
  test: { apiKey: "NEXT_PUBLIC_TEST_API_URL", defaultPort: 4001 },
  production: { apiKey: "NEXT_PUBLIC_API_URL", defaultPort: 4000 },
};
if (!Object.hasOwn(profiles, profile) || nextArgs.length === 0) {
  throw new Error("Cần chọn profile development, test hoặc production và truyền lệnh Next.js.");
}

const envPath = resolve(__dirname, "../../.env");
const settings = existsSync(envPath) ? parseEnv(readFileSync(envPath, "utf8")) : {};
const { apiKey, defaultPort } = profiles[profile];
const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), ...nextArgs], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_PUBLIC_FLASHSTAGE_ENV: profile,
    NEXT_PUBLIC_API_URL: process.env[apiKey] || settings[apiKey] || `http://127.0.0.1:${defaultPort}`,
    NEXT_PUBLIC_FLASHSTAGE_DEMO: process.env.NEXT_PUBLIC_FLASHSTAGE_DEMO ?? settings.NEXT_PUBLIC_FLASHSTAGE_DEMO ?? "false",
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
