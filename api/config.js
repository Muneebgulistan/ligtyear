function clean(v) {
  return String(v || '').replace(/^\uFEFF/, '').trim();
}

module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    clientId: clean(process.env.PAYPAL_CLIENT_ID),
    plans: {
      plus: clean(process.env.PAYPAL_PLAN_PLUS),
      crew: clean(process.env.PAYPAL_PLAN_CREW)
    },
    supabaseUrl: clean(process.env.SUPABASE_URL),
    supabaseKey: clean(process.env.SUPABASE_PUBLISHABLE_KEY)
  });
};
