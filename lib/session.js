import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { q } from './db';

const sign = v => {
  if (!process.env.SESSION_SECRET) throw new Error('Set SESSION_SECRET');
  return createHmac('sha256', process.env.SESSION_SECRET).update(v).digest('hex');
};
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const hash = (password, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(password, salt, 64).toString('hex');
export const matches = (password, stored) => same(hash(password, stored.split(':')[0]), stored);

export async function startSession(id) {
  const body = id + '.' + (Date.now() + 30 * 864e5);
  (await cookies()).set('user', body + '.' + sign(body), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 2592000 });
}
export async function currentUser() {
  const [id, exp, mac] = ((await cookies()).get('user')?.value || '').split('.');
  if (!mac || +exp < Date.now() || !same(mac, sign(id + '.' + exp))) return null;
  const [user] = await q('select id,name,email from users where id=$1', [id]);
  return user || null;
}
