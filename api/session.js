// GET: is sign-in set up, and who is signed in?   POST {credential}: sign in with Google.   DELETE: sign out.
import { route, send, readJson, configured, clientId, verifyGoogle, startSession, endSession, readSession, publicUser } from './_lib.js';
import { isOwner } from './_owner.js';

// `owner` tells the page to show the Reports tab. The reports themselves are checked again on every request.
const about = async s => ({ ...publicUser(s), ...(await isOwner(s.sub) && { owner: true }) });

export default route({
  async GET(req, res) {
    const s = readSession(req);
    send(res, 200, { google: configured() ? clientId() : null, user: s && await about(s) });
  },
  async POST(req, res) {
    if (!configured()) return send(res, 503, { error: 'sign-in is not set up' });
    const user = await verifyGoogle((await readJson(req)).credential);
    if (!user) return send(res, 401, { error: 'Google sign-in failed' });
    startSession(res, user);
    send(res, 200, { user: await about(user) });
  },
  DELETE(req, res) { endSession(res); send(res, 200, { ok: true }); },
});
