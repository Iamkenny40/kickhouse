import { randomUUID } from 'crypto';
import { q } from '@/lib/db';
import { isAdmin } from '@/lib/auth';
export async function POST(req) {
  if (!await isAdmin()) return Response.json({ error: 'Sign in first' }, { status: 401 });
  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length > 2e6 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return Response.json({ error: 'Use a JPEG under 2 MB' }, { status: 400 });
  const id = randomUUID();
  await q('insert into images values($1,$2)', [id, bytes]);
  return Response.json({ url: '/api/images/' + id });
}
