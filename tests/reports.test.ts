// The inbox behind "Report a problem", with Vercel Blob faked, version tags included.
import { createHash } from 'node:crypto';
import { beforeEach, expect, test, vi } from 'vitest';
process.env.BLOB_READ_WRITE_TOKEN = 'test';
process.env.OWNER_FINGERPRINT = createHash('sha256').update('owner|1boss').digest('hex');
const { files, tags } = vi.hoisted(() => ({ files: new Map<string, string>(), tags: new Map<string, string>() }));
let n = 0;
vi.mock('@vercel/blob', () => ({
  get: async (p: string) => { const f = files.get(p); return f ? { statusCode: 200, stream: new Response(f).body, blob: { etag: (f.length > 1000 ? 'W/' : '') + tags.get(p) } } : null; },
  put: async (p: string, body: string, o: any) => {
    await new Promise(r => setTimeout(r, 2));
    if (files.has(p) && (!o.allowOverwrite || (o.ifMatch && o.ifMatch !== tags.get(p)))) throw new Error('changed');
    files.set(p, body); tags.set(p, `"${++n}"`);
  },
}));
// @ts-ignore plain JavaScript
const { answer }: any = await import('../api/_inbox.js');
// @ts-ignore plain JavaScript
const { isOwner }: any = await import('../api/_owner.js');
beforeEach(() => { files.clear(); tags.clear(); });

const HOST = 'site.example', from = { origin: 'https://' + HOST, host: HOST, 'x-real-ip': '203.0.113.9', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1' };
const post = (body: any, more: any = {}, owner = false) => answer({ method: 'POST', headers: { ...from, ...more }, owner, body });
const read = async (owner = true, url = '/api/reports'): Promise<any> => answer({ method: 'GET', url, headers: from, owner });

test('a report arrives with its page and device, and nothing that points to the sender', async () => {
  expect((await post({ text: '  The button\u0007 is stuck ', page: '/x', kind: 'problem' })).status).toBe(200);
  const { open } = (await read()).body;
  expect(open).toHaveLength(1);
  expect(open[0]).toMatchObject({ text: 'The button is stuck', page: '/x', kind: 'problem', device: 'Safari on iPhone' });
  expect(Object.keys(open[0]).sort()).toEqual(['at', 'device', 'id', 'kind', 'page', 'text']);
  expect([...files.values()].join()).not.toContain('203.0.113.9');
});
test('only the owner can read, fix or delete', async () => {
  await post({ text: 'hello there' });
  const id = (await read()).body.open[0].id;
  expect((await read(false)).status).toBe(403);
  expect((await read(false, '/api/reports?count=1')).status).toBe(403);
  expect((await post({ review: { id, action: 'delete' } })).status).toBe(403);
  expect((await read(true, '/api/reports?count=1')).body).toEqual({ n: 1 });
});
test('other sites cannot send, and empty reports are refused', async () => {
  for (const origin of ['https://evil.example', '', 'null']) expect((await post({ text: 'spam spam' }, { origin })).status).toBe(403);
  for (const b of [{}, null, { text: ' a ' }]) expect((await post(b)).status).toBe(400);
  await post({ text: 'x'.repeat(5000), kind: 'odd' });
  expect((await read()).body.open[0]).toMatchObject({ text: 'x'.repeat(1000), kind: 'problem' });
});
test('one person can send five a day, and others still can', async () => {
  for (let i = 0; i < 5; i++) expect((await post({ text: 'report ' + i })).status).toBe(200);
  expect((await post({ text: 'one more' })).status).toBe(429);
  expect((await post({ text: 'someone else' }, { 'x-real-ip': '2.2.2.2' })).status).toBe(200);
});
test('long reports sent at the same moment are all kept', async () => {
  const r = await Promise.all([1, 2, 3, 4].map(i => post({ text: 'long '.repeat(180) + i }, { 'x-real-ip': '9.9.9.' + i })));
  expect(r.map(x => x.status)).toEqual([200, 200, 200, 200]);
  expect((await read()).body.open).toHaveLength(4);
});
test('fixed, not fixed and deleted', async () => {
  await post({ text: 'first one' }); await post({ text: 'second one' });
  const id = (await read()).body.open[1].id, act = (action: string) => post({ review: { id, action } }, {}, true);
  await act('done'); let b = (await read()).body; expect([b.open.length, b.done[0].text]).toEqual([1, 'first one']);
  await act('reopen'); b = (await read()).body; expect([b.open[1].id, b.done.length]).toEqual([id, 0]);
  expect((await act('explode')).status).toBe(400);
  await act('delete'); expect((await read()).body.open).toHaveLength(1);
  expect((await act('done')).status).toBe(404);
});
test('knows the owner by a fingerprint', async () => {
  expect(await isOwner('1boss')).toBe(true);
  for (const s of ['1ana', '', undefined, null, 1]) expect(await isOwner(s)).toBe(false);
});
