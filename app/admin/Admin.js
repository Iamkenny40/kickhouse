'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ksh } from '@/lib/client';

async function upload(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = bmp.width * k; c.height = bmp.height * k;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  return (await api('images', await new Promise(r => c.toBlob(r, 'image/jpeg', .85)))).url;
}

export default function Admin({ admin, products, shop, cats }) {
  const router = useRouter();
  const [edit, setEdit] = useState(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState([]);
  const open = p => { setEdit(p); setPhotos(p?.images?.length ? p.images : p?.img ? [{ img: p.img, color: '' }] : []); };
  const change = (i, color) => setPhotos(list => list.map((x, n) => n === i ? { ...x, color } : x));
  const saveCats = async names => { await api('cats', { names }); router.refresh(); };
  const run = work => async e => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try { await work(Object.fromEntries(new FormData(form)), form); router.refresh(); }
    catch (x) { setNote(x.message); }
    setBusy(false);
  };
  async function uploadAll() {
    const done = [];
    for (const x of photos) done.push({ color: x.color, img: x.file ? await upload(x.file) : x.img });
    return done;
  }
  if (!admin) return <section><h2>Owner sign in</h2><form onSubmit={run(d => api('login', d))}><input name="password" type="password" placeholder="Password" required /><button className="red" disabled={busy}>Sign in</button></form><p role="status">{note}</p></section>;
  return <section><h2>Admin dashboard</h2><p><a href="/" style={{ color: 'inherit' }}>Back to the shop</a></p><p role="status" className="hot">{note}</p>
    <form onSubmit={run(async d => { await api('settings', { ...d, hero: d.hero.size ? await upload(d.hero) : shop.hero }); setNote('Settings saved.'); })}>
      <input name="wa" defaultValue={shop.wa} placeholder="WhatsApp number, e.g. 2547XXXXXXXX" inputMode="numeric" />
      {[['email', 'Shop email'], ['instagram', 'Instagram link'], ['facebook', 'Facebook link'], ['tiktok', 'TikTok link'], ['x', 'X link']].map(([k, t]) => <input key={k} name={k} defaultValue={shop[k]} placeholder={t} />)}
      <label>Home page photo <input type="file" name="hero" accept="image/*" /></label><button disabled={busy}>Save shop settings</button></form>
    <form onSubmit={run(async (d, form) => { await saveCats([...cats, d.name]); form.reset(); setNote('Collection added.'); })}>
      <h2>Collections</h2>
      {cats.map(c => <div className="row" key={c}><span>{c}</span><button type="button" disabled={busy} onClick={async () => {
        const n = products.filter(p => p.cat === c).length;
        if (!confirm(`Delete ${c}? ${n} shoe(s) in it will stay in the shop under All.`)) return;
        try { await saveCats(cats.filter(x => x !== c)); } catch (x) { setNote(x.message); }
      }}>Delete</button></div>)}
      <input name="name" placeholder="New collection name" maxLength={40} required />
      <button disabled={busy}>Add collection</button></form>
    <form key={edit?.id || 'new'} onSubmit={run(async (d, form) => { await api('products', { ...d, id: edit?.id, at: edit?.at, images: await uploadAll() }); form.reset(); open(null); setNote('Shoe saved.'); })}>
      <h2>{edit ? 'Edit shoe' : 'Add a shoe'}</h2>
      <input name="name" placeholder="Shoe name" defaultValue={edit?.name} required />
      <select name="cat" aria-label="Category" defaultValue={edit?.cat}>{[...new Set([...cats, ...(edit ? [edit.cat] : [])])].map(c => <option key={c}>{c}</option>)}</select>
      <input name="price" type="number" min="1" placeholder="Price in KSh" defaultValue={edit?.price} required />
      <input name="was" type="number" min="1" placeholder="Old price, if on offer (optional)" defaultValue={edit?.was || ''} />
      <input name="sizes" placeholder="Sizes, e.g. 39, 40, 41" defaultValue={edit?.sizes.join(', ')} required />
      <select name="tag" aria-label="Sticker" defaultValue={edit?.tag}>{['', 'On Offer', 'Limited Stock', 'Popular', 'Best Selling', 'New Arrival'].map(t => <option key={t} value={t}>{t || 'No sticker'}</option>)}</select>
      <textarea name="info" placeholder="Details: colour, material, condition" defaultValue={edit?.info} />
      <label>Photos (up to 8) <input type="file" accept="image/*" multiple onChange={e => {
        const added = [...e.target.files].map(file => ({ file, img: URL.createObjectURL(file), color: '' }));
        setPhotos(list => [...list, ...added].slice(0, 8));
        e.target.value = '';
      }} /></label>
      {photos.map((x, i) => <div className="row" key={x.img}>
        <img src={x.img} alt="" width={56} height={56} style={{ objectFit: 'contain', background: '#fff' }} />
        <input list="colors" aria-label={'Colour of photo ' + (i + 1)} placeholder="Colour" maxLength={30} value={x.color} onChange={e => change(i, e.target.value)} />
        <button type="button" onClick={() => setPhotos(list => list.filter((_, n) => n !== i))}>Remove photo</button>
      </div>)}
      <datalist id="colors">{['Black', 'White', 'Red', 'Blue', 'Brown', 'Grey', 'Green', 'Beige', 'Pink', 'Yellow'].map(c => <option key={c} value={c} />)}</datalist>
      <button className="red" disabled={busy}>Save shoe</button>{edit && <button type="button" onClick={() => open(null)}>Cancel edit</button>}</form>
    {products.map(p => <div className="row" key={p.id}><span>{p.name}, {ksh(p.price)}</span><button onClick={() => open(p)}>Edit</button><button onClick={async () => { if (confirm('Delete ' + p.name + '?')) { try { await api('products?id=' + p.id, null, 'DELETE'); router.refresh(); } catch (x) { setNote(x.message); } } }}>Remove</button></div>)}
  </section>;
}
