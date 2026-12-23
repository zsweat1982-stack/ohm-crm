import { $, api, el, picker, fail, phone, contact, ago } from './common.js';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const target = Number(new URLSearchParams(location.search).get('job'));
let cfg, me, reg, signup = true, scrolled = false;

const show = id => { for (const s of ['install', 'auth', 'home', 'settings']) $(s).hidden = s !== id; $('settingsBtn').hidden = id !== 'home'; };
function prefs(slot, p = { trades: [], zip: '', radius: 25 }) {
  const id = slot.id;
  slot.replaceChildren(
    el('fieldset', {}, el('legend', { textContent: 'Your trades' }), el('div', { className: 'pick' }, ...picker('checkbox', 'trades', cfg.trades, p.trades))),
    el('label', { className: 'f', htmlFor: id + 'zip', textContent: 'Your zip code' }), el('input', { id: id + 'zip', inputMode: 'numeric', maxLength: 5, value: p.zip }),
    el('label', { className: 'f', htmlFor: id + 'rad', textContent: 'How far will you go?' }), el('select', { id: id + 'rad' }, ...cfg.radii.map(r => el('option', { value: r, textContent: `${r} miles`, selected: r === p.radius }))));
}
const readPrefs = slot => ({ trades: [...slot.querySelectorAll('[name=trades]:checked')].map(i => i.value), zip: $(slot.id + 'zip').value, radius: Number($(slot.id + 'rad').value) });

function card(j) {
  const c = el('article', { className: 'card job' + (j.id === target ? ' target' : '') },
    el('div', { className: 'meta' }, el('span', { textContent: `${j.place} ${j.zip}, ${j.miles} mi` }), el('span', { textContent: ago(j.created) })),
    el('h2', { textContent: j.trade }), j.photo && el('img', { src: j.photo, alt: 'Photo from the customer', loading: 'lazy' }), el('p', { textContent: j.details }));
  if (j.mine) c.append(el('div', { className: 'mute', textContent: `You responded. ${j.name}, ${phone(j.phone)}${j.status === 'closed' ? '. The customer closed this job.' : ''}` }), contact(j.phone));
  else {
    const b = el('button', { className: 'btn', textContent: "I'm available" });
    b.onclick = async () => {
      b.disabled = true; fail($('homeErr'));
      try { c.replaceWith(card(await api(`/pro/jobs/${j.id}/respond`, {}))); } catch (e) { await loadJobs(); fail($('homeErr'), e); $('homeErr').scrollIntoView({ block: 'center' }); }
    };
    c.append(b, el('div', { className: 'mute', textContent: `${j.spotsLeft} of ${cfg.max} spots left. You'll get their number when you respond.` }));
  }
  return c;
}
async function loadJobs() {
  try {
    const jobs = await api('/pro/jobs');
    $('jobs').replaceChildren(...(jobs.length ? jobs.map(card) : [el('div', { className: 'card' }, el('p', { textContent: 'No open jobs right now. New ones in your area will show up here.' }))]));
    fail($('homeErr'));
    if (target && !scrolled) {
      scrolled = true;
      const t = document.querySelector('.target');
      if (t) t.scrollIntoView({ block: 'center' }); else fail($('homeErr'), new Error('That job is no longer open.'));
    }
  } catch (e) { if (e.status === 401) { me = null; showAuth(); } else fail($('homeErr'), e); }
}
const keyBytes = k => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function subscribe() {
  await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(cfg.vapidKey) });
  await api('/pro/subscribe', sub.toJSON());
}
async function alertState() {
  $('alertCard').hidden = false; $('alertBtn').hidden = false;
  if (!canPush) { $('alertBtn').hidden = true; $('alertText').textContent = ios ? 'To get alerts, add this app to your Home Screen from Safari and open it from there.' : 'This browser does not support alerts.'; }
  else if (Notification.permission === 'denied') { $('alertBtn').hidden = true; $('alertText').textContent = 'Alerts are blocked. Turn them on for Lead Alerts in your phone settings, under Notifications.'; }
  else if (Notification.permission === 'granted') { try { await subscribe(); $('alertCard').hidden = true; } catch (e) { $('alertText').textContent = 'Alerts did not turn on. ' + e.message; } }
}
$('alertBtn').onclick = async () => {
  $('alertBtn').disabled = true;
  try { await Notification.requestPermission(); await alertState(); } finally { $('alertBtn').disabled = false; }
};
async function home() { me = await api('/pro/me'); show('home'); alertState(); await loadJobs(); }
function showAuth() {
  show('auth'); $('signupA').hidden = $('signupB').hidden = !signup; $('inviteBox').hidden = !cfg.invite;
  $('authTitle').textContent = signup ? 'Get alerts for jobs near you' : 'Log in';
  $('authBtn').textContent = signup ? 'Sign up' : 'Log in'; $('swap').textContent = signup ? 'Already signed up? Log in' : 'New here? Sign up';
}
$('swap').onclick = () => { signup = !signup; fail($('authErr')); showAuth(); };
$('skip').onclick = showAuth;
$('authForm').onsubmit = async e => {
  e.preventDefault(); $('authBtn').disabled = true; fail($('authErr'));
  const base = { phone: $('phone').value, pin: $('pin').value };
  try {
    await (signup ? api('/pro/signup', { ...base, business: $('business').value, invite: $('invite').value, ...readPrefs($('prefsSlot')) }) : api('/pro/login', base));
    $('pin').value = ''; await home();
  } catch (x) { fail($('authErr'), x); } finally { $('authBtn').disabled = false; }
};
$('settingsBtn').onclick = () => { prefs($('prefsSlot2'), me); $('prefsMsg').textContent = $('testMsg').textContent = ''; show('settings'); };
$('back').onclick = () => { show('home'); loadJobs(); };
$('prefsForm').onsubmit = async e => {
  e.preventDefault();
  try { await api('/pro/me', readPrefs($('prefsSlot2')), 'PUT'); me = await api('/pro/me'); $('prefsMsg').textContent = 'Saved.'; } catch (x) { $('prefsMsg').textContent = x.message; }
};
$('testBtn').onclick = async () => {
  $('testMsg').textContent = 'Sending…';
  try { await api('/pro/test-alert', {}); $('testMsg').textContent = 'Sent. It should show up in a few seconds.'; } catch (x) { $('testMsg').textContent = x.message; }
};
$('logout').onclick = async () => {
  try {
    const sub = await reg?.pushManager?.getSubscription();
    await api('/pro/logout', { endpoint: sub?.endpoint }); await sub?.unsubscribe();
    me = null; signup = false; showAuth();
  } catch (x) { $('testMsg').textContent = x.message; }
};
const refresh = () => { if (!document.hidden && me && !$('home').hidden) loadJobs(); };
setInterval(refresh, 20000); document.addEventListener('visibilitychange', refresh);
(async () => {
  try {
    if ('serviceWorker' in navigator) reg = await navigator.serviceWorker.register('/sw.js').catch(() => null);
    cfg = await api('/config'); prefs($('prefsSlot'));
    try { await home(); } catch (e) { if (e.status !== 401) throw e; if (ios && !installed) show('install'); else showAuth(); }
  } catch (e) { show('home'); fail($('homeErr'), e); }
})();
