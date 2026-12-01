# Automatic social posting

When a blog post or project is published for the first time in WordPress, it's
shared to the Every Day Digital Facebook Page, Instagram and LinkedIn company
page. Captions are simple templates (headline, summary, link) unless
`ANTHROPIC_API_KEY` is set, in which case Claude writes them from the item's
own text.

```
WordPress "Publish"  (first time only, or when a scheduled post goes live)
  → EDD Social Share mu-plugin waits ~60 seconds (WP-Cron), then
  → POST https://everydaydigital.co.nz/api/social
      { type: "post" | "project", title, excerpt, text, url, image, tags, landing }
  → three captions (LinkedIn / Facebook / Instagram): templates, or Claude's
  → links tagged with UTM parameters, plus the matching landing page's line
  → posts to each channel that's set up
  → result + captions saved on the WordPress item ("Share on social" box)

Vercel Cron, daily at 20:00 UTC (about 9am NZ)
  → GET /api/social/scheduled
  → shares each landing page that's due in lib/social/schedule.ts
```

The steps are in `lib/social/share.ts`, used by both routes.

## Landing pages and UTM tags

**Every link is tagged** (`lib/social/utm.ts`), so Google Analytics shows
which channel and which post each visit came from (Reports → Acquisition →
Traffic acquisition, with "Session campaign" or "Session manual ad content"
as a secondary dimension):

| Parameter      | Value                                                                                |
| -------------- | ------------------------------------------------------------------------------------ |
| `utm_source`   | `facebook`, `linkedin` or `instagram`                                                |
| `utm_medium`   | `social`                                                                             |
| `utm_campaign` | what was shared: `blog-<slug>`, `project-<slug>` or `lp-<slug>`                      |
| `utm_content`  | `landing-page` on the landing page line under a post; not set on the post's own link |

Facebook's link preview card may open the page's canonical address without
the tags (it follows the page's `og:url`). The link in the caption text keeps
them, and untagged clicks from Facebook still show in Analytics as
`facebook.com / referral` (Organic Social).

**Blog posts and projects link to the matching landing page.** Under the
post's own link, Facebook and LinkedIn captions get the landing page's call
to action and its link (`social.cta` in `lib/landing.ts`), for example
"Planning an online store? Here's how we set them up: …/lp/online-store?…".
Instagram captions can't hold links, so they don't. Which page:

- the **Landing page link** setting in the WordPress "Share on social" box:
  a specific page, **None**, or **Automatic** (the default);
- Automatic matches the subject from the tags, title, summary and text
  (`lib/social/landing-links.ts`): eCommerce, WooCommerce, Shopify, stores
  and point-of-sale point to **Online store**; WordPress, web design and
  websites to **WordPress website**; SEO, AI search, speed and audits to
  **Website review**. Posts that aren't clearly about one (a custom portal, a
  game) get no line.

The box shows which page was linked after each share. The landing page line
doesn't count as a share of that page for the six-month rule.

**Landing pages are shared every three months** (`lib/social/schedule.ts`):
WordPress website from 8 Dec 2026, Website review from 15 Dec and Online
store from 22 Dec, so one goes out each week for three weeks, then the usual
blog and project posts carry on until the next round in March, June and
September. Each round uses the page's next caption (`social.posts` in
`lib/landing.ts`, four each), so the wording changes every time; after the
fourth it starts again. Add more captions to a page to stretch that out, or
change `ROTATION` to move the dates. The link's `utm_content` says which
caption ran (`wording-1` … `wording-4`), so you can compare them in
Analytics.

- The cron needs `CRON_SECRET` in Vercel (any long random string; Vercel
  sends it with each run). Without it, nothing is posted.
- A missed day catches up for three days; anything older is skipped.
- Landing pages have a two-month repost gap instead of six, so a page is
  never posted twice in a round, but the three-monthly rounds go out.
- To share one straight away, POST `{ "type": "landing", "landing": "<slug>",
"variant": 0 }` to `/api/social` with the `SOCIAL_WEBHOOK_SECRET` bearer
  token.

- **Test mode is on until you set `SOCIAL_LIVE=1`.** Captions are written and shown
  in the WordPress box, nothing is posted. Publish a test post, read the captions,
  then switch it on.
- `ANTHROPIC_API_KEY` is optional, and currently not set. Without it, or if
  Claude's call fails or declines, template captions are used: "New on the
  blog" or "New project", the title, the summary (WordPress's "[…]" removed,
  cut to whole sentences within 280 characters) and the link. With it,
  `SOCIAL_MODEL` picks the model (default `claude-sonnet-5-5`, about 1–2 US
  cents a post).
- Untick **Share on social when published** in the editor to skip an item.
- **Share again now** in the same box re-sends an item straight away. It is shown to Editors and Administrators only (the `edit_others_posts` capability), since it posts to the company accounts again.
- Updates never re-post. From WordPress, only blog posts and projects are shared; landing pages go out on the schedule.
- **Six-month rule:** an item whose link was posted to the Facebook Page in the
  last six months (two months for a landing page) isn't posted again, even with **Share again now**, and the
  box says when it can be. The Page's own posts are the record (read with
  `pages_read_engagement`), so links shared by hand count too. If the Page
  can't be read, nothing is posted. The rule lives in `lib/social/repost.ts`.
- Each channel is optional: leave its variables out and it's skipped.
- Instagram needs a **JPEG** featured image (its API rejects PNG/WebP). Projects
  with a PNG screenshot are posted to Facebook and LinkedIn only.
- LinkedIn hashtags are real, clickable hashtags. The link preview uses the
  featured image only when it's hosted on the CMS.

## 1. Facebook: turn the profile into a Page

The current Facebook presence is a personal profile. Meta's API can only post to
**Pages**, and Meta's rules don't allow a business to run as a profile.

1. Log in to the profile, open the menu, and look for **"Create a Page from your
   profile"** (Meta has moved this a few times; searching Facebook Help for
   "convert profile to Page" finds the current link).
2. Pick up to three categories (e.g. Website Designer, Web Hosting Service,
   Software Company).
3. Choose which friends/followers to move across as Page followers, and which
   photos and videos to bring.
4. Submit. You end up with the new Page **and** a fresh personal profile that
   manages it. Check the Page's username (www.facebook.com/<username>) and, if
   it changes, update `SITE.social.facebook` in `lib/site.ts`.
5. Fill in the Page: About, services, website, phone, hours, and the same
   name/address/phone as everywhere else.

## 2. Instagram

1. In the Instagram app: Settings → Account type and tools → **Switch to
   professional account → Business**.
2. Link it to the new Facebook Page (Page settings → Linked accounts →
   Instagram).
3. While you're there, change the display name from "Everyday Digital" to
   **"Every Day Digital"** so it matches everything else.

## 3. Meta app and tokens

1. https://developers.facebook.com → My Apps → Create app → type **Business**.
2. Add the products **Facebook Login for Business** and **Instagram Graph API**.
3. Generate a **long-lived Page access token** with these permissions:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`,
   `instagram_basic`, `instagram_content_publish`, `business_management`.
   (Graph API Explorer → get User token → exchange for long-lived → `GET /me/accounts`
   gives the Page token, which doesn't expire while the user token is valid.)
4. Note the **Page ID** (Page → About → Page transparency, or `/me/accounts`).
5. Get the **Instagram user ID**: `GET /{page-id}?fields=instagram_business_account`.
6. Your app can stay in development mode when only your own accounts are used.

Same pattern as the Home Office Space poster, so you can copy settings from there.

## 4. LinkedIn

1. https://www.linkedin.com/developers → Create app, associated with the
   **Every Day Digital** company page (you must be a page admin). Verify the app
   from the company page.
2. Products → request **Community Management API** (Development tier is enough
   for a handful of posts a week; it has daily call limits).
3. Auth → OAuth 2.0 scopes: `w_organization_social`, `r_organization_social`.
4. Generate an access token (the app's token generator). Tokens last 60 days —
   set a calendar reminder to regenerate, or ask for refresh-token access later.
5. Organization ID: the number in your company page admin URL
   (linkedin.com/company/<number>/admin).
6. `LINKEDIN_VERSION` is a YYYYMM date. LinkedIn supports each version for about a
   year; if posts fail with a version error, set it to a recent month.

## 5. Install and switch on

1. Vercel → Settings → Environment Variables (Production): add everything in the
   "Social posting" block of `.env.example`. Leave `SOCIAL_LIVE` unset for now.
   Redeploy.
2. Upload `wpTheme/mu-plugins/edd-social.php` **and** `edd-common.php` (the
   shared helpers it loads) to `wp-content/mu-plugins/` on Cloudways. Without
   `edd-common.php` WordPress stops with a fatal error.
3. Add to `wp-config.php`:

   ```php
   define( 'EDD_SOCIAL_URL',    'https://everydaydigital.co.nz/api/social' );
   define( 'EDD_SOCIAL_SECRET', 'same value as SOCIAL_WEBHOOK_SECRET' );
   define( 'EDD_SITE_URL',      'https://everydaydigital.co.nz' );
   ```

4. Make sure WP-Cron runs. Cloudways: either leave WordPress's built-in cron on,
   or add a server cron job every 5 minutes:
   `wget -q -O - https://cms.everydaydigital.co.nz/wp-cron.php?doing_wp_cron >/dev/null 2>&1`
5. Publish a test post (or use **Share again now** on an existing one). After a
   minute, refresh the editor: the box shows the captions and "Test mode".
6. Happy with the captions? Set `SOCIAL_LIVE=1` in Vercel and redeploy.

## Other posts that aren't new content

The weekly blog idea routine is separate. For recurring posts (a service
spotlight, a testimonial, "get in touch"), the simplest route is a scheduled
task that calls `/api/social` with a hand-built payload: the same JSON as the
plugin sends, with the `Authorization: Bearer <SOCIAL_WEBHOOK_SECRET>` header.
It must include `type` (`"post"` or `"project"`), `title` and an absolute
`url`, or the route returns 400. Or use a scheduler like Buffer or Meta Business
Suite for those, and let this pipeline handle new content only.

## Troubleshooting

- WordPress box says "EDD_SOCIAL_URL / EDD_SOCIAL_SECRET not set": wp-config constants missing.
- WordPress box shows a 3xx status: `EDD_SOCIAL_URL` redirects. Use the exact final URL; WordPress doesn't follow redirects with the secret.
- `SOCIAL_WEBHOOK_SECRET is not configured` (HTTP 500): the secret isn't set in Vercel, so the route refuses every request.
- `Unauthorized` (HTTP 401): the two secrets don't match.
- `The site returned HTTP …`: the route didn't answer with its own JSON (a timeout or an error page from Vercel). Check the function logs.
- `type must be "post" or "project"` (HTTP 400): a hand-built payload is missing `type`.
- Facebook `(#200) ... permission`: the token is a user token, not a Page token, or lacks `pages_manage_posts`.
- Instagram "needs a JPEG featured image": set a .jpg featured image.
- Instagram "still processing the image after 20s": Instagram was slow to fetch the image. Use **Share again now** in a few minutes.
- Each call to Facebook, Instagram or LinkedIn is abandoned after 15 seconds, so one slow channel can't use up the route's 60-second limit.
- LinkedIn `HTTP 401`: token expired (60 days). Regenerate it.
- Nothing happens at all: WP-Cron isn't running (see step 5.4).
