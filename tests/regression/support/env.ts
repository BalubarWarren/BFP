import fs from 'fs';
import path from 'path';

// Logins live only in tests/regression/.env (git-ignored).
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

export const BASE_URL = process.env.REG_BASE_URL || 'http://localhost:3000';

// This suite creates and deletes data, so it runs against a local server only.
const host = new URL(BASE_URL).hostname;
if (!['localhost', '127.0.0.1'].includes(host) && process.env.ALLOW_REMOTE !== '1') {
  throw new Error(`Regression suite is local-only: REG_BASE_URL is ${BASE_URL}. Set ALLOW_REMOTE=1 to override.`);
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing in tests/regression/.env`);
  return value;
}

// Files the suite writes at run time (git-ignored: playwright/.auth/).
export const AUTH_DIR = path.join(__dirname, '..', '..', '..', 'playwright', '.auth', 'regression');
export const authFile = (name: string) => path.join(AUTH_DIR, `${name}.json`);
