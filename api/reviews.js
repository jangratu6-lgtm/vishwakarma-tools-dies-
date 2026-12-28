const { createHmac } = require('crypto');

const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const sign = (value, secret) => createHmac('sha256', secret).update(value).digest('hex');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  const fail = (status, error) => res.status(status).json({ error });
  const origin = req.headers.origin;
  if (req.method === 'POST' && !origin) return fail(403, 'Request origin not allowed');
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) return fail(403, 'Request origin not allowed'); }
    catch (_) { return fail(403, 'Request origin not allowed'); }
  }

  const secret = process.env.SUPABASE_SECRET_KEY;
  const dbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!secret || !dbUrl) return fail(503, 'Reviews are temporarily unavailable.');
  const db = new URL(dbUrl).origin;
  const headers = { apikey: secret, Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' };

  if (req.method === 'GET') {
    try {
      const response = await fetch(`${db}/rest/v1/customer_reviews?select=id,customer_name,company_name,rating,review_text,created_at&status=eq.approved&order=created_at.desc&limit=30`, {
        headers, signal: AbortSignal.timeout(7000)
      });
      if (!response.ok) return fail(502, 'Could not load reviews.');
      return res.status(200).json({ reviews: await response.json() });
    } catch (_) { return fail(502, 'Could not load reviews.'); }
  }

  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fail(405, 'Method not allowed'); }
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 8 * 1024) return fail(413, 'Review is too large.');
  if (body.website) return res.status(200).json({ success: true, message: 'Thank you. Your review is submitted for approval.' });

  const name = clean(body.customer_name, 100);
  const company = clean(body.company_name, 120);
  const review = clean(body.review_text, 2000);
  const rating = Number(body.rating);
  if (name.length < 2) return fail(400, 'Please enter your name.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(400, 'Please select a star rating.');
  if (review.length < 10) return fail(400, 'Please write at least 10 characters.');
  if (!clean(body.turnstileToken, 2048)) return fail(400, 'Please complete security verification.');

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip) return fail(503, 'Reviews are temporarily unavailable.');
  try {
    const limit = await fetch(`${db}/rest/v1/rpc/check_enquiry_rate_limit`, {
      method: 'POST', headers, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ p_key: sign(`review-${ip}`, secret) })
    });
    if (!limit.ok) return fail(503, 'Reviews are temporarily unavailable.');
    if ((await limit.json()) !== true) return fail(429, 'Too many submissions. Please try again later.');

    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ secret: process.env.TURNSTILE_SECRET_KEY, response: clean(body.turnstileToken, 2048) })
    }).then(response => response.json());
    const allowedHosts = (process.env.TURNSTILE_ALLOWED_HOSTNAMES || req.headers.host).split(',').map(host => host.trim().toLowerCase());
    if (!verification.success || verification.action !== 'customer_review' || !allowedHosts.includes(String(verification.hostname).toLowerCase())) {
      return fail(400, 'Security verification failed. Please try again.');
    }

    const saved = await fetch(`${db}/rest/v1/customer_reviews`, {
      method: 'POST', headers: { ...headers, Prefer: 'return=minimal' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ customer_name: name, company_name: company || null, rating, review_text: review, status: 'pending' })
    });
    if (!saved.ok) return fail(502, 'Could not submit your review. Please try again.');
    return res.status(200).json({ success: true, message: 'Thank you! Your review is submitted for approval.' });
  } catch (error) {
    console.error('Review API error:', error.message);
    return fail(502, 'Reviews are temporarily unavailable.');
  }
};
