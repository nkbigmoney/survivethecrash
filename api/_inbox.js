// This site's own inbox for "Report a problem". It is one private file in this site's storage, and only the owner can read it.
// POST {kind, text, page}               → send a report (anyone, from this site's pages)
// GET (owner)                           → {open: […], done: […]}, newest first. ?count=1 → {n}: how many are open
// POST {review: {id, action}} (owner)   → action 'done' | 'reopen' | 'delete'
import { createHmac, randomUUID } from 'node:crypto';
import { get, put } from '@vercel/blob';
const PATH = 'reports/inbox.json';
// The limits stop spam and keep the free storage plan safe.
const DAY = 864e5, MAX_OPEN = 200, MAX_DONE = 200, PER_SENDER = 5, PER_DAY = 40;
const clean = (s, n) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
/** "Safari on iPhone": enough to find a bug, without keeping the browser's full description. */
function deviceOf(ua) {
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /CrOS/.test(ua) ? 'Chromebook' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
    const app = /Edg/.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /OPR/.test(ua) ? 'Opera' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : '';
    return [app, os].filter(Boolean).join(' on ');
}
async function load() {
    // Past about 1 KB the storage sends the file compressed, with a "weak" version tag (W/"…") that it then refuses in ifMatch.
    const r = await get(PATH, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
    if (r?.statusCode !== 200)
        return { box: { open: [], done: [], sent: [] }, etag: '' };
    return { box: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag.replace(/^W\//, '') };
}
/** Changes the inbox. If someone else changed it at the same moment, it starts again from their version, so no report is lost. `fn` returns a status; anything but 200 saves nothing. */
async function change(fn) {
    for (let i = 0;; i++) {
        const { box, etag } = await load(), status = fn(box);
        if (status !== 200)
            return status;
        try {
            await put(PATH, JSON.stringify(box), { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }) });
            return 200;
        }
        catch (e) {
            if (i >= 5)
                throw e;
            await new Promise(r => setTimeout(r, 40 + Math.random() * 120 * (i + 1)));
        }
    }
}
/** Answers one request. The site around it says who is asking and has already read the JSON body. */
export async function answer({ method, url, headers, owner, body }) {
    const say = (status, error) => ({ status, body: { error } });
    const head = (k) => String(headers[k] ?? '');
    if (method === 'GET') {
        if (!owner)
            return say(403, 'not the owner');
        const { box } = await load();
        if (new URL(url || '/', 'http://x').searchParams.has('count'))
            return { status: 200, body: { n: box.open.length } };
        return { status: 200, body: { open: [...box.open].reverse(), done: [...box.done].reverse() } };
    }
    if (method !== 'POST')
        return say(405, 'GET or POST only');
    // Only this site's own pages may post.
    let from = '';
    try {
        from = new URL(head('origin')).host;
    }
    catch { /* no origin */ }
    if (!from || from !== (head('x-forwarded-host') || head('host')))
        return say(403, 'reports only come from this site');
    if (body?.review) {
        if (!owner)
            return say(403, 'not the owner');
        const { id, action } = body.review;
        if (!['done', 'reopen', 'delete'].includes(action))
            return say(400, 'bad action');
        const status = await change(box => {
            const list = [box.open, box.done].find(l => l.some(x => x.id === id));
            if (!list)
                return 404;
            const [it] = list.splice(list.findIndex(x => x.id === id), 1);
            if (action === 'done') {
                it.fixed = Date.now();
                box.done.push(it);
                box.done = box.done.slice(-MAX_DONE);
            }
            if (action === 'reopen') {
                delete it.fixed;
                box.open.push(it);
                box.open.sort((a, b) => a.at - b.at);
            }
            return 200;
        });
        return status === 200 ? { status, body: { ok: true } } : say(status, 'already gone');
    }
    const text = clean(body?.text, 1000), now = Date.now();
    if (text.length < 3)
        return say(400, 'write a few words first');
    // Tells one sender from another for a day, without keeping their address. Keyed with a secret, so it can't be worked backwards.
    const ip = (head('x-real-ip') || head('x-forwarded-for')).split(',')[0].trim();
    const who = createHmac('sha256', process.env.BLOB_READ_WRITE_TOKEN || process.env.SESSION_SECRET || '').update('report|' + ip).digest('hex').slice(0, 16);
    const status = await change(box => {
        box.sent = (box.sent || []).filter(s => now - s.at < DAY);
        if (box.sent.filter(s => s.who === who).length >= PER_SENDER)
            return 429;
        if (box.sent.length >= PER_DAY || box.open.length >= MAX_OPEN)
            return 503;
        box.sent.push({ who, at: now });
        box.open.push({ id: randomUUID(), kind: body.kind === 'idea' ? 'idea' : 'problem', text, page: clean(body.page, 120).replace(/\n/g, ' '), device: deviceOf(head('user-agent')), at: now });
        return 200;
    });
    return status === 200 ? { status, body: { ok: true } } : say(status, status === 429 ? 'you’ve sent a few already' : 'the inbox is full');
}
