import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
const sign = v => {
  if (!process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_PASSWORD');
  return createHmac('sha256', process.env.ADMIN_PASSWORD).update(v).digest('hex');
};
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const passwordOk = p => same(sign(String(p)), sign(process.env.ADMIN_PASSWORD || ''));
export const token = () => { const exp = String(Date.now() + 7 * 864e5); return exp + '.' + sign(exp); };
export async function isAdmin() {
  const [exp, mac] = ((await cookies()).get('admin')?.value || '').split('.');
  return !!mac && +exp > Date.now() && same(mac, sign(exp));
}
