# Pondview waiver and email setup

## Database and deployment

Cloudflare Pages: build command `npm run build`, output `dist`, production branch `main`, repository root blank. Keep D1 binding `WAIVERS` and secret `CHECKIN_PASSWORD`. Preview must use its own database and secrets. The first authenticated staff visit or valid new signing after deployment atomically upgrades the original D1 database; invalid legacy contact values are replaced with empty values, while all signed snapshots, dates and codes are preserved. The upgrade renames both contact columns to email. D1 Time Travel retains prior snapshots for the applicable recovery window. Use SQL migration 0002 only as a reference; do not re-run after the automatic migration. For a fresh DB run 0001 first. A legacy record remains searchable by name/code; ask the customer to sign again with their email when needed. Never assign guessed email addresses.

## Brevo (free plan only)

1. Sign up at https://www.brevo.com/ on Free (300 emails/day total, including receipts, confirmations and campaigns). No paid add-ons or SMS.
2. In Brevo Settings > Senders, Domains & Dedicated IPs, authenticate `pondviewpb.com`. Add the exact Brevo-provided DNS verification and DKIM records in Cloudflare DNS. Follow Brevo's DMARC instructions using the existing DMARC record if present. Do not remove Cloudflare's inbound email routing MX/SPF records. Create and verify sender Pondview Pickleball <support@pondviewpb.com>.
3. Create a dedicated API key in Brevo. In Cloudflare Pages project Settings > Variables and Secrets, add secret `BREVO_API_KEY` in Production. Never commit or paste the key into chat. Redeploy to apply.
4. In Brevo Contacts > Lists, create **Pondview monthly offers**. Note its numeric list ID. In Marketing > Templates > Email create/activate a double opt-in template using `emails/confirm-subscription.html` (or equivalent Brevo template with the required `{{ params.DOIurl }}` link). Note template ID.
5. Add Production variables `BREVO_MARKETING_LIST_ID` and `BREVO_DOI_TEMPLATE_ID` using these IDs. Redeploy. Leave unset until the confirmation template and list are ready.

Without credentials, signing still succeeds and explicitly states that email delivery is unavailable. With credentials the receipt email is requested only after D1 saves the waiver, includes a signed PDF attachment, and never contains advertising. The first waiver for a new email address includes a welcome greeting and practical first-visit information with a booking link; renewals and additional participants use the standard receipt. The optional checkbox requests a second email for double opt-in; the customer must confirm before joining the marketing list. Existing waiver records are not subscribed retroactively. The app records opt-in requests separately; Brevo maintains actual subscriptions and unsubscribes. A daily automated send ceiling of 240 attempts and per-address limits help conserve the free quota. Brevo enforces the account quota across campaigns. Review transactional logs for delivery/bounces.

## Monthly promotion

Use Brevo Marketing > Campaigns > Create email campaign. Select only the confirmed Pondview monthly offers list. Import the HTML code in `emails/monthly-promotion.html`, replace all bracketed placeholders with approved offers, dates and terms, and keep `{{ unsubscribe }}` and the automatic copyright year (`{{ time_now|time_in_location:"Asia/Manila"|date:"2006" }}`) intact. If you previously imported an older template into Brevo, replace it once with the updated HTML. Set subject, preview, send yourself a test and schedule the approved campaign manually. Do not use the waiver database as a marketing list. Reserve sufficient daily quota for waiver receipts. Add your actual business identity/address in campaign settings if required. Never schedule an unapproved discount.

## Owner verification

Visit /waiver/ and sign using a test name and email that you control. Confirm the email receipt and attachment, then renew using the same name and email (same PV code, renewed dates). Try with optional checkbox selected and verify that the subscription requires the link. In /api/checkin verify name, email and code search and old records. Confirm on preview first wherever possible. Keep existing legal terms and snapshots, limit staff access, and retain records only as necessary; direct privacy requests to support@pondviewpb.com.

Future wording changes: edit waiver/build.py, update the version, regenerate the HTML and JSON together and commit. Keep historical signatures intact.
