// "Report a problem" and the owner's list of reports. The work is in _inbox.js.
import { route, send, readJson, readSession } from './_lib.js';
import { answer } from './_inbox.js';
import { isOwner } from './_owner.js';

const go = async (req, res) => {
  const body = req.method === 'POST' ? await readJson(req) : undefined;
  const r = await answer({ method: req.method, url: req.url, headers: req.headers, owner: await isOwner(readSession(req)?.sub), body });
  send(res, r.status, r.body);
};
export default route({ GET: go, POST: go });
