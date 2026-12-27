const { createHmac } = require('crypto');

const ALLOWED_REQUIREMENTS = new Set([
  'Footwear Production Machine',
  'Machine details and specifications',
  'Price quotation',
  'Custom machine requirement'
]);

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const host = String(req.headers.host || '').split(':')[0].toLowerCase();
  const origin = req.headers.origin;
  if (!host || !origin) {
    return res.status(403).json({ error: 'Request origin not allowed' });
  }

  let originUrl;
  try { originUrl = new URL(origin); } catch (_) {
    return res.status(403).json({ error: 'Request origin not allowed' });
  }
  if (originUrl.protocol !== 'https:' && originUrl.hostname !== 'localhost') {
    return res.status(403).json({ error: 'Secure origin required' });
  }
  if (originUrl.host.split(':')[0].toLowerCase() !== host) {
    return res.status(403).json({ error: 'Request origin not allowed' });
  }

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > 16 * 1024) {
    return res.status(413).json({ error: 'Request is too large.' });
  }

  // Honeypot: bots that fill this field are silently discarded.
  if (typeof body.website === 'string' && body.website.trim()) {
    return res.status(200).json({ success: true });
  }

  const token = cleanText(body.turnstileToken, 2048);
  if (!token) return res.status(400).json({ error: 'Please complete the verification.' });

  const customer_name = cleanText(body.name, 120);
  const phone = cleanText(body.phone, 25);
  const companyValue = cleanText(body.company, 160);
  const cityValue = cleanText(body.location, 100);
  const machine_requirement = cleanText(body.requirement, 500);
  const messageValue = cleanText(body.message, 3000);

  if (customer_name.length < 2) return res.status(400).json({ error: 'Please enter your name (2–120 characters).' });
  if (phone.length < 7 || phone.length > 25 || (phone.match(/\\d/g) || []).length < 7) {
    return res.status(400).json({ error: 'Please enter a valid phone number.' });
  }
  if (typeof body.company !== 'string' || body.company.length > 160) return res.status(400).json({ error: 'Company name is too long.' });
  if (typeof body.location !== 'string' || body.location.length > 100) return res.status(400).json({ error: 'Location is too long.' });
  if (!ALLOWED_REQUIREMENTS.has(machine_requirement)) return res.status(400).json({ error: 'Please select a valid machine requirement.' });
  if (typeof body.message !== 'string' || body.message.length > 3000) return res.status(400).json({ error: 'Message is too long.' });

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
  if (!turnstileSecret || !supabaseUrl || !supabaseSecret) {
    console.error('Enquiry API configuration is incomplete.');
    return res.status(503).json({ error: 'The enquiry service is temporarily unavailable.' });
  }

  let databaseUrl;
  try {
    databaseUrl = new URL(supabaseUrl);
    if (databaseUrl.protocol !== 'https:') throw new Error('HTTPS required');
  } catch (_) {
    console.error('Supabase URL configuration is invalid.');
    return res.status(503).json({ error: 'The enquiry service is temporarily unavailable.' });
  }

  try {
    // Enforce a database-backed limit before spending Turnstile verification resources.
    // x-real-ip is supplied by the Vercel edge; forwarded-for is a compatibility fallback.
    const clientIp = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '')
      .split(',')[0].trim();
    if (!clientIp) {
      console.error('Client IP unavailable for enquiry rate limiting.');
      return res.status(503).json({ error: 'The enquiry service is temporarily unavailable.' });
    }
    const clientKey = createHmac('sha256', supabaseSecret).update(clientIp).digest('hex');
    const rateResponse = await fetch(`${databaseUrl.origin}/rest/v1/rpc/check_enquiry_rate_limit`, {
      method: 'POST',
      headers: {
        'apikey': supabaseSecret,
        'Authorization': `Bearer ${supabaseSecret}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ p_key: clientKey })
    });
    if (!rateResponse.ok) {
      console.error('Enquiry rate-limit check failed:', rateResponse.status);
      return res.status(503).json({ error: 'The enquiry service is temporarily unavailable.' });
    }
    const withinLimit = await rateResponse.json();
    if (withinLimit !== true) {
      return res.status(429).json({ error: 'Too many enquiries. Please wait a minute and try again.' });
    }
    const verificationResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ secret: turnstileSecret, response: token })
    });
    if (!verificationResponse.ok) {
      console.error('Turnstile Siteverify returned HTTP', verificationResponse.status);
      return res.status(502).json({ error: 'Verification service temporarily unavailable. Please try again.' });
    }
    const verification = await verificationResponse.json();
    const expectedHostnames = (process.env.TURNSTILE_ALLOWED_HOSTNAMES || host)
      .split(',')
      .map(value => value.trim().toLowerCase())
      .filter(Boolean);
    if (
      !verification.success ||
      verification.action !== 'enquiry' ||
      !verification.hostname ||
      !expectedHostnames.includes(verification.hostname.toLowerCase())
    ) {
      return res.status(400).json({ error: 'Verification failed or expired. Please complete the check again.' });
    }

    const insertResponse = await fetch(`${databaseUrl.origin}/rest/v1/enquiries`, {
      method: 'POST',
      headers: {
        'apikey': supabaseSecret,
        'Authorization': `Bearer ${supabaseSecret}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        customer_name,
        phone,
        company: companyValue || null,
        city: cityValue || null,
        machine_requirement,
        message: messageValue || null,
        status: 'New',
        follow_up_date: null
      })
    });

    if (!insertResponse.ok) {
      const diagnostic = await insertResponse.text();
      console.error('Supabase enquiry insert failed:', insertResponse.status, diagnostic.slice(0, 300));
      return res.status(502).json({ error: 'Your enquiry could not be saved right now. Please try again.' });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Enquiry API request failed:', error && error.message ? error.message : 'Unknown error');
    return res.status(502).json({ error: 'The enquiry service is temporarily unavailable. Please try again.' });
  }
};
