'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ksh } from '@/lib/client';

const Logo = () => <a className="logo" href="#top">THE KICK<em>HOUSE</em> KE<small>Step up your game</small></a>;

function Card({ p, add }) {
  const [size, setSize] = useState(''), [label, setLabel] = useState('Add to cart');
  const [qty, setQty] = useState('1');
  const photos = p.images?.length ? p.images : p.img ? [{ img: p.img, color: '' }] : [];
  const colors = [...new Set(photos.map(x => x.color).filter(Boolean))];
  const [color, setColor] = useState(colors.length === 1 ? colors[0] : '');
  const photo = photos.find(x => x.color === color) || photos[0];
  const viewer = useRef(null);
  const [big, setBig] = useState(0);
  const view = () => { setBig(Math.max(0, photos.indexOf(photo))); viewer.current.showModal(); };
  const shown = photos[big] || photo;
  return <><article className="card">
    {p.tag && <span className="tag">{p.tag}</span>}
    {photo ? <img src={photo.img} alt={p.name + ' ' + photo.color} loading="lazy" onClick={view} onKeyDown={e => e.key === 'Enter' && view()} tabIndex={0} role="button" style={{ cursor: 'zoom-in' }} /> : <div className="noimg" />}
    <b>{p.name}</b><small>{p.cat}. {p.info}</small>
    <span className="price">{ksh(p.price)} {p.was > p.price && <s>{ksh(p.was)}</s>}</span>
    {colors.length > 0 && <select aria-label={'Colour for ' + p.name} value={color} onChange={e => { setColor(e.target.value); setLabel('Add to cart'); }}>
      <option value="">Choose colour</option>{colors.map(c => <option key={c}>{c}</option>)}
    </select>}
    <select aria-label={'Size for ' + p.name} value={size} onChange={e => { setSize(e.target.value); setLabel('Add to cart'); }}>
      <option value="">Choose size</option>{p.sizes.map(s => <option key={s}>{s}</option>)}
    </select>
    <label>Quantity <input type="number" min="1" max="99" inputMode="numeric" value={qty} style={{ width: 72 }} onChange={e => { setQty(e.target.value); setLabel('Add to cart'); }} /></label>
    <button onClick={() => {
      const n = Number(qty);
      if (colors.length && !color) return setLabel('Choose a colour first');
      if (!size) return setLabel('Choose a size first');
      if (!Number.isInteger(n) || n < 1 || n > 99) return setLabel('Enter a quantity from 1 to 99');
      add(p.id, size, n, color); setLabel('Added to cart');
    }}>{label}</button>
  </article>
  <dialog ref={viewer} style={{ width: 'min(720px, 94vw)', maxHeight: '92vh' }} onClick={e => e.target === viewer.current && viewer.current.close()}>
    <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}><b>{p.name}</b><button onClick={() => viewer.current.close()}>Close</button></div>
    {shown && <img src={shown.img} alt={p.name + ' ' + shown.color} loading="lazy" style={{ display: 'block', width: '100%', maxHeight: '60vh', objectFit: 'contain', background: '#fff' }} />}
    {photos.length > 1 && <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '10px 0' }}>
      {photos.map((x, i) => <button key={x.img} aria-label={'Photo ' + (i + 1) + ' ' + x.color} aria-pressed={i === big} onClick={() => { setBig(i); if (x.color) { setColor(x.color); setLabel('Add to cart'); } }}
        style={{ padding: 2, flex: '0 0 auto', background: '#fff', border: i === big ? '3px solid var(--red)' : '1px solid #999' }}>
        <img src={x.img} alt="" loading="lazy" width={64} height={64} style={{ display: 'block', objectFit: 'contain' }} />
      </button>)}
    </div>}
    <p><span className="price">{ksh(p.price)}</span>{shown?.color && ` · ${shown.color}`}<br />{p.info}</p>
  </dialog></>;
}

export default function Shop({ products, reviews, replies, shop, cats, admin, user, saved }) {
  const router = useRouter(), dialog = useRef(null), account = useRef(null), saving = useRef(Promise.resolve());
  const [signup, setSignup] = useState(false), [authError, setAuthError] = useState('');
  const [menu, setMenu] = useState(false);
  const [skipped, setSkipped] = useState([]); // cart items left out of this order
  const [f, setF] = useState({ cat: 'All', q: '', min: '', max: '', size: '' });
  const [bag, setBag] = useState(null), [error, setError] = useState('');
  // A guest's cart lives in this browser; on login it is merged into the account.
  useEffect(() => {
    let guest = [];
    try { guest = JSON.parse(localStorage.getItem('bag')) || []; } catch {}
    const merged = user ? [...saved] : [];
    for (const g of guest) {
      const i = merged.findIndex(x => x.id === g.id && x.size === g.size && (x.color || '') === (g.color || ''));
      if (i < 0) merged.push(g);
      else merged[i] = { ...merged[i], qty: Math.max(merged[i].qty, g.qty) };
    }
    setBag(merged);
  }, []);
  useEffect(() => {
    if (!bag) return;
    if (!user) { try { localStorage.setItem('bag', JSON.stringify(bag)); } catch {} return; }
    saving.current = saving.current.then(() => api('account', { items: bag }, 'PUT'))
      .then(() => { try { localStorage.removeItem('bag'); } catch {} })
      .catch(x => setError(x.message));
  }, [bag]);

  async function authenticate(e) {
    e.preventDefault();
    try { await api('account', { ...Object.fromEntries(new FormData(e.target)), action: signup ? 'signup' : 'login' }); window.location.reload(); }
    catch (x) { setAuthError(x.message); }
  }
  async function logout() {
    await saving.current;
    try { await api('account', { action: 'logout' }); localStorage.removeItem('bag'); } catch {}
    window.location.reload();
  }

  const set = (k, v) => setF({ ...f, [k]: v });
  const add = (id, size, qty, color) => setBag(b => {
    const hit = (b || []).find(x => x.id === id && x.size === size && (x.color || '') === color);
    return hit ? b.map(x => x === hit ? { ...x, qty: Math.min(99, x.qty + qty) } : x) : [...(b || []), { id, size, qty, color }];
  });
  const lines = (bag || []).map(b => ({ ...b, p: products.find(p => p.id === b.id) })).filter(b => b.p);
  const keyOf = b => b.id + '|' + b.size + '|' + (b.color || '');
  const colorText = b => b.color ? `, colour ${b.color}` : '';
  const photoOf = b => b.p.images?.find(x => x.color === b.color)?.img || b.p.img;
  const chosen = lines.filter(b => !skipped.includes(keyOf(b)));
  const total = chosen.reduce((t, b) => t + b.p.price * b.qty, 0);
  const message = `Hi Kick House Ke,${user ? ` My name is ${user.name}.` : ''} I'd like to order:\n` + chosen.map(b => `• ${b.p.name} (${b.p.cat}), size ${b.size}${colorText(b)}, qty ${b.qty}, ${ksh(b.p.price * b.qty)}`).join('\n') + `\nTotal: ${ksh(total)}\nMy delivery location: `;
  const shown = products.filter(p => (f.cat === 'All' || p.cat === f.cat) && p.name.toLowerCase().includes(f.q.toLowerCase()) && p.price >= +f.min && p.price <= (+f.max || Infinity) && (!f.size || p.sizes.includes(f.size)));
  const offers = products.filter(p => p.tag === 'On Offer' || p.was > p.price);
  const off = Math.max(0, ...products.filter(p => p.was > p.price).map(p => Math.round(100 - p.price / p.was * 100)));
  const sizes = [...new Set(products.flatMap(p => p.sizes))].sort((a, b) => a - b);
  const grid = (items, empty) => <div className="grid">{items.length ? items.map(p => <Card key={p.id} p={p} add={add} />) : <p>{empty}</p>}</div>;
  const pick = cat => { set('cat', cat); document.getElementById('shop').scrollIntoView(); };

  async function send(e, path, extra) {
    e.preventDefault();
    const form = e.target;
    try { await api(path, { ...Object.fromEntries(new FormData(form)), ...extra }); form.reset(); setError(''); router.refresh(); }
    catch (x) { setError(x.message); }
  }

  return <>
    <div className="bar"><span>Online shoe store in Nairobi</span><span>Order and check out on WhatsApp</span></div>
    <header onKeyDown={e => e.key === 'Escape' && setMenu(false)}>
      <button className="menu-btn" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}>☰</button>
      <Logo />
      {menu && <div className="backdrop" onClick={() => setMenu(false)} />}
      <nav className={menu ? 'open' : ''} onClick={e => e.target.closest('a') && setMenu(false)}>
      <button className="menu-close" aria-label="Close menu" onClick={() => setMenu(false)}>✕</button>{[['top', 'Home'], ['shop', 'Shop'], ['categories', 'Categories'], ['offers', 'Sale'], ['reviews', 'Reviews'], ['contact', 'Contact Us']].map(([id, t]) => <a key={id} href={'#' + id}>{t}</a>)}</nav>
      <input type="search" placeholder="Search shoes" aria-label="Search shoes" value={f.q} onChange={e => set('q', e.target.value)} onKeyDown={e => e.key === 'Enter' && document.getElementById('shop').scrollIntoView()} />
      {user ? <button onClick={logout}>Log out</button> : <button onClick={() => account.current.showModal()}>Log in</button>}
      <button className="red" onClick={() => dialog.current.showModal()}>Cart ({lines.reduce((t, b) => t + b.qty, 0)})</button></header>
    <main>
      <section className="hero" id="top"><div><p className="hot">New arrivals</p><h1>Step up<br />your style</h1><p>Sneakers, boots, official shoes and more. Iconic style, delivered from our online store in Nairobi.</p><a className="btn red" href="#shop">Shop now</a> <a className="btn ghost" href="#categories">Explore collection</a></div>
        <div className="shot"><img src={shop.hero || '/hero.jpg'} alt="Red and black Jordan 1" /></div>{off > 0 && <div className="badge">Up to<b>{off}%</b>off</div>}</section>
      <div className="perks">{[['Shop online', 'Order from your phone'], ['All shoe types', 'Sneakers to official shoes'], ['Easy checkout', 'Your order goes to WhatsApp'], ['Customer reviews', 'Read and share feedback']].map(([a, b]) => <div key={a}><b>{a}</b>{b}</div>)}</div>
      <section id="categories"><h2>Shop by category</h2><div className="tiles">{cats.map(c => { const p = products.find(p => p.cat === c && p.img); return <button key={c} onClick={() => pick(c)}>{c}<small>Shop now</small>{p && <img src={p.img} alt="" />}</button>; })}</div></section>
      <section><h2>Featured shoes</h2>{grid(products.slice(0, 6), 'New stock is coming soon.')}</section>
      <div className="promos"><a className="dark" href="#offers"><small className="hot">Limited time offers</small><b>Shoes on sale</b>Shop the sale</a><a href="#shop"><small className="hot">Fresh stock</small><b>New drops</b>Explore now</a></div>
      <section id="offers"><h2>Offers</h2>{grid(offers, 'No offers right now. Check back soon.')}</section>
      <section id="shop"><h2>All shoes</h2>
        <div className="row">{['All', ...cats].map(c => <button key={c} aria-pressed={c === f.cat} onClick={() => set('cat', c)}>{c}</button>)}</div>
        <div className="row">{[['q', 'Search by name', 'search'], ['min', 'Min KSh', 'number'], ['max', 'Max KSh', 'number']].map(([k, t, type]) => <input key={k} type={type} placeholder={t} aria-label={t} value={f[k]} onChange={e => set(k, e.target.value)} />)}
          <select aria-label="Shoe size" value={f.size} onChange={e => set('size', e.target.value)}><option value="">All sizes</option>{sizes.map(s => <option key={s}>{s}</option>)}</select></div>
        {grid(shown, products.length ? 'No shoes match. Try clearing a filter.' : 'New stock is coming soon.')}</section>
      <section id="reviews"><h2>Reviews</h2>{error && <p role="alert" className="hot">{error}</p>}
        <form onSubmit={e => send(e, 'reviews')}><input name="who" placeholder="Your name" required maxLength={40} /><select name="stars" aria-label="Rating">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select><textarea name="text" placeholder="How were your shoes?" required maxLength={600} /><button className="red">Post review</button></form>
        {!reviews.length && <p>No reviews yet. Be the first to post one.</p>}
        {reviews.map(r => <div className="rev" key={r.id}><b>{r.who}</b> <span style={{ color: 'var(--red)' }}>{'★'.repeat(r.stars)}</span><div>{r.text}</div>
          {replies.filter(x => x.to === r.id).reverse().map(x => <div className="reply" key={x.id}><b>{x.who}</b><div>{x.text}</div></div>)}
          <form onSubmit={e => send(e, 'replies', { to: r.id })} style={{ margin: '10px 0 0' }}>{!admin && <input name="who" placeholder="Your name" required maxLength={40} />}<input name="text" placeholder="Write a reply" required maxLength={400} /><div className="row"><button>Reply</button>
            {admin && <button type="button" onClick={async () => { if (confirm('Delete this review?')) { await api('reviews?id=' + r.id, null, 'DELETE'); router.refresh(); } }}>Delete review</button>}</div></form></div>)}
      </section>
    </main>
    <section id="contact"><h2>Contact Us</h2><p>Questions about a size or an order? Reach us here.</p><div className="row">{[['wa', 'WhatsApp', 'https://wa.me/'], ['email', 'Email', 'mailto:'], ['instagram', 'Instagram', ''], ['facebook', 'Facebook', ''], ['tiktok', 'TikTok', ''], ['x', 'X', '']].map(([k, t, pre]) => shop[k] ? <a key={k} className="btn red" href={pre + shop[k]} target="_blank" rel="noopener">{t}</a> : <button key={k} disabled>{t} coming soon</button>)}</div></section>
    <div className="loop"><div><h2>Stay in the <em>loop</em></h2>Ask us about new stock and offers.</div>{shop.wa && <a className="btn red" href={'https://wa.me/' + shop.wa}>Chat on WhatsApp</a>}</div>
    <footer><div><Logo /><p>Online shoe store based in Nairobi, Kenya.</p></div><div><b>Shop</b><a href="#shop">All shoes</a><a href="#categories">Categories</a><a href="#offers">Sale</a></div><div><b>Help</b><a href="#reviews">Reviews</a>{shop.wa && <a href={'https://wa.me/' + shop.wa}>WhatsApp us</a>}</div></footer>
    <dialog ref={account}><h2>{signup ? 'Sign up' : 'Log in'}</h2>
      <form onSubmit={authenticate}>{signup && <input name="name" placeholder="Your name" autoComplete="name" required maxLength={40} />}
        <input name="email" type="email" placeholder="Email" autoComplete="email" required />
        <input name="password" type="password" placeholder={signup ? 'Password (8 or more characters)' : 'Password'} autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} required />
        <button className="red">{signup ? 'Create account' : 'Log in'}</button></form>
      <p role="alert">{authError}</p>
      <div className="row"><button onClick={() => { setSignup(!signup); setAuthError(''); }}>{signup ? 'I have an account' : 'Create an account'}</button><button onClick={() => account.current.close()}>Close</button></div></dialog>
    <style>{`.item{display:grid;grid-template-columns:auto 64px 1fr auto;gap:10px;align-items:center;margin-bottom:12px}.item input{width:20px;height:20px;accent-color:var(--red)}.item img,.thumb{width:64px;height:64px;object-fit:contain;background:#fff;border:1px solid var(--line)}.item button{padding:6px 8px}`}</style>
    <dialog ref={dialog}><h2>Your cart</h2>
      {user ? <p>Saved to {user.name}’s account.</p> : <p>Log in or sign up to keep this cart on your other devices.</p>}
      {error && <p role="alert">{error}</p>}
      {!lines.length && <p>Your cart is empty.</p>}
      {lines.map(b => <div className="row" key={keyOf(b)} style={{ flexWrap: 'nowrap' }}>
        <input type="checkbox" aria-label={'Check out ' + b.p.name + ', size ' + b.size} checked={!skipped.includes(keyOf(b))}
          onChange={e => setSkipped(e.target.checked ? skipped.filter(k => k !== keyOf(b)) : [...skipped, keyOf(b)])} />
        {photoOf(b) && <img src={photoOf(b)} alt={b.p.name} width={64} height={64} style={{ objectFit: 'contain', background: '#fff', flexShrink: 0 }} />}
        <span style={{ flex: 1 }}>{b.p.name}<br />Size {b.size}{colorText(b)} × {b.qty}<br /><b>{ksh(b.p.price * b.qty)}</b></span>
        <button onClick={() => setBag(bag.filter(x => keyOf(x) !== keyOf(b)))}>Remove</button>
      </div>)}
      {lines.length > 0 && <p className="price">Total for {chosen.length} of {lines.length} selected: {ksh(total)}</p>}
      {lines.length > 0 && !chosen.length && <p>Tick at least one item to check out.</p>}
      {chosen.length > 0 && !shop.wa && <p>Checkout opens once the shop adds its WhatsApp number.</p>}
      <div className="row">
        {chosen.length > 0 && shop.wa && <a className="btn red" target="_blank" rel="noopener" href={`https://wa.me/${shop.wa}?text=${encodeURIComponent(message)}`}>Check out on WhatsApp</a>}
        <button onClick={() => dialog.current.close()}>Close</button>
      </div>
    </dialog>
  </>;
}