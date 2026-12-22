// Contact form: emails the message to LEAD_TO_EMAIL and texts ALERT_TO_PHONE.
const { sendEmail, sendText, escapeHtml, isEmail, cleanPhone, json, readBody } = require('./_notify');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  const b = readBody(req);
  if (b.company) return json(res, 400, { error: 'Something went wrong. Please try again.' }); // honeypot
  const name = String(b.name || '').trim().slice(0, 120);
  const visitor = String(b.email || '').trim();
  const phone = cleanPhone(b.phone);
  if (!name) return json(res, 400, { error: 'Please add your name so I know who to reply to.' });
  if (!isEmail(visitor)) return json(res, 400, { error: 'Please enter a valid email so I can reply.' });

  const site = String(b.site || '').trim().slice(0, 300);
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7"><h2 style="margin:0 0 10px">New website enquiry</h2>
    <b>Name:</b> ${escapeHtml(name)}<br><b>Email:</b> ${escapeHtml(visitor)}<br><b>Phone:</b> ${escapeHtml(phone) || '–'}<br>
    <b>Business:</b> ${escapeHtml(b.business) || '–'}<br><b>Website:</b> ${escapeHtml(site) || '–'}<br><b>Interested in:</b> ${escapeHtml(b.plan) || '–'}<br>
    <b>Source:</b> ${escapeHtml(b.source) || 'direct'}<br><b>First page seen:</b> ${escapeHtml(b.landing) || '–'}<br><br>
    <b>Message:</b><br>${escapeHtml(b.message).replace(/\n/g, '<br>') || '–'}</div>`;

  const [mailed, texted] = await Promise.all([
    sendEmail(process.env.LEAD_TO_EMAIL, 'New enquiry: ' + (b.business || name), html, visitor).catch(() => false),
    sendText(`New enquiry: ${name}${b.business ? ' (' + b.business + ')' : ''}\nPhone: ${phone || 'not given'}\nEmail: ${visitor}${site ? '\nSite: ' + site : ''}${b.plan ? '\nWants: ' + b.plan : ''}`).catch(() => false)
  ]);
  if (!mailed && !texted) return json(res, 502, { error: 'Your message didn’t send. Please try again in a minute.' });
  return json(res, 200, { ok: true });
};
