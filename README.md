# NorthSideQuests

One-page portfolio and enquiry site for northsidequests.com. Astro (static) + Cloudflare Pages Functions + D1.
Same design family as poolsideconvo.com: Inter Tight + JetBrains Mono, teal / aqua / rust, light-first.

## Develop

```bash
npm install
npm run dev          # site only, http://localhost:4321 (the contact form needs the full stack below)
npm run dev:full     # build + local D1 + Pages Functions on http://localhost:8788
```

For `dev:full`, put Cloudflare's always-pass test secret in `.dev.vars` (git-ignored):
`TURNSTILE_SECRET=1x0000000000000000000000000000000AA`

The code refuses that test secret on any host except localhost, so it cannot switch the spam check off on the live site by accident. Outside localhost it also requires Cloudflare to report one of this site's own hostnames.

## Files you will edit

| File | What |
|---|---|
| `src/pages/index.astro` | Hero text, the Work cards (`work` list at the top), contact section |
| `src/site.ts` | Place line, links to the other sites, Turnstile site key |
| `scripts/make-wordmark.py` | Draws the wordmark and favicon (`python3 scripts/make-wordmark.py`) |
| `functions/api/contact.ts` | Saves messages to D1, emails the owner if Resend is configured. Bodies over 20 KB get a 413 (also when sent without a length header). |

## Go-live checklist (you do the Cloudflare steps; type secrets yourself)

1. **GitHub:** create a repo (e.g. `northsidequests`), then `git add . && git commit && git push`.
2. **Database:** `npx wrangler d1 create northsidequests`, paste the id into `wrangler.toml`, then
   `npx wrangler d1 migrations apply DB --remote`.
3. **Turnstile:** Cloudflare dashboard > Turnstile > add a widget for `northsidequests.com` (add `www` and the
   `*.pages.dev` preview host too if you want the form to work there). Paste the **site key** into `src/site.ts`
   (replacing the test key). Keep the **secret key** for step 5.
4. **Pages:** Workers & Pages > Create > Pages > connect the repo. Framework Astro, build `npm run build`, output `dist`.
   Then Settings > Bindings: D1 database `DB` = `northsidequests`.
5. **Secrets** (Settings > Variables and Secrets, type them in the dashboard):
   - `TURNSTILE_SECRET`: the Turnstile secret key.
   - Optional email notification via Resend (create a Resend account, verify `northsidequests.com` there):
     `RESEND_API_KEY`, `NOTIFY_TO` (your inbox), `MAIL_FROM` (e.g. `NorthSideQuests <hello@northsidequests.com>`).
     Without these, messages are still saved; read them with
     `npx wrangler d1 execute DB --remote --command "SELECT * FROM messages ORDER BY id DESC"`.
6. **Domain:** Pages project > Custom domains > add `northsidequests.com` and `www.northsidequests.com`
   (DNS is already on Cloudflare), and redirect www to the apex.
7. **Check live:** `curl -I https://northsidequests.com`, send a real test message, confirm it is saved (and emailed).
8. **Then link the sites together:** poolsideconvo footer credit (`src/layouts/Base.astro`, `.vc-credit`) to
   `https://northsidequests.com` instead of the `mailto:`; a small credit link on commonwildcincy.org (Adam agreed).

## Copy still to confirm

The hero line, the "Web design" label and the Northside place line are drafts. Card descriptions only state
what is visible on the live sites.
