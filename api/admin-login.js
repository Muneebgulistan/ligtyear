const auth = require('./_auth');

// Best-effort brute-force throttle (per serverless instance).
const attempts = new Map();
const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || 'unknown').split(',')[0].trim();
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  if (req.method === 'GET') return res.status(200).json({ authed: auth.isAuthed(req) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};

  if (body.logout) {
    res.setHeader('Set-Cookie', auth.cookieHeader('', 0));
    return res.status(200).json({ ok: true });
  }

  const expectedId = auth.clean(process.env.ADMIN_USER) || 'admin';
  if (!auth.clean(process.env.ADMIN_PASSWORD_HASH) || !auth.clean(process.env.ADMIN_SESSION_SECRET)) {
    return res.status(500).json({ error: 'Admin login is not configured on the server.' });
  }

  const ip = clientIp(req);
  const now = Date.now();
  let rec = attempts.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) rec = { n: 0, first: now };
  if (rec.n >= MAX_FAILS) {
    return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  }

  // Always run both checks so timing doesn't reveal which part was wrong.
  const idOk = auth.sameString(body.id || '', expectedId);
  const pwOk = auth.verifyPassword(body.password || '');

  if (!(idOk && pwOk)) {
    rec.n++;
    attempts.set(ip, rec);
    await sleep(700);
    return res.status(401).json({ error: 'Incorrect ID or password.' });
  }

  attempts.delete(ip);
  res.setHeader('Set-Cookie', auth.cookieHeader(auth.makeToken(8 * 60 * 60 * 1000), 8 * 60 * 60));
  return res.status(200).json({ ok: true });
};
