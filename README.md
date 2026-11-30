# shoresh — website

A static website (plain HTML, CSS and JavaScript, no build step needed to host it). Hebrew is the main site; English is under `/en/`.

## Structure

| Path | What it is |
| --- | --- |
| `index.html`, `collection.html`, `product.html`, `plans.html`, `plan.html`, `studio.html` | Hebrew site (root) |
| `en/…` | The same pages in English |
| `terms.html`, `privacy.html`, `accessibility.html` | Legal pages (Hebrew), linked from every page |
| `404.html` | "Page not found" |
| `assets/site-data.js` | **All settings and content: products, plans, prices, photos, forms, payments** |
| `assets/forms.js` | Form validation and sending |
| `assets/checkout.js` | Payments connection point |
| `assets/site.js`, `assets/model3d.js`, `assets/a11y.js`, `assets/style.css` | Page logic, 3D models, accessibility menu, styles |
| `photos/` | Your photos (see `photos/README.md`) |
| `tools/photo-tool.html` | Offline tool that resizes and names photos and writes the code for you |
| `google-sheets/` | Order system for Google Sheets: `Code.gs` + Hebrew setup guide |
| `netlify.toml`, `.nojekyll` | Hosting settings for Netlify / GitHub Pages |

Product and plan pages are one template each: `product.html#oak-bed`, `plan.html#pergola-kit`.
Shop links by room: `collection.html#bedroom`, `#outdoor`, `#kitchen`, `#living`, `#dining`, `#gifts`.
Plan filters: `plans.html#garden`, `#beginner`, `#afternoon`, `#drill`.

## 1. Forms (order + newsletter)

Forms validate on their own; to actually receive submissions, choose one provider in `SITE.forms` (`assets/site-data.js`):

| Provider | Works on | Setup |
| --- | --- | --- |
| `formspree` | GitHub Pages + Netlify | Create two forms at formspree.io ("order", "newsletter"), paste each form ID |
| `web3forms` | GitHub Pages + Netlify | Get a free access key at web3forms.com (sent to your email), paste it |
| `sheets` (**recommended**) | GitHub Pages + Netlify | Your own Google Sheet with orders, newsletter, email alerts and work-order PDFs with cut lists. Follow `google-sheets/SETUP.md` and paste the Web app URL |
| `netlify` | Netlify only | Nothing to paste: the forms are already marked for Netlify. Submissions appear in Netlify → Forms; turn on email notifications there |

Both forms include a hidden spam trap. The newsletter requires an explicit consent tick (Israeli anti-spam law).
After connecting, send a test from each form.

### Products come from the Google Sheet

With `SITE.products.source: 'sheet'` and the `sheets` form provider connected, the shop shows only the products in the Sheet's "מוצרים" tab (`assets/products.js` loads them via `?action=products`, cached 10 min in the Sheet and 5 min in the browser). Each product has a fixed size and price; there are no size fields in the order form. The `PRODUCTS` list in `site-data.js` holds examples, used only while no Sheet URL is set or with `source: 'file'`.

### Orders, coupons and shipping (`SITE.orders`, `SITE.coupons`, `SITE.shipping`)

- `orders.open: false` closes ordering site-wide (banner + WhatsApp waitlist instead of forms). `closedFrom`/`closedUntil` (YYYY-MM-DD, inclusive) schedule a closure. `approval: 'manual'` keeps every order waiting for your approval (status **אושר** in the Sheet emails the customer the total and payment link); `'auto'` shows a pay button on products that have a payment link.
- Coupon **codes live in the Google Sheet** (tab "קופונים": type, value, dates, max uses, minimum, applies-to), never in the public site. The site checks a code via the Web app (`?action=coupon`), and the Sheet re-checks and counts it on submit. Needs the `sheets` provider; `coupons.enabled: false` hides the field.
- `shipping.zones[].price`: number in ₪, `0` = free, `null` = "confirmed with you" (current default). Also `freeAbove`, `pickup`, `note`.
- Full guide: `google-sheets/SETUP.md`.

## 2. Payments (prepared, not connected)

`SITE.payments` in `assets/site-data.js` decides what every Buy / Order button does. No page changes are needed to connect a provider.

**Plans (digital):** set `payments.digital.provider` and fill each plan's `checkout`:
- `payhip` → `checkout.payhipId` (the code at the end of the Payhip product link)
- `link` / `stripe-link` / `lemonsqueezy` → `checkout.url` (the product's checkout link)
- `none` → buttons show "Coming soon"

**Finished furniture (Israel):** `payments.physical.provider`
- `enquiry` (default) → order form + WhatsApp; you confirm details and send a payment link
- `link` → each product's `checkout.url` (a payment page from an Israeli provider such as Grow, PayPlus or Cardcom) adds a "Pay now" button

Prices: set `price` on each plan/product (number, no currency sign). Empty = "Price soon" / "Price on request".
Every purchase click fires a `checkout:start` browser event, ready for analytics later.

Card details never touch this site: they are entered on the provider's secure page.

## 3. Photos

1. Open `tools/photo-tool.html` in your browser (double-click the file).
2. Choose the product, drop the photos, write a description for each in Hebrew and English.
3. Download the resized photos into `photos/products/` and paste the generated code into that product's `photos: []` in `site-data.js`.

Room photos: `SHOP.rooms[].photo`. Hero, studio and maker photos: `SITE.photos`. Missing or broken files fall back to the labelled placeholder.

## 4. Hosting

**GitHub Pages (now):** upload everything in this folder (including `en/`, `assets/`, `photos/`, `tools/`) to the repository root → Settings → Pages → `main` / `(root)`.
GitHub Pages' policy does not allow sites that are primarily for e-commerce, so move before selling.

**Netlify (before selling):** Add new project → Deploy manually → drag this folder. Then connect your domain.

## Before going live

See the checklist document "רשימת בדיקות לפני עלייה לאוויר": manual accessibility tests, legal details, lawyer review, test purchase.
