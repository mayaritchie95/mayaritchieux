// Newsletter sign-up: requires explicit consent, notifies LEAD_TO_EMAIL, and adds the contact
// to a Resend audience if RESEND_AUDIENCE_ID is set.
const { sendEmail, escapeHtml, isEmail, json, readBody, timeout } = require('./_notify');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  const b = readBody(req);
  if (b.company) return json(res, 400, { error: 'Something went wrong. Please try again.' });
  const addr = String(b.email || '').trim();
  if (!isEmail(addr)) return json(res, 400, { error: 'Please enter a valid email.' });
  if (b.consent !== true) return json(res, 400, { error: 'Please tick the box to confirm you’d like the emails.' });

  let added = false;
  if (process.env.RESEND_API_KEY && process.env.RESEND_AUDIENCE_ID) {
    try {
      const r = await fetch('https://api.resend.com/audiences/' + process.env.RESEND_AUDIENCE_ID + '/contacts', {
        method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: addr, unsubscribed: false }), signal: timeout(10000)
      });
      added = r.ok;
    } catch { added = false; }
  }
  const noted = await sendEmail(process.env.LEAD_TO_EMAIL, 'New tips subscriber', `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7"><h2 style="margin:0 0 10px">New tips subscriber</h2><b>Email:</b> ${escapeHtml(addr)}<br><b>Consent:</b> given on ${new Date().toISOString().slice(0, 10)} via ${escapeHtml(b.page) || 'the website'}<br><b>Source:</b> ${escapeHtml(b.source) || 'direct'}</div>`).catch(() => false);
  if (!added && !noted) return json(res, 502, { error: 'That didn’t go through. Please try again in a minute.' });
  return json(res, 200, { ok: true });
};
