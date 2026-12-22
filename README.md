# Maya Ritchie UX – Website

A static site with three small server functions (in `/api`) that run on Vercel.

## 1. Deploy
Upload this folder to Vercel (drag and drop, or push to GitHub and import it). Framework preset: **Other**. No build command.

## 2. Turn on the free audit, lead emails and text alerts
In Vercel go to **Project → Settings → Environment Variables** and add:

| Variable | What it's for | Where to get it |
|---|---|---|
| `PSI_API_KEY` | Runs the website audit | Google Cloud Console → enable "PageSpeed Insights API" → Credentials → Create API key (free) |
| `RESEND_API_KEY` | Emails reports and lead notifications | resend.com → API Keys (free tier) |
| `FROM_EMAIL` | Sender shown on report emails, e.g. `Maya Ritchie <audit@yourdomain.ca>` | Verify your domain in Resend first |
| `LEAD_TO_EMAIL` | The inbox that receives every lead | Your email |
| `CONTACT_EMAIL` | Address shown in the footer of report emails (optional) | Your email |
| `TWILIO_ACCOUNT_SID` | Text alerts | twilio.com → Console |
| `TWILIO_AUTH_TOKEN` | Text alerts | twilio.com → Console |
| `TWILIO_FROM` | The Twilio number texts come from, e.g. `+12895550123` | Buy a Canadian number in Twilio |
| `ALERT_TO_PHONE` | Your mobile number, e.g. `+19055550123` | Your phone |

Redeploy after adding them. Every audit and contact form submission then:
- texts you the person's name, phone, email and website,
- emails you the full details, including which page or campaign brought them in,
- emails the visitor their audit report.

## 3. Set your domain
The SEO tags, sitemap and robots.txt use `https://YOUR-DOMAIN.ca` as a placeholder. Search the files for `YOUR-DOMAIN.ca` and replace it with your real domain (or ask Claude to rebuild with it).

## 4. Tell Google about the site
Add the site to Google Search Console, verify it, and submit `/sitemap.xml`. Then link it from your Google Business Profile.

## Tracking campaigns
Add `?utm_source=...` (or `?ref=...`) to links you share, e.g. `yourdomain.ca/free-audit?utm_source=instagram`. The source is included in every lead notification.


## Tips Newsletter

The sign-up form on the Resources pages posts to `/api/subscribe`. It only accepts sign-ups with the consent box ticked (CASL). Each sign-up is emailed to `LEAD_TO_EMAIL`. To collect subscribers in a list automatically, create an Audience in Resend and add its ID as `RESEND_AUDIENCE_ID`.
