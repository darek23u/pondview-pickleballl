# Pondview Pickleball website

## Where to make changes

Edit the source on GitHub. Cloudflare builds the site from `main`. Ignore `dist/` and the old top-level `App.tsx`, `main.tsx`, and `styles.css` copies.

| To change | Edit |
| --- | --- |
| Social links, email addresses, contact reasons, map, navigation and page titles | [lib/site.js](lib/site.js) |
| FAQ answers and Code of Conduct | [src/content.ts](src/content.ts) |
| Homepage and opening announcement | [src/App.tsx](src/App.tsx) |
| Play, Coach, Facility, About, Contact and Privacy | [src/Pages.tsx](src/Pages.tsx) |
| Shared header, footer and icons | [src/UI.tsx](src/UI.tsx) |
| Layout, colors and fonts | [src/styles.css](src/styles.css) |
| Waiver form, styles and confirmation | [waiver/index.html](waiver/index.html), [waiver/waiver.css](waiver/waiver.css), [waiver/sign.js](waiver/sign.js) |
| Staff desk and subscriber table | [functions/api/checkin.js](functions/api/checkin.js), [lib/marketing-desk.js](lib/marketing-desk.js) |
| Brevo lists and promotion cutoff | [lib/mailing.js](lib/mailing.js) |
| Receipt emails and PDFs | [lib/email.js](lib/email.js), [lib/waiver-pdf.js](lib/waiver-pdf.js) |

Example: change only the quoted URL after `INSTAGRAM` in `lib/site.js`. The next build updates the React footer and standalone waiver. Existing campaigns in Brevo are separate.

## Pages

- `/waiver/` — electronic participation agreement.
- `/privacy/` — privacy notice.

- `/` — compact homepage with the main scheduling link, page cards, Our Story, and the supplied Pondview banner.
- `/play/` — court rentals, open play, lessons and coaching.
- `/coach/` — Coach Byron’s college table tennis background, new RPO training photo, full-width class photo below the coach layout, and certificate opening in a new tab.
- `/facility/` — amenities, FAQs including lockers and the USA Pickleball skill matrix, and the exact court map at 15.371219, 119.955327 (9XC4+G7V, Iba, Zambales).
- `/about/` — our story.
- `/contact/` — inquiry form.
- `/code-of-conduct/` — club rules, with Safety first given priority.
- `/thank-you/` — return page after a successful form submission.

Header sections use internal page links. Facebook, Reclub, the certificate, and other external links open in a new tab. Instagram links to the Instagram homepage. Reclub is the court scheduler. The site keeps the round Pondview logo, dark and gold theme, mobile hamburger menu, and decorative palms.

## Contact form

The form posts to `functions/api/contact.js`. Brevo delivers inquiries to CONTACT_EMAIL. Keep the Turnstile site key in VITE_TURNSTILE_SITE_KEY and secrets in Cloudflare settings.

## Cloudflare Pages settings

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | Repository root (leave blank) |
| Build command | `npm run build` |
| Build output directory | `dist` |

Cloudflare rebuilds the site from source on deployment. Waiver email and database configuration instructions: [waiver/SETUP.md](waiver/SETUP.md).

## Local development and future edits

Use Node 24 for tests (built-in SQLite). Run `npm ci` and `npm run dev` to edit React pages. Use `npm run format` to apply the shared style and `npm run format:check` to check it without writing. Run `npm test` before publishing.

Set VITE_TURNSTILE_SITE_KEY for the build. Run `npm run build` and `npm run preview` to inspect the generated waiver and other static pages. Vite preview does not run Cloudflare Functions. Check the Cloudflare Pages deployment on the commit before checking the live site.
