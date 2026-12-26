import { q } from '@/lib/db';
export async function GET(_, { params }) {
  const [row] = await q('select bytes from images where id=$1', [(await params).id]);
  if (!row) return new Response(null, { status: 404 });
  return new Response(row.bytes, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
