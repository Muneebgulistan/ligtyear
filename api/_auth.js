// Shared helpers for the password-protected admin area.
const crypto = require('crypto');

function clean(v) {
  return String(v || '').replace(/^\uFEFF/, '').trim();
}

function secret() {
  return clean(process.env.ADMIN_SESSION_SECRET);
}

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

function makeToken(ttlMs) {
  const p = String(Date.now() + ttlMs);
  return p + '.' + sign(p);
}

function readCookie(req, name) {
  const raw = String(req.headers.cookie || '');
  const parts = raw.split(';');
  for (let i = 0; i < parts.length; i++) {
    const kv = parts[i].trim();
    const eq = kv.indexOf('=');
    if (eq > 0 && kv.slice(0, eq) === name) return kv.slice(eq + 1);
  }
  return '';
}

function isAuthed(req) {
  if (!secret()) return false;
  const c = readCookie(req, 'yl_admin');
  const dot = c.indexOf('.');
  if (dot < 1) return false;
  const p = c.slice(0, dot);
  const sig = c.slice(dot + 1);
  if (!(Number(p) > Date.now())) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(p));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ADMIN_PASSWORD_HASH is "salt:hash" (scrypt, hex). The plain password is never stored.
function verifyPassword(pw) {
  const stored = clean(process.env.ADMIN_PASSWORD_HASH);
  const idx = stored.indexOf(':');
  if (idx < 1) return false;
  const salt = stored.slice(0, idx);
  const expected = Buffer.from(stored.slice(idx + 1), 'hex');
  const got = crypto.scryptSync(String(pw), salt, expected.length || 64);
  return got.length === expected.length && crypto.timingSafeEqual(got, expected);
}

function sameString(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function cookieHeader(value, maxAge) {
  return 'yl_admin=' + value + '; Path=/; Max-Age=' + maxAge + '; HttpOnly; Secure; SameSite=Strict';
}

module.exports = { clean, makeToken, isAuthed, verifyPassword, sameString, cookieHeader };
