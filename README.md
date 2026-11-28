# shoresh — website

A static website (plain HTML, CSS and JavaScript, no build step) for selling woodworking plans,
with CSS-3D models and a step-by-step build simulation for every plan.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home (light): big lifestyle photo, shop by room, shop-the-room photo with product points, new pieces, studio, link to plans |
| `collection.html` | Finished pieces by room, ordered on WhatsApp. Room links: `collection.html#bedroom`, `#outdoor`, `#kitchen`, `#living`, `#dining`, `#gifts` |
| `plans.html` | Plans section (dark): 3D build simulation, catalogue with filters and search (`plans.html#garden`, `#beginner`), exploded view, pricing |
| `plan.html#plan-id` | One template for every plan page: build simulation, specs (mm / inches), buy box, steps, related plans |
| `studio.html` | Your story, order-a-finished-piece form for Israel, FAQ and licence |

## Before going live — edit `assets/site-data.js`

0. Finished pieces live in `PRODUCTS` (name, room, price in ₪, matching plan). Rooms and their photos are in `SHOP.rooms`; the shop-the-room photo and its points are in `SHOP_THE_ROOM`.
   To use a real photo, put it in a `photos/` folder and set `photo: 'photos/your-file.jpg'`. Hero and studio photos: replace the `.ph` placeholder blocks in `index.html` / `studio.html` with an `<img>`.

1. `whatsapp` and `email`.
2. For each plan: `price` and `url` (the checkout link from your payment platform). While `url` is `'#'` the button shows "Coming soon".
3. `bundles.outdoor` and `bundles.allAccess` prices and links.
4. To add a plan, add an entry to `PLANS`. To give it its own 3D model, add a model to `MODELS` in `assets/model3d.js` (each part is a box: position, size, wood tone, build step).

Replace the `[Your name]`, `[city]` and `[Photo: …]` placeholders in `studio.html`.

## Payments and file delivery

This site does not take payments itself. Each "Buy" button links to a hosted checkout that
takes the payment and emails the PDF automatically, for example a Payhip, Lemon Squeezy or Gumroad product link.
For finished furniture in Israel (with instalments), use an Israeli payment page link, or keep the WhatsApp / form enquiry flow.

## Forms

The newsletter and enquiry forms are front-end only. Point them at a form or email-list
service (for example Formspree, Netlify Forms, or your mailing-list provider's embed code) before launch.

## Hosting

Upload the whole folder to any static host. GitHub Pages' usage policy does not allow sites that are
primarily for running an online business or e-commerce, so use it only for previews; for the live shop use a
static host that allows commercial sites (for example Cloudflare Pages or Netlify — check their current terms),
then connect your own domain.

## Fonts

Inter Tight and JetBrains Mono load from Google Fonts; without internet the site falls back to system fonts.
