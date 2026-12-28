import { randomUUID } from 'crypto';
import { cookies } from 'next/headers';
import { q } from '@/lib/db';
import { currentUser, hash, matches, startSession } from '@/lib/session';

const reply = (status, error) => Response.json({ error }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  if (b.action === 'logout') { (await cookies()).delete('user'); return reply(200); }
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const password = String(b.password || '').slice(0, 200);
  if (b.action === 'signup') {
    const name = String(b.name || '').trim().slice(0, 40);
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return reply(400, 'Add your name, a valid email and a password of 8 or more characters');
    const [row] = await q('insert into users values($1,$2,$3,$4) on conflict(email) do nothing returning id', [randomUUID(), email, name, hash(password)]);
    if (!row) return reply(409, 'That email already has an account. Log in instead.');
    await startSession(row.id);
    return reply(200);
  }
  const [user] = await q('select id,pass from users where email=$1', [email]);
  if (!user || !matches(password, user.pass)) {
    await new Promise(r => setTimeout(r, 1000));
    return reply(401, 'Wrong email or password');
  }
  await startSession(user.id);
  return reply(200);
}

export async function PUT(req) {
  const user = await currentUser();
  if (!user) return reply(401, 'Log in again to save your cart');
  const b = await req.json().catch(() => ({}));
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 50).map(x => ({
    id: String(x?.id).slice(0, 40), size: String(x?.size).slice(0, 20), color: String(x?.color || '').slice(0, 30), qty: Math.min(99, Math.max(1, parseInt(x?.qty) || 1))
  }));
  await q("insert into docs values('cart',$1,$2) on conflict(kind,id) do update set data=$2", [user.id, { items }]);
  return reply(200);
}
