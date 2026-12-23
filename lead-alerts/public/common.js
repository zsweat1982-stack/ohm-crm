export const $ = id => document.getElementById(id);
export async function api(path, body, method = body ? 'POST' : 'GET') {
  let r;
  try { r = await fetch('/api' + path, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('No connection. Check your signal and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
// Builds elements with textContent only, so nothing a customer types can run as code.
export function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
}
export const picker = (type, name, options, chosen = []) => Object.entries(options).map(([value, text]) =>
  el('label', {}, el('input', { type, name, value, checked: chosen.includes(value) }), el('span', { textContent: text })));
export const fail = (node, e) => { node.textContent = e?.message || ''; node.hidden = !e; };
export const phone = p => `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}`;
export function ago(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} hr ago` : `${Math.floor(m / 1440)}d ago`;
}
export const contact = p => el('div', { className: 'row' },
  el('a', { className: 'btn', href: `tel:+1${p}`, textContent: 'Call' }), el('a', { className: 'btn alt', href: `sms:+1${p}`, textContent: 'Text' }));
