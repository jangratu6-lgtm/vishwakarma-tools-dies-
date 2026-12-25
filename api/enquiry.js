const ALLOWED_HOSTNAMES = new Set(['vishwakarma-tools-dies.vercel.app']);

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function json(res, status, body) {
  return res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey) return json(res, 503, { error: 'Enquiry verification is not configured.' });
    return json(res, 200, { siteKey });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { error: 'Method not allowed.' });
  }

  const host = String(req.headers.host || '').split(':')[0].toLowerCase();
  if (!ALLOWED_HOSTNAMES.has(host)) return json(res, 403, { error: 'Host not allowed.' });

  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).hostname.toLowerCase() !== host) {
        return json(res, 403, { error: 'Request origin not allowed.' });
      }
    } catch (_) {
      return json(res, 403, { error: 'Invalid request origin.' });
    }
  }

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const token = cleanText(body.turnstileToken, 2048);
  if (!token) return json(res, 400, { error: 'Please complete the verification.' });

  const customerName = cleanText(body.customer_name, 120);
  const phone = cleanText(body.phone, 25);
  const company = cleanText(body.company, 160);
  const city = cleanText(body.city, 100);
  const machineRequirement = cleanText(body.machine_requirement, 500);
  const message = cleanText(body.message, 3000);

  const allowedRequirements = new Set([
    'Footwear Production Machine',
    'Machine details and specifications',
    'Price quotation',
    'Custom machine requirement'
  ]);

  if (customerName.length < 2 || customerName.length > 120) {
    return json(res, 400, { error: 'Name must be between 2 and 120 characters.' });
  }
  if (phone.length < 7 || phone.length > 25 || (phone.match(/\d/g) || []).length < 7) {
    return json(res, 400, { error: 'Please enter a valid phone number.' });
  }
  if (typeof body.company !== 'string' || body.company.length > 160 ||
      typeof body.city !== 'string' || body.city.length > 100 ||
      typeof body.message !== 'string' || body.message.length > 3000) {
    return json(res, 400, { error: 'One or more fields exceed the allowed length.' });
  }
  if (!allowedRequirements.has(machineRequirement)) {
    return json(res, 400, { error: 'Please select a valid machine requirement.' });
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY;
  if (!turnstileSecret || !supabaseUrl || !supabaseSecret) {
    console.error('Enquiry API server environment is incomplete.');
    return json(res, 503, { error: 'The enquiry service is temporarily unavailable.' });
  }

  try {
    const verifyResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: turnstileSecret,
        response: token,
        remoteip: req.headers['x-forwarded-for']
          ? String(req.headers['x-forwarded-for']).split(',')[0].trim()
          : undefined
      })
    });

    if (!verifyResponse.ok) {
      console.error('Turnstile Siteverify HTTP status:', verifyResponse.status);
      return json(res, 502, { error: 'Verification service is temporarily unavailable.' });
    }

    const verification = await verifyResponse.json();
    if (verification.success !== true ||
        verification.action !== 'enquiry' ||
        !ALLOWED_HOSTNAMES.has(String(verification.hostname || '').toLowerCase())) {
      return json(res, 403, { error: 'Verification failed or expired. Please try again.' });
    }

    let parsedSupabaseUrl;
    try {
      parsedSupabaseUrl = new URL(supabaseUrl);
      if (parsedSupabaseUrl.protocol !== 'https:') throw new Error('HTTPS required');
    } catch (_) {
      return json(res, 503, { error: 'The enquiry service is temporarily unavailable.' });
    }

    const insertResponse = await fetch(
      parsedSupabaseUrl.toString().replace(/\/$/, '') + '/rest/v1/enquiries',
      {
        method: 'POST',
        headers: {
          apikey: supabaseSecret,
          Authorization: 'Bearer ' + supabaseSecret,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          company: company || null,
          city: city || null,
          machine_requirement: machineRequirement,
          message: message || null,
          status: 'New',
          follow_up_date: null
        })
      }
    );

    if (!insertResponse.ok) {
      const details = await insertResponse.text();
      console.error('Supabase enquiry insert failed:', insertResponse.status, details.slice(0, 500));
      return json(res, 502, { error: 'Your enquiry could not be saved. Please try again.' });
    }

    return json(res, 201, { success: true });
  } catch (error) {
    console.error('Enquiry API request failed:', error && error.message ? error.message : 'Unknown error');
    return json(res, 502, { error: 'The enquiry service is temporarily unavailable.' });
  }
};
