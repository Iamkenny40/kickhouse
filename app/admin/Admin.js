'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ksh, CATS } from '@/lib/client';

async function upload(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = bmp.width * k; c.height = bmp.height * k;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  return (await api('images', await new Promise(r => c.toBlob(r, 'image/jpeg', .85)))).url;
}

export default function Admin({ admin, products, shop }) {
  const router = useRouter();
  const [edit, setEdit] = useState(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const run = work => async e => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try { await work(Object.fromEntries(new FormData(form)), form); router.refresh(); }
    catch (x) { setNote(x.message); }
    setBusy(false);
  };
  if (!admin) return <section><h2>Owner sign in</h2><form onSubmit={run(d => api('login', d))}><input name="password" type="password" placeholder="Password" required /><button className="red" disabled={busy}>Sign in</button></form><p role="status">{note}</p></section>;
  return <section><h2>Admin dashboard</h2><p><a href="/" style={{ color: 'inherit' }}>Back to the shop</a></p><p role="status" className="hot">{note}</p>
    <form onSubmit={run(async d => { await api('settings', { ...d, hero: d.hero.size ? await upload(d.hero) : shop.hero }); setNote('Settings saved.'); })}>
      <input name="wa" defaultValue={shop.wa} placeholder="WhatsApp number, e.g. 2547XXXXXXXX" inputMode="numeric" />
      {[['email', 'Shop email'], ['instagram', 'Instagram link'], ['facebook', 'Facebook link'], ['tiktok', 'TikTok link'], ['x', 'X link']].map(([k, t]) => <input key={k} name={k} defaultValue={shop[k]} placeholder={t} />)}
      <label>Home page photo <input type="file" name="hero" accept="image/*" /></label><button disabled={busy}>Save shop settings</button></form>
    <form key={edit?.id || 'new'} onSubmit={run(async (d, form) => { await api('products', { ...d, id: edit?.id, at: edit?.at, img: d.pic.size ? await upload(d.pic) : edit?.img }); form.reset(); setEdit(null); setNote('Shoe saved.'); })}>
      <h2>{edit ? 'Edit shoe' : 'Add a shoe'}</h2>
      <input name="name" placeholder="Shoe name" defaultValue={edit?.name} required />
      <select name="cat" aria-label="Category" defaultValue={edit?.cat}>{CATS.map(c => <option key={c}>{c}</option>)}</select>
      <input name="price" type="number" min="1" placeholder="Price in KSh" defaultValue={edit?.price} required />
      <input name="was" type="number" min="1" placeholder="Old price, if on offer (optional)" defaultValue={edit?.was || ''} />
      <input name="sizes" placeholder="Sizes, e.g. 39, 40, 41" defaultValue={edit?.sizes.join(', ')} required />
      <select name="tag" aria-label="Sticker" defaultValue={edit?.tag}>{['', 'On Offer', 'Limited Stock', 'Popular', 'Best Selling', 'New Arrival'].map(t => <option key={t} value={t}>{t || 'No sticker'}</option>)}</select>
      <textarea name="info" placeholder="Details: colour, material, condition" defaultValue={edit?.info} />
      <label>Picture <input type="file" name="pic" accept="image/*" /></label>
      <button className="red" disabled={busy}>Save shoe</button>{edit && <button type="button" onClick={() => setEdit(null)}>Cancel edit</button>}</form>
    {products.map(p => <div className="row" key={p.id}><span>{p.name}, {ksh(p.price)}</span><button onClick={() => setEdit(p)}>Edit</button><button onClick={async () => { if (confirm('Delete ' + p.name + '?')) { try { await api('products?id=' + p.id, null, 'DELETE'); router.refresh(); } catch (x) { setNote(x.message); } } }}>Remove</button></div>)}
  </section>;
}
