import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

// The owner page (/admin) is protected by one password, set as ADMIN_PASSWORD on Vercel.
// Signing in sets a cookie that lasts 30 days. Changing the password signs everyone out.
const COOKIE = 'egoist_admin';
const DAYS = 30;

const secret = () => process.env.ADMIN_PASSWORD || '';
const sign = (exp: string) => createHmac('sha256', 'egoist-admin|' + secret()).update(exp).digest('hex');

function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const adminEnabled = () => secret().length >= 8;

export function passwordMatches(pw: unknown) {
  return adminEnabled() && typeof pw === 'string' && same(pw, secret());
}

export async function startSession() {
  const exp = String(Date.now() + DAYS * 864e5);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/', maxAge: DAYS * 86400 });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  if (!adminEnabled()) return false;
  const v = (await cookies()).get(COOKIE)?.value || '';
  const [exp, sig] = v.split('.');
  return !!exp && !!sig && Number(exp) > Date.now() && same(sig, sign(exp));
}
