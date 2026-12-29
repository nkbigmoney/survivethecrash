// Shared helpers for the /api functions. Files starting with "_" are not deployed as routes.
import crypto from 'node:crypto';
import { get, put, del } from '@vercel/blob';

const DAYS = 60;
export const MAX_SAVE = 64 * 1024;
const COOKIE = 'sc_session';

export const clientId = () => process.env.GOOGLE_CLIENT_ID || '';
const secret = () => process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN || '';
// Vercel connects a Blob store with either a token or a store id (signed in through OIDC).
const hasStore = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export const configured = () => Boolean(clientId() && secret() && hasStore());

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export class BadRequest extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export async function readJson(req) {
  // Only pages on this site can send JSON with the session cookie.
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw new BadRequest(415, 'send JSON');
  if (Number(req.headers['content-length']) > MAX_SAVE) throw new BadRequest(413, 'too large');
  try {
    if (req.body !== undefined) return (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) ?? {};
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > MAX_SAVE) throw new BadRequest(413, 'too large'); }
    return JSON.parse(raw || '{}') ?? {};
  } catch (e) { throw e instanceof BadRequest ? e : new BadRequest(400, 'bad JSON'); }
}

// Runs a handler for one route: { GET(req, res), POST(req, res), … }
export const route = methods => async (req, res) => {
  const fn = Object.hasOwn(methods, req.method) ? methods[req.method] : null;
  if (!fn) return send(res, 405, { error: 'method not allowed' });
  try { await fn(req, res); } catch (e) {
    if (e instanceof BadRequest) return send(res, e.status, { error: e.message });
    console.error(e);
    send(res, 500, { error: 'server error' });
  }
};

// ---- session: a signed cookie that page scripts can't read ----
const sign = data => crypto.createHmac('sha256', secret()).update(data).digest('base64url');
function cookie(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
export function startSession(res, user) {
  const body = Buffer.from(JSON.stringify({ sub: user.sub, name: user.name, exp: Date.now() + DAYS * 864e5 })).toString('base64url');
  res.setHeader('Set-Cookie', cookie(`${body}.${sign(body)}`, DAYS * 86400));
}
export const endSession = res => res.setHeader('Set-Cookie', cookie('', 0));

export function readSession(req) {
  if (!configured()) return null;
  const raw = String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const [body, sig] = (raw || '').split('.');
  if (!body || !sig) return null;
  const want = Buffer.from(sign(body)), got = Buffer.from(sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString());
    return s.exp > Date.now() && typeof s.sub === 'string' ? s : null;
  } catch { return null; }
}
// What the page may know: a first name, and an id that isn't the Google one.
export const publicUser = s => ({ name: s.name, id: sign('user|' + s.sub).slice(0, 16) });

// Google checks its own signature here; we check the token was made for this site.
export async function verifyGoogle(credential) {
  if (typeof credential !== 'string' || !credential || credential.length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json();
  const issuer = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (!issuer || t.aud !== clientId() || !t.sub || Number(t.exp) * 1000 < Date.now()) return null;
  return { sub: String(t.sub), name: String(t.given_name || t.name || '').slice(0, 40) };
}

// ---- saves: one private file per Google account ----
const path = sub => `saves/${sub.replace(/[^\w-]/g, '')}.json`;
export async function loadSave(sub) {
  const r = await get(path(sub), { access: 'private', useCache: false });
  return r?.statusCode === 200 ? JSON.parse(await new Response(r.stream).text()) : null;
}
export const storeSave = (sub, raw) =>
  put(path(sub), raw, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
export const deleteSave = sub => del(path(sub));
