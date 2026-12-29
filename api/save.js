// POST {save, joins}: merges this device's progress with the account's, stores the result and returns it.
// joins: this progress was made signed out, so it's added even if the account was erased since.
// DELETE: removes everything stored for the account.
import { route, send, readJson, readSession, loadSave, storeSave, deleteSave, MAX_SAVE } from './_lib.js';
import { cleanSave, mergeSaves } from '../src/merge.js';

export default route({
  async POST(req, res) {
    const s = readSession(req);
    if (!s) return send(res, 401, { error: 'signed out' });
    const body = await readJson(req), mine = cleanSave(body.save);
    if (!mine) return send(res, 400, { error: 'bad save' });
    const stored = cleanSave(await loadSave(s.sub));
    if (stored && body.joins === true) mine.since = stored.since;
    const save = stored ? mergeSaves(mine, stored) : mine;
    const raw = JSON.stringify(save);
    if (Buffer.byteLength(raw) > MAX_SAVE) return send(res, 413, { error: 'too large' });
    if (!stored || raw !== JSON.stringify(stored)) await storeSave(s.sub, raw); // free storage has a monthly limit on writes
    send(res, 200, { save });
  },
  async DELETE(req, res) {
    const s = readSession(req);
    if (!s) return send(res, 401, { error: 'signed out' });
    await deleteSave(s.sub);
    send(res, 200, { ok: true });
  },
});
