// Shared helpers for lead notifications. Files starting with "_" are not public routes on Vercel.
// Environment variables:
//   RESEND_API_KEY, FROM_EMAIL, LEAD_TO_EMAIL                   email notifications
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, ALERT_TO_PHONE   text message alerts

const timeout = (ms) => AbortSignal.timeout(ms);
const escapeHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
const cleanPhone = (v) => { const d = String(v || '').replace(/[^\d+]/g, ''); return d.replace(/\D/g, '').length >= 10 ? d : ''; };

async function sendEmail(to, subject, html, replyTo) {
  if (!process.env.RESEND_API_KEY || !process.env.FROM_EMAIL || !to) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.FROM_EMAIL, to: [to], subject, html, reply_to: replyTo || undefined }),
    signal: timeout(10000)
  });
  return r.ok;
}

// Sends a text to ALERT_TO_PHONE through Twilio. Keeps messages short so they arrive as one text.
async function sendText(body) {
  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from, ALERT_TO_PHONE: to } = process.env;
  if (!sid || !token || !from || !to) return false;
  const r = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + token).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ From: from, To: to, Body: body.slice(0, 600) }),
    signal: timeout(10000)
  });
  return r.ok;
}

const json = (res, code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };
const readBody = (req) => { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } } return b || {}; };

module.exports = { sendEmail, sendText, escapeHtml, isEmail, cleanPhone, json, readBody, timeout };
