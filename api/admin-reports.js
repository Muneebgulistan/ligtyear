const auth = require('./_auth');
const REPORTS_HTML = require('./_reports');

// Serves the CSV reporting dashboard only to a logged-in admin.
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!auth.isAuthed(req)) {
    res.statusCode = 302;
    res.setHeader('Location', '/admin.html');
    return res.end();
  }
  const nav = '<div style="max-width:1280px;margin:0 auto;padding:14px clamp(16px,4vw,52px) 0;font:14px system-ui,sans-serif"><a href="/admin.html" style="color:#ffb454;text-decoration:none">&larr; Admin home</a></div>';
  const html = REPORTS_HTML.replace('<main class="shell">', nav + '<main class="shell">');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
};
