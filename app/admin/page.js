import { all } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
import Admin from './Admin';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const admin = await isAdmin();
  return <Admin admin={admin} {...(admin ? await all() : {})} />;
}
