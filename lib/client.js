export async function api(path, body, method = 'POST') {
  const res = await fetch('/api/' + path, { method, body: body instanceof Blob ? body : body && JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'That did not save. Try again.');
  return out;
}
export const ksh = n => 'KSh ' + Number(n).toLocaleString('en-KE');
export const CATS = ['Sneakers', 'Boots', 'Sports shoes', 'Official shoes', 'Loafers', 'Sandals', 'Heels', 'Kids'];
