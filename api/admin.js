// Admin-only API. Verifies the caller's Supabase session, checks the email against
// ADMIN_EMAILS, then reads data with the server-side service key (never sent to the browser).
function clean(v) {
  return String(v || '').replace(/^\uFEFF/, '').trim();
}

const PRICES = { plus: 2.49, crew: 6.49 };
const AREAS = ['health', 'career', 'money', 'learning', 'life'];
const DAY = 86400000;

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  const url = clean(process.env.SUPABASE_URL);
  const pub = clean(process.env.SUPABASE_PUBLISHABLE_KEY);
  const svc = clean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const admins = (clean(process.env.ADMIN_EMAILS) || 'muneebgulistan@gmail.com')
    .toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);

  const header = String(req.headers.authorization || '');
  const token = header.indexOf('Bearer ') === 0 ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Sign in required.' });
  if (!url || !pub) return res.status(500).json({ error: 'Server is missing Supabase configuration.' });

  // 1) Who is calling?
  let me;
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: pub, Authorization: 'Bearer ' + token } });
    if (!r.ok) return res.status(401).json({ error: 'Your session is invalid or expired. Sign in again.' });
    me = await r.json();
  } catch (e) {
    return res.status(502).json({ error: 'Could not verify your session.' });
  }
  const email = String(me && me.email || '').toLowerCase();
  const verified = !!(me && (me.email_confirmed_at || me.confirmed_at));
  if (!email || !verified || admins.indexOf(email) === -1) {
    return res.status(403).json({ error: 'This account is not an admin.' });
  }

  // 2) Admin confirmed. The service key must be configured.
  if (!svc) {
    return res.status(500).json({
      error: 'SUPABASE_SERVICE_ROLE_KEY is not configured yet.',
      setup: true
    });
  }
  const sh = { apikey: svc };
  if (svc.indexOf('eyJ') === 0) sh.Authorization = 'Bearer ' + svc;

  async function getJson(path) {
    const r = await fetch(url + path, { headers: sh });
    if (!r.ok) throw new Error(path.split('?')[0] + ' failed (' + r.status + ')');
    return r.json();
  }

  try {
    // Auth users (paged)
    let users = [];
    for (let page = 1; page <= 10; page++) {
      const out = await getJson('/auth/v1/admin/users?page=' + page + '&per_page=200');
      const batch = Array.isArray(out) ? out : (out.users || []);
      users = users.concat(batch);
      if (batch.length < 200) break;
    }
    const plans = await getJson('/rest/v1/user_plans?select=user_id,goals,paid_tier,updated_at&limit=5000');
    const reviews = await getJson('/rest/v1/reviews?select=id,name,role,rating,body,created_at,user_id&order=created_at.desc&limit=200');

    const planBy = {};
    plans.forEach(function (p) { planBy[p.user_id] = p; });

    const now = Date.now();
    const totals = {
      users: users.length, confirmed: 0, new7: 0, new30: 0, active7: 0,
      usersWithPlan: 0, paidPlus: 0, paidCrew: 0, estRevenue: 0,
      goals: 0, done: 0, avgGoals: 0, reviews: reviews.length, avgRating: 0
    };
    const providers = {};
    const byArea = {};
    AREAS.forEach(function (a) { byArea[a] = { t: 0, d: 0 }; });
    const byMonth = new Array(12).fill(0);
    const signupMap = {};
    for (let i = 29; i >= 0; i--) signupMap[new Date(now - i * DAY).toISOString().slice(0, 10)] = 0;

    const outUsers = users.map(function (u) {
      const created = Date.parse(u.created_at) || 0;
      const last = Date.parse(u.last_sign_in_at) || 0;
      if (u.email_confirmed_at || u.confirmed_at) totals.confirmed++;
      if (now - created < 7 * DAY) totals.new7++;
      if (now - created < 30 * DAY) totals.new30++;
      if (last && now - last < 7 * DAY) totals.active7++;
      const day = new Date(created).toISOString().slice(0, 10);
      if (day in signupMap) signupMap[day]++;
      const prov = (u.app_metadata && u.app_metadata.provider) || 'email';
      providers[prov] = (providers[prov] || 0) + 1;

      const plan = planBy[u.id];
      let goalCount = 0, doneCount = 0, tier = '';
      if (plan) {
        totals.usersWithPlan++;
        const goals = Array.isArray(plan.goals) ? plan.goals : [];
        goalCount = goals.length;
        goals.forEach(function (g) {
          if (g && g.done) doneCount++;
          if (g && byArea[g.area]) { byArea[g.area].t++; if (g.done) byArea[g.area].d++; }
          if (g && typeof g.month === 'number' && g.month >= 0 && g.month < 12) byMonth[g.month]++;
        });
        totals.goals += goalCount;
        totals.done += doneCount;
        const pt = plan.paid_tier;
        if (pt && pt.plan) {
          tier = String(pt.plan);
          if (tier === 'plus') totals.paidPlus++;
          if (tier === 'crew') totals.paidCrew++;
          totals.estRevenue += PRICES[tier] || 0;
        }
      }
      return {
        email: u.email || '(no email)',
        provider: prov,
        created_at: u.created_at || null,
        last_sign_in_at: u.last_sign_in_at || null,
        confirmed: !!(u.email_confirmed_at || u.confirmed_at),
        goals: goalCount,
        done: doneCount,
        tier: tier
      };
    }).sort(function (a, b) { return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0); });

    totals.avgGoals = totals.usersWithPlan ? +(totals.goals / totals.usersWithPlan).toFixed(1) : 0;
    totals.estRevenue = +totals.estRevenue.toFixed(2);
    totals.avgRating = reviews.length
      ? +(reviews.reduce(function (s, r) { return s + (Number(r.rating) || 0); }, 0) / reviews.length).toFixed(2)
      : 0;

    return res.status(200).json({
      generatedAt: new Date().toISOString(),
      admin: email,
      totals: totals,
      providers: providers,
      signups: Object.keys(signupMap).map(function (d) { return { d: d, n: signupMap[d] }; }),
      byArea: byArea,
      byMonth: byMonth,
      users: outUsers.slice(0, 500),
      reviews: reviews.slice(0, 50).map(function (r) {
        return { id: r.id, name: r.name, role: r.role, rating: r.rating, body: r.body, created_at: r.created_at, member: !!r.user_id };
      })
    });
  } catch (e) {
    return res.status(502).json({ error: 'Could not load data: ' + (e && e.message ? e.message : 'unknown error') });
  }
};
