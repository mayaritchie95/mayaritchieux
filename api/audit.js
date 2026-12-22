// Free website audit: runs privately on Vercel so visitors never see which services power it.
// Environment variables (Vercel > Project > Settings > Environment Variables):
//   PSI_API_KEY     your performance-testing API key (see README.md)
//   RESEND_API_KEY  for emailing the report and your lead notification
//   FROM_EMAIL      e.g. "Maya Ritchie <audit@yourdomain.ca>" (a domain verified in Resend)
//   LEAD_TO_EMAIL   the inbox where lead notifications go
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM, ALERT_TO_PHONE   text alerts for new leads
//   CONTACT_EMAIL   the address shown in the footer of report emails (defaults to LEAD_TO_EMAIL)

const UA = 'Mozilla/5.0 (compatible; MayaRitchieUX-Audit/1.0)';

const METRICS = [
  ['first-contentful-paint', 'First Impression', 'When visitors first see something on screen'],
  ['largest-contentful-paint', 'Main Content Loaded', 'When the biggest part of the page appears'],
  ['total-blocking-time', 'Responsiveness', 'How long the page freezes while loading'],
  ['cumulative-layout-shift', 'Visual Stability', 'How much the layout jumps around']
];

// Plain-English names for the most common issues
const FRIENDLY = {
  'uses-optimized-images': ['Shrink and modernise your images', 'Large photos are slowing your pages down, especially on phones.'],
  'modern-image-formats': ['Use modern image formats', 'Newer image formats load much faster with no visible difference.'],
  'uses-responsive-images': ['Serve the right image size', 'Phones are downloading images sized for big desktop screens.'],
  'offscreen-images': ['Load images only when needed', 'Images further down the page load before visitors ever reach them.'],
  'render-blocking-resources': ['Let the page appear sooner', 'Some files block the page from showing until they finish loading.'],
  'unused-javascript': ['Load less code up front', 'Scripts that aren’t needed right away are delaying your page.'],
  'unused-css-rules': ['Trim unused styling', 'The page downloads design code it never uses.'],
  'unminified-javascript': ['Compress your site’s code', 'Code files are larger than they need to be.'],
  'unminified-css': ['Compress your site’s styling', 'Styling files are larger than they need to be.'],
  'server-response-time': ['Speed up your hosting', 'Your server takes a while to respond before anything loads.'],
  'uses-text-compression': ['Turn on compression', 'Files are sent uncompressed, which wastes time on mobile data.'],
  'efficient-animated-content': ['Replace heavy animations', 'Animated images are large; video formats are far lighter.'],
  'third-party-summary': ['Review third-party add-ons', 'Chat widgets, trackers and embeds are slowing the page.'],
  'font-display': ['Show text while fonts load', 'Text stays invisible until custom fonts finish downloading.'],
  'color-contrast': ['Make text easier to read', 'Some text doesn’t stand out enough from its background.'],
  'image-alt': ['Describe your images', 'Search engines and screen readers can’t tell what some images show.'],
  'link-name': ['Label your links and buttons', 'Some links or buttons have no readable name.'],
  'button-name': ['Label your buttons', 'Some buttons have no readable name for screen readers.'],
  'meta-description': ['Write a search description', 'Without one, Google picks its own snippet for your listing.'],
  'document-title': ['Add a page title', 'Your page is missing the title shown in search results.'],
  'link-text': ['Use descriptive link text', 'Links like “click here” don’t tell Google or visitors much.'],
  'is-crawlable': ['Let Google see this page', 'This page is set to be hidden from search results.'],
  'viewport': ['Make it fit phone screens', 'The page isn’t set up to scale properly on mobile.'],
  'tap-targets': ['Make buttons easier to tap', 'Some buttons and links are too small or close together on phones.']
};

const { sendEmail, sendText, escapeHtml, isEmail, cleanPhone, json, readBody, timeout } = require('./_notify');

function normalise(raw) {
  let u = String(raw || '').trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try {
    const x = new URL(u);
    if (!x.hostname.includes('.') || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(x.hostname)) return null;
    return x;
  } catch { return null; }
}

function registrable(host) {
  const p = host.replace(/^www\./, '').split('.');
  if (p.length > 2 && p[p.length - 1].length === 2 && ['co', 'com', 'org', 'net', 'gov', 'ac', 'on', 'qc', 'bc', 'ab'].includes(p[p.length - 2])) return p.slice(-3).join('.');
  return p.slice(-2).join('.');
}

async function runPerformance(target) {
  const q = new URLSearchParams({ url: target, strategy: 'mobile' });
  ['performance', 'accessibility', 'best-practices', 'seo'].forEach((c) => q.append('category', c));
  if (process.env.PSI_API_KEY) q.set('key', process.env.PSI_API_KEY);
  const r = await fetch('https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' + q, { signal: timeout(55000) });
  if (!r.ok) throw new Error('perf ' + r.status);
  const data = await r.json();
  const lh = data.lighthouseResult;
  const cat = lh.categories;
  const s = (k) => Math.round(((cat[k] && cat[k].score) || 0) * 100);
  const audits = lh.audits;
  const metrics = METRICS.map(([id, label, help]) => ({ label, help, value: (audits[id] && audits[id].displayValue) || '–', score: Math.round(((audits[id] && audits[id].score) || 0) * 100) }));
  const opp = Object.values(audits)
    .filter((a) => a.details && a.details.type === 'opportunity' && a.score !== null && a.score < 0.9)
    .sort((a, b) => (b.details.overallSavingsMs || 0) - (a.details.overallSavingsMs || 0));
  const extra = ['color-contrast', 'image-alt', 'meta-description', 'document-title', 'link-name', 'button-name', 'link-text', 'is-crawlable', 'viewport', 'tap-targets']
    .map((id) => audits[id]).filter((a) => a && a.score !== null && a.score < 1);
  const seen = new Set();
  const fixes = [...opp, ...extra].filter((a) => { if (seen.has(a.id)) return false; seen.add(a.id); return true; })
    .slice(0, 6)
    .map((a) => FRIENDLY[a.id] ? { title: FRIENDLY[a.id][0], detail: FRIENDLY[a.id][1] } : { title: a.title, detail: 'Worth looking at to improve your score.' });
  const shot = audits['final-screenshot'] && audits['final-screenshot'].details && audits['final-screenshot'].details.data;
  return { scores: { performance: s('performance'), accessibility: s('accessibility'), bestPractices: s('best-practices'), seo: s('seo') }, metrics, fixes, screenshot: shot || null };
}

async function runSiteChecks(target) {
  const checks = [];
  const res = await fetch(target.href, { redirect: 'follow', headers: { 'User-Agent': UA }, signal: timeout(12000) });
  const finalUrl = new URL(res.url || target.href);
  const html = (await res.text()).slice(0, 600000);
  const h = res.headers;

  // Security
  checks.push({ group: 'Security', label: 'Secure connection (HTTPS)', status: finalUrl.protocol === 'https:' ? 'good' : 'bad', detail: finalUrl.protocol === 'https:' ? 'Visitors see the padlock in their browser.' : 'Your site isn’t secure, and browsers warn visitors about it.' });
  try {
    const plain = await fetch('http://' + finalUrl.host + '/', { redirect: 'manual', headers: { 'User-Agent': UA }, signal: timeout(8000) });
    const loc = plain.headers.get('location') || '';
    const ok = plain.status >= 300 && plain.status < 400 && loc.startsWith('https://');
    checks.push({ group: 'Security', label: 'Insecure visits are redirected', status: ok ? 'good' : 'bad', detail: ok ? 'Anyone typing http:// is sent to the secure version.' : 'Typing http:// can still load an unsecured version of your site.' });
  } catch { /* skip if the plain version can't be reached */ }
  const sec = ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'referrer-policy', 'permissions-policy'].filter((k) => h.get(k)).length;
  checks.push({ group: 'Security', label: 'Protective security settings', status: sec >= 4 ? 'good' : sec >= 2 ? 'warn' : 'bad', detail: sec + ' of 5 recommended protections are switched on.' });

  // Search basics
  const title = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim();
  const desc = (html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i) || [])[1] || '';
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  const og = /<meta[^>]+property=["']og:image["']/i.test(html);
  const ld = /application\/ld\+json/i.test(html);
  checks.push({ group: 'Search Basics', label: 'Page title', status: title ? (title.length >= 20 && title.length <= 65 ? 'good' : 'warn') : 'bad', detail: title ? '“' + title.slice(0, 90) + '” (' + title.length + ' characters)' : 'Missing. This is the headline of your Google listing.' });
  checks.push({ group: 'Search Basics', label: 'Search description', status: desc ? (desc.length >= 70 && desc.length <= 170 ? 'good' : 'warn') : 'bad', detail: desc ? desc.length + ' characters. ' + (desc.length < 70 ? 'A little short to sell the click.' : desc.length > 170 ? 'Long enough that Google will cut it off.' : 'A good length.') : 'Missing, so Google writes its own snippet for you.' });
  checks.push({ group: 'Search Basics', label: 'One clear main heading', status: h1 === 1 ? 'good' : 'warn', detail: h1 === 1 ? 'Your homepage has a single main heading.' : h1 === 0 ? 'No main heading, so Google has to guess what the page is about.' : h1 + ' main headings compete with each other.' });
  checks.push({ group: 'Search Basics', label: 'Social share preview', status: og ? 'good' : 'warn', detail: og ? 'Links shared on social media show a preview image.' : 'Links shared on Facebook or LinkedIn show no image.' });
  checks.push({ group: 'Search Basics', label: 'Business details for Google', status: ld ? 'good' : 'bad', detail: ld ? 'Structured data is in place to describe your business.' : 'No structured data telling Google your hours, address and services.' });
  try {
    const [sm, rb] = await Promise.all([
      fetch(finalUrl.origin + '/sitemap.xml', { headers: { 'User-Agent': UA }, signal: timeout(6000) }),
      fetch(finalUrl.origin + '/robots.txt', { headers: { 'User-Agent': UA }, signal: timeout(6000) })
    ]);
    const robots = rb.ok ? await rb.text() : '';
    const hasSitemap = sm.ok || /sitemap:/i.test(robots);
    checks.push({ group: 'Search Basics', label: 'Sitemap', status: hasSitemap ? 'good' : 'warn', detail: hasSitemap ? 'Found, so Google can find all your pages.' : 'Not found. A sitemap helps Google find every page.' });
  } catch { /* ignore */ }
  return { checks, host: finalUrl.hostname };
}

async function runDomain(host) {
  const d = registrable(host);
  const r = await fetch('https://rdap.org/domain/' + d, { headers: { Accept: 'application/rdap+json' }, redirect: 'follow', signal: timeout(8000) });
  if (!r.ok) return null;
  const j = await r.json();
  const ev = (j.events || []).find((e) => /expir/i.test(e.eventAction));
  if (!ev) return null;
  const days = Math.round((new Date(ev.eventDate) - Date.now()) / 86400000);
  return { group: 'Domain', label: 'Domain renewal', status: days > 90 ? 'good' : days > 30 ? 'warn' : 'bad', detail: days > 0 ? d + ' renews in ' + days + ' days (' + new Date(ev.eventDate).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' }) + '). Make sure auto-renew is on.' : d + ' appears to have expired.' };
}

function reportEmail(d, name) {
  const contact = escapeHtml(process.env.CONTACT_EMAIL || process.env.LEAD_TO_EMAIL || '');
  const s = d.scores, overall = s ? Math.round((s.performance + s.accessibility + s.bestPractices + s.seo) / 4) : null;
  const row = (l, v) => `<tr><td style="padding:8px 0;color:#5E566B">${l}</td><td style="padding:8px 0;text-align:right;font-weight:700">${v}</td></tr>`;
  return `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;color:#261E33">
  <p style="font-size:16px">Hi${name ? ' ' + escapeHtml(name) : ''},</p>
  <p style="font-size:16px;line-height:1.6">Thanks for requesting a free audit of <b>${escapeHtml(d.url)}</b>. Here’s your summary.</p>
  ${overall !== null ? `<div style="background:#33245C;color:#fff;border-radius:16px;padding:24px;margin:20px 0"><div style="font-size:13px;letter-spacing:2px;color:#E3C77E">OVERALL SCORE</div><div style="font-size:48px;font-weight:700">${overall}<span style="font-size:20px;color:#D7CDE6"> / 100</span></div></div>
  <table style="width:100%;border-collapse:collapse;font-size:15px">${row('Speed', s.performance)}${row('Accessibility', s.accessibility)}${row('Best Practices', s.bestPractices)}${row('Search Basics', s.seo)}</table>` : ''}
  ${d.fixes && d.fixes.length ? `<h3 style="margin:28px 0 8px;font-size:18px">What I’d fix first</h3><ol style="padding-left:20px;font-size:15px;line-height:1.6">${d.fixes.slice(0, 5).map((f) => `<li><b>${escapeHtml(f.title)}</b><br><span style="color:#5E566B">${escapeHtml(f.detail)}</span></li>`).join('')}</ol>` : ''}
  <p style="font-size:16px;line-height:1.6;margin-top:24px">Want these fixed, or a personal video walkthrough of your site? Just reply to this email. It’s free, and there’s no obligation.</p>
  <p style="font-size:16px">Maya</p>
  <hr style="border:0;border-top:1px solid #E8DFCC;margin:28px 0">
  <p style="font-size:12px;color:#8A8296;line-height:1.5">Maya Ritchie UX · Niagara, Ontario, Canada${contact ? ' · ' + contact : ''}<br>You’re receiving this because you requested a website audit. Reply “unsubscribe” and you won’t hear from me again.</p></div>`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  const body = readBody(req);
  if (body.company) return json(res, 400, { error: 'Something went wrong. Please try again.' }); // honeypot
  const target = normalise(body.url);
  const visitor = String(body.email || '').trim();
  const phone = cleanPhone(body.phone);
  if (!target) return json(res, 400, { error: 'Please check the website address and try again.' });
  if (!isEmail(visitor)) return json(res, 400, { error: 'Please enter a valid email so I can send your audit.' });

  const [perf, site] = await Promise.allSettled([runPerformance(target.href), runSiteChecks(target)]);
  let domain = null;
  try { domain = await runDomain(site.status === 'fulfilled' ? site.value.host : target.hostname); } catch { /* ignore */ }

  const out = { url: target.origin + target.pathname.replace(/\/$/, ''), emailed: false, scores: null, metrics: [], fixes: [], screenshot: null, checks: [] };
  if (perf.status === 'fulfilled') Object.assign(out, perf.value);
  if (site.status === 'fulfilled') out.checks = site.value.checks;
  if (domain) out.checks.push(domain);

  // Always send the lead notification, even if the audit itself failed
  const overall = out.scores ? Math.round((out.scores.performance + out.scores.accessibility + out.scores.bestPractices + out.scores.seo) / 4) : 'audit failed';
  const lead = `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7"><h2 style="margin:0 0 10px">New audit lead</h2>
    <b>Name:</b> ${escapeHtml(body.name) || '–'}<br><b>Email:</b> ${escapeHtml(visitor)}<br><b>Phone:</b> ${escapeHtml(phone) || '–'}<br><b>Business:</b> ${escapeHtml(body.business) || '–'}<br>
    <b>Website:</b> ${escapeHtml(out.url)}<br><b>Overall score:</b> ${overall}<br>
    <b>Wants website tips:</b> ${body.tips ? 'Yes' : 'No'}<br><b>Source:</b> ${escapeHtml(body.source) || 'direct'}<br><b>First page seen:</b> ${escapeHtml(body.landing) || '–'}</div>`;
  const sms = `New audit lead: ${body.name || 'someone'}${body.business ? ' (' + body.business + ')' : ''}\nPhone: ${phone || 'not given'}\nEmail: ${visitor}\nSite: ${target.hostname}\nScore: ${overall}`;
  await Promise.all([
    sendEmail(process.env.LEAD_TO_EMAIL, 'New audit lead: ' + (body.business || target.hostname), lead, visitor).catch(() => false),
    sendText(sms).catch(() => false)
  ]);

  if (!out.scores) return json(res, 502, { error: 'I couldn’t reach that website just now. Please check the address, or try again in a minute. I’ve been notified and can run it for you by hand.' });

  try { out.emailed = await sendEmail(visitor, 'Your website audit: ' + target.hostname, reportEmail(out, body.name), process.env.LEAD_TO_EMAIL); } catch { out.emailed = false; }
  return json(res, 200, out);
};
