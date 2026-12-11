import fs from 'fs';
import path from 'path';
import type { RoleKey } from '../../regression/support/roles';

// Logins come from the Bruno collection's .env (git-ignored): LOCAL_* and PROD_* accounts.
const envFile = path.join(__dirname, '..', '..', '..', 'firetrack-api-tests', '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

/** COMPAT_TARGET=production (default) runs the read-only checks against the live URL. */
export const TARGET = (process.env.COMPAT_TARGET || 'production').toLowerCase() as 'production' | 'local';
if (!['production', 'local'].includes(TARGET)) throw new Error(`COMPAT_TARGET must be production or local, got "${TARGET}"`);

export const BASE_URL = TARGET === 'production' ? 'https://bfp-gamma.vercel.app' : 'http://localhost:3000';
export const IS_LOCAL = TARGET === 'local';

const PREFIX: Record<RoleKey, string> = {
  investigator: 'INV',
  municipalChief: 'MCI',
  fireMarshal: 'MFM',
  provincialChief: 'PCI',
  admin: 'ADMIN',
};

export function account(role: RoleKey) {
  const key = `${TARGET === 'production' ? 'PROD' : 'LOCAL'}_${PREFIX[role]}`;
  const email = process.env[`${key}_EMAIL`];
  const password = process.env[`${key}_PASSWORD`];
  if (!email || !password) throw new Error(`${key}_EMAIL / _PASSWORD missing in firetrack-api-tests/.env`);
  return { email, password };
}

// Saved sign-ins (git-ignored: playwright/.auth/).
export const AUTH_DIR = path.join(__dirname, '..', '..', '..', 'playwright', '.auth', `compat-${TARGET}`);
export const sessionFile = (role: RoleKey) => path.join(AUTH_DIR, `session-${role}.json`);
export const storageFile = (role: RoleKey) => path.join(AUTH_DIR, `storage-${role}.json`);

// Full-page screenshots for the paper: compatibility-screenshots/<edge|firefox>/<WxH>/<target>-<page>.png
export const SCREENSHOT_DIR = path.join(__dirname, '..', '..', '..', 'compatibility-screenshots');
