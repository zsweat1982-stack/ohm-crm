// Lead Alerts: customers post a job, nearby businesses in that trade get a push and respond.
import express from 'express';
import * as webpush from 'web-push';
import zipcodes from 'zipcodes';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const TRADES = { painting: 'Painting', drywall: 'Drywall repair', lawn: 'Lawn care' };
export const MAX_RESPONDERS = 3;
const JOB_DAYS = 7;
const RADII = [5, 10, 25, 50];

// Only real browser push services. Without this, a signup could point our server at any URL.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const token = (n = 24) => randomBytes(n).toString('base64url');
const sha = s => createHash('sha256').update(s).digest('hex');
const clean = (s, max) => String(s ?? '').trim().slice(0, max);
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });

function phoneOf(v) {
  let d = String(v ?? '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  if (!/^[2-9]\d{9}$/.test(d)) throw bad('Enter a 10-digit phone number.');
  return d;
}
function zipOf(v) {
  const z = clean(v, 5);
  if (!/^\d{5}$/.test(z) || !zipcodes.lookup(z)) throw bad('Enter a valid 5-digit US zip code.');
  return z;
}
function tradesOf(v) {
  const list = [...new Set(Array.isArray(v) ? v : [])].filter(t => Object.hasOwn(TRADES, t));
  if (!list.length) throw bad('Choose at least one trade.');
  return list;
}
const radiusOf = v => { if (!RADII.includes(Number(v))) throw bad('Choose a distance.'); return Number(v); };
const hashPin = (pin, salt) => scryptSync(pin, salt, 32).toString('hex');

export function createApp({ dataDir, inviteCode = '', vapid, contact = 'https://example.com', send, limits = true }) {
  const photoDir = join(dataDir, 'photos');
  mkdirSync(photoDir, { recursive: true });
  const db = new DatabaseSync(join(dataDir, 'leads.db'));
  db.exec(`
    PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS pros (id INTEGER PRIMARY KEY, business TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
      pin_hash TEXT NOT NULL, salt TEXT NOT NULL, trades TEXT NOT NULL, zip TEXT NOT NULL, radius INTEGER NOT NULL,
      created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, pro_id INTEGER NOT NULL REFERENCES pros(id) ON DELETE CASCADE);
    CREATE TABLE IF NOT EXISTS subs (endpoint TEXT PRIMARY KEY, pro_id INTEGER NOT NULL REFERENCES pros(id) ON DELETE CASCADE, sub TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, trade TEXT NOT NULL, details TEXT NOT NULL,
      zip TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, photo TEXT, status TEXT NOT NULL DEFAULT 'open', created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS responses (job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      pro_id INTEGER NOT NULL REFERENCES pros(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY (job_id, pro_id));
  `);

  if (!vapid) {
    const f = join(dataDir, 'vapid.json');
    if (!existsSync(f)) writeFileSync(f, JSON.stringify(webpush.generateVAPIDKeys()), { mode: 0o600 });
    vapid = JSON.parse(readFileSync(f, 'utf8'));
  }
  send ??= (sub, payload) => webpush.sendNotification(sub, payload, {
    TTL: 3600, urgency: 'high', timeout: 10000,
    vapidDetails: { subject: contact, publicKey: vapid.publicKey, privateKey: vapid.privateKey },
  });

  const app = express();
  app.locals.db = db;
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'",
    });
    if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '4mb' }));

  // In-memory limiter: enough for one small server.
  const hits = new Map();
  const limit = (name, max, minutes) => (req, _res, next) => {
    if (!limits) return next();
    const now = Date.now(), key = name + req.ip;
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    let h = hits.get(key);
    if (!h || h.until < now) hits.set(key, h = { n: 0, until: now + minutes * 60000 });
    next(++h.n > max ? bad('Too many tries. Please wait a few minutes.', 429) : undefined);
  };

  const cookie = req => /(?:^|;\s*)la_session=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const auth = (req, _res, next) => {
    const c = cookie(req);
    req.pro = c && db.prepare('SELECT p.* FROM sessions s JOIN pros p ON p.id = s.pro_id WHERE s.hash = ?').get(sha(c));
    next(req.pro ? undefined : bad('Please log in.', 401));
  };
  const login = (req, res, id) => {
    const t = token();
    db.prepare('INSERT INTO sessions VALUES (?, ?)').run(sha(t), id);
    res.cookie('la_session', t, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 180 * 864e5, path: '/' });
  };
  const publicPro = p => ({ business: p.business, phone: p.phone, trades: JSON.parse(p.trades), zip: p.zip, radius: p.radius });
  const place = z => { const p = zipcodes.lookup(z); return `${p.city}, ${p.state}`; };
  const miles = (a, b) => (a === b ? 0 : zipcodes.distance(a, b) ?? Infinity);
  const matches = (pro, job) => JSON.parse(pro.trades).includes(job.trade) && miles(pro.zip, job.zip) <= pro.radius;
  const responders = id => db.prepare('SELECT COUNT(*) n FROM responses WHERE job_id = ?').get(id).n;

  async function pushTo(proId, msg) {
    const subs = db.prepare('SELECT * FROM subs WHERE pro_id = ?').all(proId);
    const out = await Promise.all(subs.map(async s => {
      try { await send(JSON.parse(s.sub), JSON.stringify(msg)); return true; } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) db.prepare('DELETE FROM subs WHERE endpoint = ?').run(s.endpoint);
        else console.error('[push] failed', e.statusCode || e.message);
        return false;
      }
    }));
    return out.filter(Boolean).length;
  }

  // What a business may see. The customer's name and phone appear only after it responds.
  function jobFor(pro, j) {
    const mine = !!db.prepare('SELECT 1 FROM responses WHERE job_id = ? AND pro_id = ?').get(j.id, pro.id);
    const count = responders(j.id);
    return {
      id: j.id, trade: TRADES[j.trade], details: j.details, zip: j.zip, place: place(j.zip), miles: miles(pro.zip, j.zip),
      photo: j.photo && `/photos/${j.photo}`, created: j.created, mine, spotsLeft: Math.max(0, MAX_RESPONDERS - count), status: j.status,
      ...(mine && { name: j.name, phone: j.phone }),
    };
  }

  app.get('/healthz', (_q, r) => r.send('ok'));
  app.get('/api/config', (_q, r) => r.json({ trades: TRADES, radii: RADII, max: MAX_RESPONDERS, vapidKey: vapid.publicKey, invite: !!inviteCode }));

  // ---- customer ----
  app.post('/api/jobs', limit('job', 5, 60), (req, res) => {
    const b = req.body || {};
    if (!Object.hasOwn(TRADES, b.trade)) throw bad('Choose what you need done.');
    const details = clean(b.details, 1000), name = clean(b.name, 60);
    if (details.length < 5) throw bad('Add a few words about the job.');
    if (!name) throw bad('Enter your first name.');
    if (b.consent !== true) throw bad('Please agree to share your number with businesses that respond.');
    const zip = zipOf(b.zip), phone = phoneOf(b.phone);
    let photo = null;
    if (b.photo) {
      const buf = Buffer.from(String(b.photo).replace(/^data:image\/jpeg;base64,/, ''), 'base64');
      if (buf.length > 3e6 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) throw bad('That photo could not be used. Try another one.');
      photo = `${token(16)}.jpg`;
      writeFileSync(join(photoDir, photo), buf);
    }
    const t = token(), created = Date.now();
    const id = Number(db.prepare('INSERT INTO jobs (token, trade, details, zip, name, phone, photo, created) VALUES (?,?,?,?,?,?,?,?)')
      .run(t, b.trade, details, zip, name, phone, photo, created).lastInsertRowid);
    const pros = db.prepare('SELECT * FROM pros').all().filter(p => matches(p, { trade: b.trade, zip }));
    res.status(201).json({ token: t });
    for (const p of pros) {
      pushTo(p.id, { title: `${TRADES[b.trade]} in ${place(zip)}`, body: details.slice(0, 120), url: `/pro?job=${id}`, tag: `job-${id}` })
        .catch(e => console.error('[push]', e.message));
    }
  });

  const byToken = req => {
    const j = db.prepare('SELECT * FROM jobs WHERE token = ?').get(req.params.token);
    if (!j) throw bad('We could not find that job.', 404);
    return j;
  };
  app.get('/api/jobs/:token', (req, res) => {
    const j = byToken(req);
    res.json({
      trade: TRADES[j.trade], details: j.details, place: place(j.zip), status: j.status, max: MAX_RESPONDERS,
      responses: db.prepare('SELECT p.business, p.phone, r.created FROM responses r JOIN pros p ON p.id = r.pro_id WHERE r.job_id = ? ORDER BY r.created').all(j.id),
    });
  });
  app.post('/api/jobs/:token/close', (req, res) => {
    db.prepare("UPDATE jobs SET status = 'closed' WHERE id = ?").run(byToken(req).id);
    res.json({ ok: true });
  });

  // ---- business ----
  app.post('/api/pro/signup', limit('signup', 10, 60), (req, res) => {
    const b = req.body || {};
    if (inviteCode && sha(clean(b.invite, 100)) !== sha(inviteCode)) throw bad('That invite code is not right.', 403);
    const business = clean(b.business, 80);
    if (!business) throw bad('Enter your business name.');
    const phone = phoneOf(b.phone), trades = tradesOf(b.trades), zip = zipOf(b.zip), radius = radiusOf(b.radius);
    const pin = String(b.pin ?? '');
    if (!/^\d{6}$/.test(pin)) throw bad('Choose a 6-digit PIN.');
    if (db.prepare('SELECT 1 FROM pros WHERE phone = ?').get(phone)) throw bad('That phone number already has an account. Log in instead.', 409);
    const salt = token(16);
    const id = Number(db.prepare('INSERT INTO pros (business, phone, pin_hash, salt, trades, zip, radius, created) VALUES (?,?,?,?,?,?,?,?)')
      .run(business, phone, hashPin(pin, salt), salt, JSON.stringify(trades), zip, radius, Date.now()).lastInsertRowid);
    login(req, res, id);
    res.status(201).json({ ok: true });
  });

  // PINs are short, so guesses are capped per account as well as per address.
  const fails = new Map();
  app.post('/api/pro/login', limit('login', 20, 15), (req, res) => {
    const phone = phoneOf(req.body?.phone), pin = String(req.body?.pin ?? '').slice(0, 20), now = Date.now();
    const f = fails.get(phone);
    if (f && f.until > now && f.n >= 5) throw bad('Too many tries. Please wait 15 minutes.', 429);
    const p = db.prepare('SELECT * FROM pros WHERE phone = ?').get(phone);
    const ok = p && timingSafeEqual(Buffer.from(hashPin(pin, p.salt)), Buffer.from(p.pin_hash));
    if (!ok) {
      if (fails.size > 5000) for (const [k, v] of fails) if (v.until < now) fails.delete(k);
      fails.set(phone, f && f.until > now ? { ...f, n: f.n + 1 } : { n: 1, until: now + 15 * 60000 });
      throw bad('Phone number or PIN is not right.', 401);
    }
    fails.delete(phone);
    login(req, res, p.id);
    res.json({ ok: true });
  });
  app.post('/api/pro/logout', auth, (req, res) => {
    db.prepare('DELETE FROM sessions WHERE hash = ?').run(sha(cookie(req)));
    if (req.body?.endpoint) db.prepare('DELETE FROM subs WHERE endpoint = ? AND pro_id = ?').run(String(req.body.endpoint), req.pro.id);
    res.clearCookie('la_session', { path: '/' }).json({ ok: true });
  });
  app.get('/api/pro/me', auth, (req, res) => res.json(publicPro(req.pro)));
  app.put('/api/pro/me', auth, (req, res) => {
    const b = req.body || {};
    db.prepare('UPDATE pros SET trades = ?, zip = ?, radius = ? WHERE id = ?')
      .run(JSON.stringify(tradesOf(b.trades)), zipOf(b.zip), radiusOf(b.radius), req.pro.id);
    res.json({ ok: true });
  });
  app.post('/api/pro/subscribe', auth, (req, res) => {
    const s = req.body || {};
    let u; try { u = new URL(s.endpoint); } catch { throw bad('Bad subscription.'); }
    if (u.protocol !== 'https:' || u.port || !PUSH_HOSTS.some(h => h.test(u.hostname)) || typeof s.keys?.p256dh !== 'string' || typeof s.keys?.auth !== 'string') throw bad('Bad subscription.');
    db.prepare('INSERT INTO subs VALUES (?,?,?) ON CONFLICT(endpoint) DO UPDATE SET pro_id = excluded.pro_id, sub = excluded.sub')
      .run(u.href, req.pro.id, JSON.stringify({ endpoint: u.href, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }));
    res.json({ ok: true });
  });
  app.post('/api/pro/test-alert', auth, limit('test', 10, 10), async (req, res, next) => {
    try {
      const sent = await pushTo(req.pro.id, { title: 'Test alert', body: 'Alerts are working on this phone.', url: '/pro', tag: 'test' });
      if (!sent) throw bad('The alert could not be sent. Turn alerts on again and retry.', 502);
      res.json({ sent });
    } catch (e) { next(e); }
  });
  app.get('/api/pro/jobs', auth, (req, res) => {
    const since = Date.now() - JOB_DAYS * 864e5;
    const rows = db.prepare('SELECT * FROM jobs WHERE created > ? ORDER BY created DESC').all(since);
    res.json(rows.filter(j => matches(req.pro, j) || db.prepare('SELECT 1 FROM responses WHERE job_id = ? AND pro_id = ?').get(j.id, req.pro.id))
      .map(j => jobFor(req.pro, j)).filter(j => j.mine || (j.status === 'open' && j.spotsLeft > 0)).slice(0, 100));
  });
  app.post('/api/pro/jobs/:id/respond', auth, (req, res) => {
    // No awaits between the count and the insert, so two businesses cannot take the last spot.
    const j = db.prepare('SELECT * FROM jobs WHERE id = ?').get(Number(req.params.id) || 0);
    if (!j) throw bad('That job is gone.', 404);
    const mine = db.prepare('SELECT 1 FROM responses WHERE job_id = ? AND pro_id = ?').get(j.id, req.pro.id);
    if (!mine) {
      if (!matches(req.pro, j)) throw bad('That job is outside your trades or area.', 403);
      if (j.status !== 'open' || j.created < Date.now() - JOB_DAYS * 864e5) throw bad('This job is closed.', 409);
      if (responders(j.id) >= MAX_RESPONDERS) throw bad(`${MAX_RESPONDERS} businesses already responded to this one.`, 409);
      db.prepare('INSERT INTO responses VALUES (?,?,?)').run(j.id, req.pro.id, Date.now());
    }
    res.json(jobFor(req.pro, j));
  });

  // ---- pages ----
  const page = f => (_q, r) => r.sendFile(join(HERE, 'public', f));
  app.get('/', page('index.html'));
  app.get('/job/:token', page('job.html'));
  app.get('/pro', page('pro.html'));
  app.use('/photos', express.static(photoDir, { index: false, maxAge: '1d' }));
  app.use(express.static(join(HERE, 'public'), { index: false }));
  app.use((_q, _r, next) => next(bad('Not found.', 404)));
  app.use((e, _req, res, _next) => {
    const status = e.status || 500;
    if (status >= 500 && status !== 502) console.error(e);
    res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : e.message });
  });
  return app;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { PORT = 4100, DATA_DIR = join(HERE, '.data'), INVITE_CODE = '', PUBLIC_URL = 'https://example.com' } = process.env;
  if (process.env.NODE_ENV === 'production' && !INVITE_CODE) {
    console.error('Set INVITE_CODE before going live. Without it anyone can sign up as a business and collect customer phone numbers.');
    process.exit(1);
  }
  createApp({ dataDir: DATA_DIR, inviteCode: INVITE_CODE, contact: PUBLIC_URL })
    .listen(PORT, () => console.log(`Lead Alerts on http://localhost:${PORT}  (customers: /   businesses: /pro)`));
}
