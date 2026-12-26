import { all, q } from '@/lib/db';
import { currentUser } from '@/lib/session';
import { isAdmin } from '@/lib/auth';
import Shop from './Shop';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const data = await all(), user = await currentUser();
  const [cart] = user ? await q("select data from docs where kind='cart' and id=$1", [user.id]) : [];
  return <Shop {...data} admin={await isAdmin()} user={user} saved={cart?.data.items || []} />;
}
