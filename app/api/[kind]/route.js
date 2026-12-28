import { randomUUID } from 'crypto';
import { cookies } from 'next/headers';
import { q } from '@/lib/db';
import { isAdmin, passwordOk, token } from '@/lib/auth';

const reply = (status, error) => Response.json({ error }, { status });
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
const image = v => /^\/api\/images\/[\w-]+$/.test(v) ? v : '';
const link = v => { v = str(v); return v && 'https://' + v.replace(/^https?:\/\//, ''); };

export async function POST(req, { params }) {
  const { kind } = await params;
  const b = await req.json().catch(() => ({}));
  if (kind === 'login') {
    if (!passwordOk(b.password)) { await new Promise(r => setTimeout(r, 1000)); return reply(401, 'Wrong password'); }
    (await cookies()).set('admin', token(), { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 604800 });
    return reply(200);
  }
  const admin = await isAdmin();
  let id = randomUUID(), data;
  if (kind === 'reviews') {
    data = { who: str(b.who, 40), text: str(b.text, 600), stars: Math.min(5, Math.max(1, parseInt(b.stars) || 5)) };
    if (!data.who || !data.text) return reply(400, 'Add your name and a review');
  } else if (kind === 'replies') {
    data = { to: str(b.to, 40), who: admin ? 'The Kickhouse KE' : str(b.who, 40), text: str(b.text, 400) };
    if (!data.who || !data.text) return reply(400, 'Add your name and a reply');
  } else if (!admin) return reply(401, 'Sign in first');
  else if (kind === 'products') {
    id = str(b.id, 40) || id;
    data = { name: str(b.name), cat: str(b.cat), price: +b.price || 0, was: +b.was || 0, tag: str(b.tag), info: str(b.info, 600),
      sizes: str(b.sizes).split(',').map(s => s.trim()).filter(Boolean), at: +b.at || 0,
      images: (Array.isArray(b.images) ? b.images : []).slice(0, 8).map(x => ({ img: image(x?.img), color: str(x?.color, 30) })).filter(x => x.img) };
    data.img = data.images[0]?.img || '';
    if (!data.name || data.price <= 0 || !data.sizes.length) return reply(400, 'Add a name, price and sizes');
  } else if (kind === 'cats') {
    id = 'list';
    data = { names: [...new Set((Array.isArray(b.names) ? b.names : []).map(n => str(n, 40)).filter(n => n && n !== 'All'))].slice(0, 30) };
  } else if (kind === 'settings') {
    id = 'shop';
    data = { wa: str(b.wa).replace(/\D/g, '').replace(/^0/, '254'), email: str(b.email), hero: image(b.hero),
      instagram: link(b.instagram), facebook: link(b.facebook), tiktok: link(b.tiktok), x: link(b.x) };
  } else return reply(404, 'Not found');
  data.at ||= Date.now();
  await q('insert into docs values($1,$2,$3) on conflict(kind,id) do update set data=$3', [kind, id, data]);
  return reply(200);
}

export async function DELETE(req, { params }) {
  const { kind } = await params;
  if (!await isAdmin()) return reply(401, 'Sign in first');
  if (!['products', 'reviews'].includes(kind)) return reply(404, 'Not found');
  await q('delete from docs where kind=$1 and id=$2', [kind, new URL(req.url).searchParams.get('id')]);
  return reply(200);
}
