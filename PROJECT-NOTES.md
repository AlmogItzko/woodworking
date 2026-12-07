# Shoresh (שורש): project notes

Read this file first in every session, manual or scheduled. It replaces memory between sessions.
Add a line to **Change log** at the bottom whenever you change something.

---

## 1. The business
- Boutique woodworking studio in Israel. Sells **finished furniture at fixed sizes and fixed prices** (no custom sizes), plus **paid digital build plans** worldwide.
- "שורש / shoresh" is a placeholder brand name.
- Owner's language: Hebrew. The site is Hebrew-first (root, RTL) with English in `/en/`.

## 2. Rules for working with the owner (must follow)
1. **Shortest answer possible.** Don't elaborate unless the owner asks.
1a. **Owner action first.** When the owner must do something, start the answer with it, exactly: what to paste/save/run, deploy (New version) or not, setup or not.
2. **File changes:** say exactly which file changed and what. The owner never edits code by hand unless asked.
3. **Every `.md` file with instructions is written in English.**
4. **Never reset `assets/site-data.js` settings.** Keep `forms.provider: 'sheets'`, the Sheets URL, `products: { source: 'sheet' }`, photos and any value the owner set. Tell the owner whenever this file changes.
5. **Do not do:** SEO/social sharing work, or connecting a real payment provider. Payments are infrastructure only, until the owner says otherwise.
6. Products come from the Google Sheet, **not** from `site-data.js` (the list there is examples only).
7. Commit messages: short, concise, easy for a non-developer to read. Format: `Area: what changed (why, if not obvious)`, e.g. `Product page: order button greys out when ordering is closed`.
8. **Only ever read or change the `AlmogItzko/woodworking` repository.** The GitHub connection can reach the owner's other repositories; never touch them.
9. **Sheet column guide: a Google Doc with tables** (the old `google-sheets/COLUMNS.md` was removed, owner 2026-12-07): https://docs.google.com/document/d/1YVl8w5fYccwUofkBrCluf1NTpnMNu-aUiD3V_OECoIA/edit (doc ID `1YVl8w5fYccwUofkBrCluf1NTpnMNu-aUiD3V_OECoIA`; columns Column / Who fills it / Meaning, 'You' cells green). Every change that adds, removes, renames or changes the meaning of a Sheet column or setting (any tab) must update this doc, checked against `ORDER_HEADERS`, `PRODUCT_HEADERS`, `COUPON_HEADERS` and the other tab headers in `Code.gs` (edit only that doc). If the Google Docs connector isn't available, add a to-do row 'Update the column guide doc' with Status NEEDS OWNER listing the column changes.

## 3. Hosting and deploy
- GitHub repo `AlmogItzko/woodworking` (default branch `main`), served by **GitHub Pages**: https://almogitzko.github.io/woodworking/
- A push to the default branch goes live in 1–2 minutes. Netlify is a possible future option (`netlify.toml` is ready).
- `google-sheets/Code.gs` is **not** deployed by GitHub. The owner pastes it into Apps Script and publishes a **new version** (Deploy → Manage deployments → pencil → New version). Tell the owner when `Code.gs` changes, and whether `setup` must be run again (only when tabs/columns are added).

## 4. How the site is built
- Static HTML/CSS/vanilla JS. No framework, no build step on GitHub.
- Pages are **generated** by `dev/build2.py` (+ `dev/legal.py` for terms/privacy/accessibility). Edit the generator, not the `.html` files, then run `python3 dev/build2.py`.
- Main files:
  - `assets/site-data.js`: settings (brand, contact, forms, orders, coupons, shipping, payments, plans, rooms, example products, care texts).
  - `assets/products.js`: loads products + settings from the Sheet (`?action=products`), caches 5 min in the browser, then loads `site.js`, `order.js`, `forms.js`.
  - `assets/site.js`: all page rendering (home, collection, product, plans, plan).
  - `assets/order.js`: closed state/banner, shipping zones, coupon check, order summary.
  - `assets/forms.js`: validation and sending (provider `sheets`), sent confirmation panel.
  - `assets/checkout.js`: payment adapters (not connected).
  - `assets/model3d.js`: CSS-3D models and the build-by-piece simulator (plans section).
  - `assets/a11y.js`: accessibility menu (text size uses `zoom`).
  - `assets/status.js`: 'Where is my order?' page (`status.html`, Sheet `?action=status`, order number + phone).
  - `assets/room.js`: 'See it in your room' page (`room.html`): customer's photo (stays on the device) + 3D model / photo, true scale from a measured line.
  - Shop categories (home / outdoor / tables / small) are defined in `assets/site.js` (`CATS`, override with `SHOP.categories`); a product can be in more than one.
  - `assets/style.css`
  - `tools/photo-tool.html`: owner's photo resize tool (product or site photos).
  - `tools/maker-card.html`: printable signed A6 card for each piece. `tools/brand-ideas.html`: name/logo options for the owner.
- Empty photo boxes show a plain wood-coloured block. Add `?preview` to any address to see the builder's 'Photo: …' notes (kept for the browser tab).
- Hash routing: `product.html#<id>`, `plan.html#<id>`, `collection.html#<room>`. IDs may be Hebrew (decoded).

## 5. Google Sheet (orders system)
- Apps Script web app: URL is in `site-data.js` (`forms.sheets.url`).
- Tabs: הזמנות (orders), ניוזלטר (newsletter), מוצרים (products, the source of the shop), תבניות חיתוך (cut templates), קופונים (coupons), הגדרות (settings: orders on/off switch and closed message).
- Prices and sizes in orders come from the מוצרים tab (trusted), not from the browser.
- **Kit pricing:** the product price is the self-assembly kit price. Optional assembly add-on: מוצרים column "מחיר הרכבה (₪)" (empty = not offered, 0 = free); `SITE.assembly.zones` can limit it to some delivery areas later. Customers choose delivery or pickup; no assembly with pickup.
- **Finish choice:** מוצרים columns 'גימורים' (comma-separated list) + 'גימורים באנגלית' + 'מחיר לשכבה (₪)' (2 coats = twice); without them the site uses `SITE.finishOptions` (צבע אטום / צבע חצי שקוף / לכה שקופה, not on boards). Order form: two dropdowns, finish + 1 or 2 coats; orders get 'שכבות גימור' and 'תוספת גימור (₪)' (prices from the Sheet).
- Emails: owner notification + customer receipt on order; work plan PDF (`<order>_workplan.pdf`) ~1 minute after each new order (background trigger; status שולם makes it only if missing); confirmation with payment link on status אושר.
- Work plan content: cut list, wood to buy (3/4 m boards with cutting layout, panels in m²), hardware + materials + sandpaper, finish litres per coat and can to buy. Templates: tab תבניות חיתוך, else built-in `DEFAULT_CUTS` in Code.gs (one per site product, by product id or plan id); menu 'הוספת תבניות מוכנות…' (and setup) copies them into the tab for products without one.
- Drive folder 'שורש — דפי עבודה': sub-folders דפי עבודה/<yyyy-MM> (work plans), דוחות/<yyyy> (exports), ארכיון הזמנות (archive), + 'קרא אותי' doc; menu 'סידור תיקיית הדרייב' / setup moves old loose files.
- Menu 'ארכיון: הזמנות שהסתיימו': נמסר/נסגר/בוטל → PDF + Sheet copy in ארכיון הזמנות (+ each order's work plan PDF and photo folder into ארכיון הזמנות/דפי עבודה and /תמונות מהסדנה), then removed from הזמנות. Archived phones are kept in Script Properties (`archivedPhones`) for 'לקוח חוזר'. Order numbers are remembered in Script Properties (`lastOrder<year>`) so they never repeat.
- Order tracking (הזמנות): row colour per status; 'דחיפות' column (🔴 late / ≤3 days, 🟠 this week, 🔵 new, ⚪ waiting for payment/pickup) also colours the order number; date column per status step; 'וואטסאפ' link per order; 'possible double order' note (same phone + product, 48 h); 'ready' email on מוכן למשלוח; daily trigger `dailyOrders` (~07:00): urgency refresh, automatic payment reminder after N days (הגדרות 'תזכורת תשלום אחרי (ימים)', 0 = off), morning summary email (הגדרות 'מייל בוקר'), pickup reminder after N days (הגדרות 'תזכורת איסוף אחרי (ימים)', column 'תזכורת איסוף נשלחה'); '⏳ תקוע X ימים ב-<status>' in 'דחיפות' past the per-step limit (הגדרות 'תקוע בשלב אחרי (ימים)'); new-order email: 'לבדוק:' box with every note + 'לקוח חוזר' line; filter views on הזמנות (menu, needs the Advanced Service 'Google Sheets API'). Customer text starting with = + - @ is saved as text (never a formula).
- Full guide: `google-sheets/SETUP.md`.

## 6. Quality bar
- Accessibility: WCAG 2.2 AA + Israeli standard IS 5568. Keyboard, focus visible, contrast ≥ 4.5:1, target size ≥ 24px, reflow at 320px, no horizontal scroll at 150% text size on a 390px phone.
- Both languages must stay in sync (every visible text has `name` and `name_he` or a `tr(en, he)` pair).
- Mobile first: check 390px and 1280px.
- **Typography:** one scale, defined at the end of `assets/style.css` ("Typography system"). Use its variables (`--t-hero`, `--t-h1`, `--t-h2`, `--t-h3`, `--t-card`, `--t-sub`, `--t-body`, `--t-small`, `--t-xs`) and classes (`.page-title`, `.subtitle`, `.body-text`, `.small`, `.eyebrow`). No inline font sizes in the generator. Fonts: Assistant (Hebrew), Inter Tight (English), Fraunces/Frank Ruhl only for quotes and the italic accent word. No monospace. Buttons 16px; compact 15px in the header, on cards and in the newsletter row. Check with `python3 dev/type_audit.py` (each role should have one style per language).

## 7. Testing (run before every push)
The test scripts in `dev/` expect the site at `/home/claude/site` and screenshots at `/home/claude/shots`:
```
mkdir -p /home/claude/shots
ln -sfn "$(pwd)" /home/claude/site      # run from the repo root if it is cloned elsewhere
python3 dev/build2.py                   # regenerate pages
node dev/gas_mock_test.js && node dev/gas_mock_test2.js && node dev/gas_mock_test3.js   # Apps Script logic (mocked)
python3 dev/audit.py                    # accessibility/contrast/overflow audit (Playwright + /usr/bin/google-chrome)
python3 dev/ftest.py                    # forms
python3 dev/sending_test.py             # "sending" animation on forms
python3 dev/a11y_panel_test.py          # accessibility menu (keyboard, every option, limits)
python3 dev/zoom_over.py                # overflow at 150% text size
python3 dev/type_audit.py               # text styles per role (consistency)
python3 dev/ready_test.py               # "Ready now" pieces (home section, badge, collection#ready)
node dev/gas_mock_test3.js && node dev/gas_mock_test4.js && node dev/gas_mock_test5.js   # summary, PDF export, assembly
python3 dev/assembly_test.py            # order form: delivery/pickup, assembly add-on
python3 dev/gallery_test.py             # product photo gallery (swipe, arrows, keys, thumbnails)
node dev/gas_mock_test6.js && python3 dev/finish_test.py   # finish choice + coats (Apps Script + order form)
python3 dev/fit_test.py                 # 'Will it fit?' drawing on big pieces
node dev/gas_mock_test7.js              # orders export with filters + orders per product (Apps Script)
python3 dev/wa_link_test.py             # WhatsApp messages carry the product/plan link
python3 dev/wrap_pad_test.py            # page content keeps its side margins (no text touching the window edge)
node dev/gas_mock_test8.js && node dev/gas_mock_test9.js && node dev/gas_mock_test10.js && node dev/gas_mock_test11.js   # coupons, order status + workshop photos, newsletter, deals + stock choice (Apps Script)
python3 dev/coupon_test.py              # coupon 'checking' state, messages, timeout
python3 dev/status_test.py              # 'Where is my order?' page
python3 dev/deals_test.py               # deals page, sale badge, old price
python3 dev/room_test.py                # 'See it in your room' page
python3 dev/nav_test.py                 # moving between pages: language switch, Back, card → product, related product/plan opens at the top
python3 dev/mobile_test.py              # phones: 2 products per row, text boxes ≥16px, footer links 44px, footer clear of floating buttons
python3 dev/form_errors_test.py         # forms: errors stay in their own form, network error / broken answer / slow answer
python3 dev/phone_test.py               # order form refuses wrong/partial phone numbers (he/en, 390/1280); status page asks for the full phone
python3 dev/load_fail_test.py           # Sheet down: 'couldn't load, try again' (not 'not found'), Try again reloads; wrong link still 'not found'
python3 dev/notfound_test.py            # 404 page at a wrong deep address (GitHub Pages style): styled, links go to the site root
python3 dev/email_slow_test.py          # order form: email check + 'did you mean …?', Sheet refuses phone, 'still sending' line on a very slow answer
python3 dev/plan_notfound_test.py       # wrong plan link → 'Plan not found' + link to all plans
node dev/gas_mock_test12.js             # phone check in the Sheet (Apps Script)
python3 dev/unsub_test.py               # unsubscribe page: button, done / bad link / Sheet down, focus moves to the result
python3 dev/email_check_test.py         # order + newsletter forms: wrong/typo emails refused with 'Did you mean …?', domain lookup
python3 dev/percoat_test.py             # order form + product page: finish price per coat (1 coat = price, 2 coats = twice)
node dev/gas_mock_test13.js             # work plan (<order>_workplan.pdf) made in the background for every new order (Apps Script)
node dev/gas_mock_test14.js             # archive finished orders (PDF + Sheet copy in Drive, rows removed, order numbers don't repeat) (Apps Script)
node dev/gas_mock_test15.js             # Drive folder in sub-folders (דפי עבודה/<month>, דוחות/<year>, ארכיון הזמנות) + 'קרא אותי' (Apps Script)
node dev/gas_mock_test16.js             # work plan phase 2: ready template for every product, wood to buy, finish litres, sandpaper (Apps Script)
node dev/gas_mock_test17.js             # order tracking: urgency + status colours, status dates, WhatsApp link, double order, 'ready' email, payment reminder, morning email (Apps Script)
node dev/gas_mock_test21.js             # quantity: price/assembly/finish × qty in the row, delivery once, emails '× qty' (Apps Script)
node dev/gas_mock_test20.js             # payment in customer emails: link → button, text (e.g. Bit + phone) → line with amount, default from הגדרות (Apps Script)
node dev/gas_mock_test18.js             # photo folder per order in Drive 'תמונות מהסדנה' + photos in the בייצור email (Apps Script)
node dev/gas_mock_test19.js             # new-order email 'לבדוק:' box, returning customer, archive moves work plans + photo folders, 'stuck' urgency, pickup reminder, filter views (Apps Script)
```
- Known audit false positives: white text over the hero photo, and text links inside cards (WCAG inline exemption).
- Pages that load products from the Sheet need the network; in tests, route `assets/site-data.js` with `products: { source: 'file' }` to use the example products.
- Look at screenshots, not only numbers.

## 8. Scheduled runs (automatic)
Each run, in order:
1. Read this file.
2. **To-do Sheet** (Google Sheets connector): spreadsheet ID `1XeiRS8_NEj3zcOWR08_rahHBbqV1iZOskKXHhRNy7do`, tab `Sheet1`.
   Columns: A **Issue** · B **Desription** · C **Status** · D **Claude notes** · E **Updated** (date-time, Asia/Jerusalem).
   Statuses:
   - `BACKLOG`: to do. Runs take these, top to bottom.
   - `IN PROGRESS`: a run is working on it (set it before starting). If a task has been IN PROGRESS for more than 3 hours, a previous run died: take it again.
   - `DONE`: finished and merged. Note in D: what changed, branch name, commit.
   - `NEEDS OWNER`: needs a decision, the owner's accounts, or an action only the owner can do (e.g. pasting `Code.gs` into Apps Script). Note in D: one short question or the exact steps.
   - `SUGGESTION`: an improvement to an existing page or feature, found by a run. **Do not work on these** until the owner changes them to BACKLOG.
   - Any other status (e.g. `Declined`, `Save For Later`): leave it alone.
   Tasks that change `google-sheets/Code.gs`: implement and test in the repo (mock tests), merge, then set NEEDS OWNER with: paste the new Code.gs, run `setup` if tabs/columns were added, Deploy → Manage deployments → New version.
3. When no open tasks remain: **test and improve what already exists** (owner's direction, 2026-12-04). Focus on quality, not new features:
   - every page loads fully, in Hebrew and English, at 390px and 1280px, with no console errors;
   - moving between pages works: menu, footer, buttons, product → order, language switch, back links, hash links (product.html#id, collection.html#category);
   - broken or dead links (internal and external), missing images, missing translations, placeholder text;
   - forms (order, contact, newsletter, coupon, status page) behave correctly, including error and slow-network cases;
   - accessibility (WCAG 2.2 AA / IS 5568), text styles (`dev/type_audit.py`), layout overflow, speed.
   Fix clear problems yourself. Add anything else as a row with status SUGGESTION, **only about improving existing pages and features**.
4. **Do not propose new features, new pages, or ideas from other sites.** The owner will direct new work himself.
   **Exception, focus until 2026-12-12 (owner, 2026-12-05): order management in the Google Sheet.** Goal: the owner sees at a glance what is new, what he is working on, what is most urgent, what is late or waiting (payment, delivery). In each run, after BACKLOG tasks:
   - read `google-sheets/Code.gs` (orders tab, statuses, menu, summary/export, emails) and the mock tests, and look for what makes daily order handling slow or unclear;
   - add up to 3 SUGGESTION rows per run, each one concrete and small (what the owner sees, which tab/menu, one example), e.g. an urgency/priority column with colours, a 'today' view sorted by urgency, a morning summary email, dates per status, overdue warnings, delivery calendar, workload per week;
   - before adding, read the existing rows (all statuses) and do not repeat or re-word one that exists, was Declined or Saved For Later;
   - do not build them: they wait for the owner to move them to BACKLOG. Bugs found in the existing order code: fix them (with mock tests) as usual.
   After 2026-12-12 this exception ends and rule 4 applies fully again.
5. Add a line to the change log below.

**Branches (scheduled runs):** every run works on its own new branch, never directly on the default branch (`main`).
- Name: `auto/YYYY-MM-DD-HHMM-<short-topic>`, e.g. `auto/2026-12-04-0600-contrast-fixes`. Topic = the main thing the run changed.
- Multiple commits per run are fine (e.g. one per task or fix), each with a short readable message (see rule 7).
- Push the branch, run all tests on it, then merge it into the default branch and push. Keep the branch (it is the history of that run).
- If tests fail and can't be fixed in the run: do not merge. Leave the branch pushed and add a to-do item "needs owner" naming the branch and the failing test.

Safe to change alone: bugs, accessibility, broken links, layout fixes, test fixes.
Ask first (as a to-do item marked "needs owner"): new sections, visual redesign, wording of marketing copy, anything in `site-data.js` settings, anything touching orders/emails/prices.

## 9. Pending / deferred
- Manual pre-launch checks list (in the owner's docs).
- English versions of the legal pages.
- Real payment provider (not now). SEO/sharing (not now).

---

## Change log
- 2026-12-03: Notes file created. Build and test tools moved into `dev/`.
- 2026-12-03: Unified text styles across the site (one type scale, no monospace, consistent headings, buttons and labels).
- 2026-12-03 07:26: Scheduled run test: pipeline works (clone, branch, test, merge).
- 2026-12-03: To-do Sheet connected (statuses BACKLOG / IN PROGRESS / DONE / NEEDS OWNER / SUGGESTION). Daily scheduled runs created.
- 2026-12-03 12:40 (scheduled run, branch auto/2026-12-03-1240-sheet-tasks): orders summary menu item in Code.gs (needs owner deploy); sending animation on forms; accessibility menu reachable first by keyboard + 'highlight focus' option; less bold body text; fixed 'English' link on Hebrew-only pages, plans-band label contrast, build script path; dropped unused monospace font; new tests dev/sending_test.py, dev/a11y_panel_test.py, dev/gas_mock_test3.js; 7 suggestions added to the to-do Sheet.
- 2026-12-03: Orders Sheet menu: export orders to PDF by date range.
- 2026-12-03 14:40 (scheduled run, branch auto/2026-12-03-1440-sheet-tasks): smaller product photos; English legal pages (dev/legal_en.py); 'Ready now' pieces (new מוצרים columns in Code.gs, needs owner deploy + setup); removed 'shop by room'; real WhatsApp logo; 6 new build plans with 3D models; fixed sheetprod_test; new test dev/ready_test.py; 5 suggestions added to the to-do Sheet.
- 2026-12-03: Kit pricing with optional paid assembly; clear delivery/pickup choice in the order form.
- 2026-12-04 05:40 (scheduled run, branch auto/2026-12-04-0540-finish-choice): finish choice (2 finishes with prices + 1/2 coats) in the order form, Sheet, emails and work sheet (Code.gs needs owner deploy + setup); Hebrew prices in order-form labels no longer flip; product-5.jpg 325→143 KB; 'Ready now' row set to NEEDS OWNER (only the deploy left); new tests dev/gas_mock_test6.js, dev/finish_test.py; 5 suggestions added to the to-do Sheet.
- 2026-12-04: Product page photo gallery: swipe, arrows, counter, keyboard, synced thumbnails.
- 2026-12-04 10:40 (scheduled run, branch auto/2026-12-04-1040-sheet-tasks): 'Will it fit?' drawing on dining table/bed/coffee table pages; gallery arrows point outward in Hebrew; finish + coats as two dropdowns with default finishes (צבע אטום / חצי שקוף / לכה שקופה) and a 3rd Sheet finish (Code.gs needs owner deploy + setup); product-3_2.jpg 358→296 KB; new test dev/fit_test.py; 5 suggestions added to the to-do Sheet.
- 2026-12-04 12:39 (scheduled run, branch auto/2026-12-04-1239-sheet-tasks): Orders Sheet export to PDF with filters (product, status, delivery, area, finish, coupon) + 'orders per product' tab (Code.gs needs owner paste + new version, no setup); WhatsApp messages from product/plan pages include the item link; shop page title 'חנות' instead of 'הכול'; new tests dev/gas_mock_test7.js, dev/wa_link_test.py (added to section 7 list); review: no broken links or console errors; 5 suggestions added to the to-do Sheet.
- 2026-12-04 14:40 (scheduled run, branch auto/2026-12-04-1440-site-review): no BACKLOG tasks; site review: breadcrumb on product/plan pages lined up with the content on wide screens, Hebrew tab titles end with 'שורש'; no broken links or console errors; new test dev/wrap_pad_test.py; 6 suggestions added to the to-do Sheet (1 from review: fill [placeholders]; 5 from other sites).
- 2026-12-04 20:39 (scheduled run, branch auto/2026-12-04-2039-coupons): 22 Sheet tasks. Coupon check shows progress + 20 s timeout, Sheet coupon rules accept Hebrew categories/ticked boxes/text dates; order status page (status.html); 'בייצור' emails workshop photos; product page: 'הוראות תחזוקה', kit said once, 'הרכבה בתשלום', delivery 'לכל הארץ' + workshop city (new empty `shipping.pickup.city/address` in site-data.js), cancellation link at the bottom, 3D 'how it's built'; home leads with 4 categories + 4 new pieces, menu Shop/Plans/Studio, calmer headings; deals page (#deals, new מוצרים columns); stock-or-new choice; newsletter sending from the Sheet + newsletter.html; room.html; maker card + brand options tools; legal pages phone/hosting filled. Code.gs needs owner paste + setup + new version. New tests: gas_mock_test8–11, coupon/status/deals/room tests. Review: no broken links or console errors; 5 suggestions added.
- 2026-12-04: Owner: scheduled runs focus on testing and improving the existing site (navigation, loading, broken links, forms); no new-feature suggestions.
- 2026-12-04 22:13 (scheduled run, branch auto/2026-12-04-2213-mobile): 3 Sheet tasks. Coupon used up → 'אזל מלאי הקופון'; phones: 2 products per row (shop/home/related), text boxes ≥16px (no iPhone zoom), 44px footer links, footer clear of floating buttons; newsletter: menu item to remove selected people (Code.gs needs owner paste + new version). Review: related product/plan opened at the bottom of the page → now at the top; no broken links, images or console errors on 25 pages. New tests dev/mobile_test.py, dev/nav_test.py; 3 suggestions added.
- 2026-12-05 05:39 (scheduled run, branch auto/2026-12-05-0539-room-skiplink): no BACKLOG tasks; site review (85 pages he/en, 390/1280: no console errors, broken links/images or overflow). Fixed: 'Skip to content' / 'Built. Get the plan' on plan pages jumped to another plan, and on shop/product pages dropped the filter/item on reload; room page piece was cut off at the top (off the photo on phones), now centred and sized to fit; newsletter 'tick the box' error showed in the wrong form on pages with two forms; removed 6 stray screenshots from the repo root (+ .gitignore). New test dev/form_errors_test.py; checks added to nav_test.py, room_test.py. 2 suggestions added.
- 2026-12-05 10:39 (scheduled run, branch auto/2026-12-05-1039-phone-check): 1 Sheet task: order form refuses wrong or partial phone numbers with a clear message (too short / too long / letters; Israeli 05X/07X/landline, +972, or + international), nothing is sent until fixed; status page asks for the full phone. Files: assets/forms.js, assets/status.js; new test dev/phone_test.py. Review: 25 pages he/en at 390/1280: no console errors, broken links/images or overflow; only known [placeholders] left. 1 suggestion added.
- 2026-12-05 12:39 (scheduled run, branch auto/2026-12-05-1239-site-review): no BACKLOG tasks; site review (25 pages + every product/plan/category, he/en, 390/1280: no console errors, broken links/images, overflow, duplicate ids or unlabelled fields). Fixed: if the Sheet doesn't answer, shop/home/product/room pages now say 'couldn't load, try again' (with a Try again button) instead of 'product not found' / 'no products', and that message keeps its side margins; the 3D 'Built. Order yours / Get the plan' button was invisible but reachable by Tab, now shows on keyboard focus; the 404 page lost its styles and links at deep wrong addresses (e.g. /woodworking/en/old/page), now uses the site root (`<base>` on 404 only). New tests dev/load_fail_test.py, dev/notfound_test.py; check added to nav_test.py. 1 suggestion added.
- 2026-12-05 14:39 (scheduled run, branch auto/2026-12-05-1439-phone-menu): no BACKLOG tasks; site review (15 page types he/en, 390/1280: headings, button/link names, alt text, target sizes, in-page jumps, hash changes, internal links/images, page weight; no problems beyond these). Fixed: phone menu stayed open over the page after a same-page link (e.g. 'צור קשר' on the studio page covered the contact heading), now closes on a link, Esc (focus back on the button) or a tap outside (assets/site.js); 'הוראות תחזוקה' / 'Will it fit?' had no open/close arrow, now like the FAQ, same title size as the FAQ; 3D build buttons 16px on every page (assets/style.css). Check added to dev/nav_test.py. No suggestions added.
- 2026-12-05 20:39 (scheduled run, branch auto/2026-12-05-2039-sheet-tasks): 7 Sheet tasks. Real contact email almog.itzko@gmail.com (assets/site-data.js `email`); order/contact forms check the email (English letters, real domain) with 'did you mean gmail.com?' + fix button; very slow Sheet → 'still sending… WhatsApp' line after 40 s (no double orders); wrong plan link → 'Plan not found'; plans page 2 per row on phones (11,000 → 7,800 px), Hebrew 'מ״מ'; empty photo boxes plain wood colour without 'Photo: …' notes (`?preview` shows them); Sheet refuses wrong phones too (Code.gs needs owner paste + new version, no setup). New tests dev/email_slow_test.py, dev/plan_notfound_test.py, dev/gas_mock_test12.js; mobile_test updated for 2 plans per row.
- 2026-12-05 21:40 (manual): newsletter unsubscribe link opened a Google Drive error page ('Sorry, unable to open the file', happens with several Google accounts in one browser). The link now goes to a site page unsubscribe.html (he/en, noindex): shows the address + a button (so mail scanners can't unsubscribe by opening the link), then asks the Sheet (?action=unsubscribe&format=json). Old links still work. Files: google-sheets/Code.gs, assets/unsubscribe.js (new), dev/build2.py (+pages); new test dev/unsub_test.py, dev/gas_mock_test10.js updated. Needs Code.gs paste + New version.
- 2026-12-05 22:10 (manual): email check much stricter (order + newsletter forms): wrong endings (.commm/.con), typos of big providers incl. junk before them (fdsfdgmail.com, gmail.commm, gmail.co.il, wala.co.il, gmail without ending) → 'Did you mean …?' + fix button (+ 'my address is correct'); missing @, comma, www., trailing dot, example addresses, too long → message; on Send the domain is looked up (Google public DNS): no such domain or no mail → refused; lookup unavailable → accepted. Code.gs refuses clear format errors too. Files: assets/forms.js, google-sheets/Code.gs; new test dev/email_check_test.py; browser tests now use gmail.com test addresses. Needs Code.gs paste + New version.
- 2026-12-05 22:11 (scheduled run, branch auto/2026-12-05-2211-site-review): site review, then 5 new Sheet tasks. Review (17 page types he/en, 390/1280: no console errors, broken links/images, overflow or missing translations; only known [placeholders]; email check still sends if the domain lookup hangs). Fixed: unsubscribe page — screen readers now hear the result (focus moves to it), Hebrew result text gender-neutral ('הכתובת הוסרה…', also in Code.gs). Sheet tasks (Code.gs): PDF export lists finish/delivery/assembly per order (landscape); every new order gets <order>_workplan.pdf ~1 min later (background trigger, emailed, 'שולם' makes it only if missing); menu 'ארכיון: הזמנות שהסתיימו' (PDF + Sheet copy, rows removed, order numbers never repeat); Drive folder in sub-folders + 'קרא אותי', menu 'סידור תיקיית הדרייב' (also in setup); 'ימי עבודה משוערים' row: already done on main. New tests gas_mock_test13–15; unsub/email_check/percoat tests added to section 7. Needs owner: Code.gs paste + run setup + New version. 1 suggestion added (footer Instagram link goes nowhere).
- 2026-12-05 22:40 (manual): finishes in the מוצרים tab: one list column 'גימורים' (comma-separated) + 'גימורים באנגלית' + one 'מחיר לשכבה (₪)' (1 coat = price, 2 coats = twice; both coats the same finish) replace גימור א/ב/ג, their prices and 'מחיר שכבה שנייה'. setup migrates an old Sheet (names joined, price per coat = old second-coat price or finish A price, old columns deleted). Site: price shown on the coats dropdown and as '+₪X per coat' on the product page. Files: google-sheets/Code.gs, SETUP.md, assets/site.js, assets/order.js, assets/site-data.js (comment only); tests dev/gas_mock_test6.js (rewritten), new dev/percoat_test.py. Needs Code.gs paste + run setup + New version.
- 2026-12-05 22:50 (manual): מוצרים tab: removed columns 'גימור' and 'ימי עבודה משוערים' (setup deletes them from an existing Sheet; product reading now by column name). Files: google-sheets/Code.gs, SETUP.md; tests updated. Needs Code.gs paste + run setup + New version.
- 2026-12-05 (owner): until 2026-12-12 the scheduled runs suggest order-management improvements (urgency, new / in work / late at a glance), see section 8 rule 4.
- 2026-12-06 05:40 (scheduled run, branch auto/2026-12-06-0540-site-review): no BACKLOG tasks; site review (182 page views: every page, product, plan and category, he/en, 390/1280: no console errors, broken links/images, overflow, duplicate ids or missing translations; only known [placeholders]). Fixed: 'Where is my order?' page finds the order even when the number is typed loosely ('sh 2026 7', '2026–07', 'SH20260007' → SH-2026-0007) (assets/status.js, check added to dev/status_test.py); product-4.jpg 247 → 92 KB. 3 order-management suggestions added (colour for every status, compact orders view, paid order without delivery date).
- 2026-12-06 06:50 (manual): work plans: only the PDF is kept (the temporary Google Doc is trashed after the conversion); making a plan again trashes the older PDF of that order. Files: google-sheets/Code.gs, SETUP.md; tests gas_mock_test13/15 updated. Needs Code.gs paste + Save (no setup, no new version).
- 2026-12-06 10:39 (scheduled run, branch auto/2026-12-06-1039-workplan-materials): 1 Sheet task: work plan phase 2. Every site product has a ready template (parts, hardware, materials) built into Code.gs (`DEFAULT_CUTS`); the work plan PDF now adds wood to buy (3/4 m boards with a cutting layout per board, panels in m²), hardware + materials + sandpaper per grit, finish litres per coat and the can to buy. Menu 'הוספת תבניות מוכנות ללשונית תבניות חיתוך' (also in setup) copies the ready templates into the tab for products without one; owner's rows never change. Files: google-sheets/Code.gs, SETUP.md; new test dev/gas_mock_test16.js. Needs Code.gs paste + New version (setup optional). Full test suite passed (site unchanged since the 05:40 review). 3 order-management suggestions added (payment reminder, 'ready' email, filter views).
- 2026-12-06 12:40 (scheduled run, branch auto/2026-12-06-1240-site-review): no BACKLOG tasks; site review (182 page views: every page, product, plan and category, he/en, 390/1280; plus 320px reflow, keyboard focus on every page, Hebrew/English text leaks, external links: no console errors, broken links/images, overflow or missing translations; only the known Instagram '#' link). Fixed: unsubscribe page showed a 'join the newsletter' box in the footer right under 'unsubscribe', now hidden like on the newsletter page (assets/style.css, check added to dev/unsub_test.py). 3 order-management suggestions added (warnings in the new-order email, possible double order note, WhatsApp link per order).
- 2026-12-06 14:42 (scheduled run, branch auto/2026-12-06-1442-order-tracking): 8 Sheet tasks (order management in Code.gs): 'דחיפות' column (🔴 late / ≤3 days, 🟠 this week, 🔵 new, ⚪ waiting for payment/pickup) also colouring the order number; own colour for all 10 statuses + key in the header note; date column per step (אושר/שולם/בייצור/מוכן למשלוח/נמסר); 'וואטסאפ' link per order (+ in the new-order email); 'ייתכן שכפולה' note + ⚠️ in the new-order email (same phone + product, 48 h); 'ready' email on מוכן למשלוח (pickup/delivery, he/en, `PICKUP_ADDRESS`); daily trigger `dailyOrders` ~07:00: urgency refresh, automatic payment reminder after N days (new הגדרות row, 0 = off; menu sends one now), morning summary email (new הגדרות row 'מייל בוקר'). Bug fixed: customer text starting with = + - @ could become a Sheet formula, now saved as text. New test dev/gas_mock_test17.js. Needs owner: Code.gs paste + run setup + New version. Full test suite passed (site pages unchanged). 3 order-management suggestions added (stuck-in-step warning, returning customer note, weekday on delivery date).
- 2026-12-06 15:30 (owner request, branch auto/2026-12-06-1530-terms-instagram): footer Instagram link → https://www.instagram.com/_wood.nuts_/ (new tab, every page, dev/build2.py); terms (he/en, dev/legal.py, dev/legal_en.py): production time 'up to 2 weeks unless the product page says otherwise', delivery and assembly 'to all of Israel; cost shown in the order form before sending'. Guarantee period, payment wording and accessibility coordinator still [placeholders].
- 2026-12-06 20:35 (manual): new google-sheets/COLUMNS.md: one line per column of every Sheet tab; rule 2.9: every column change updates it.
- 2026-12-06 20:55 (manual): column guide also as a Google Doc with tables (link in rule 2.9).
- 2026-12-06 21:00 (manual, owner): delivery price ₪49 for every area (assets/site-data.js shipping.zones, nothing else changed).
- 2026-12-06 21:05 (manual): product page delivery row shows the price from shipping.zones ('₪49 לכל הארץ, או איסוף עצמי מהסדנה ללא עלות'; different prices → 'מ-₪X'; unknown → no price). File: assets/site.js.
- 2026-12-06 21:30 (manual): photo folder per order inside Drive folder 'תמונות מהסדנה' (CONFIG.ORDER_PHOTOS_FOLDER_ID), link in 'תמונות מהסדנה'; status בייצור emails the folder's photos inline ('your own piece'); empty → no email. Files: google-sheets/Code.gs, SETUP.md, COLUMNS.md (+ column guide Google Doc); new test dev/gas_mock_test18.js. Needs Code.gs paste + Save + run setup.
- 2026-12-06 20:40 (scheduled run, branch auto/2026-12-06-2040-site-review): no BACKLOG tasks; site review (91 addresses: every page, product, plan and category, he/en, 390/1280: no console errors, broken links/images, overflow or missing translations; only the known [placeholders]; external links only WhatsApp + Instagram). Full test suite passed. Bug fixed in Code.gs: changing the status (or delivery date / pickup) of several orders at once (drag or paste) only handled the first row and saved no step dates; now every row gets its step date (only if empty) and urgency, with no customer emails (google-sheets/Code.gs, SETUP.md; check added to dev/gas_mock_test17.js, mock ranges know their size in dev/gas_mock_test.js). Coupon test no longer depends on the real delivery price (now ₪49). Needs Code.gs paste + New version (no setup). 3 order-management suggestions added (emails for several rows, newest order on top, pickup reminder).
- 2026-12-06 22:11 (scheduled run, branch auto/2026-12-06-2211-order-tasks): 7 Sheet tasks. Code.gs: new-order email has a yellow 'לבדוק:' box with every note (price difference, coupon not applied, missing product, possible double order…); 'לקוח חוזר' note + blue line (same phone in הזמנות or archive; archived phones kept in Script Properties, setup reads older archive Sheets once); '⏳ תקוע X ימים ב-<status>' in דחיפות past the per-step limit (new הגדרות row 'תקוע בשלב אחרי (ימים)', default חדש 1, בבירור 3, שולם 3, בייצור 21) + morning email section; automatic pickup reminder (new הגדרות row 'תזכורת איסוף אחרי (ימים)', default 4; new column 'תזכורת איסוף נשלחה'; menu item); 4 filter views on הזמנות (menu + setup, needs Advanced Service 'Google Sheets API'); archive also moves each order's work plan PDF and photo folder into ארכיון הזמנות. To-do Sheet: status filter on Sheet1. COLUMNS.md + column guide Google Doc updated. New test dev/gas_mock_test19.js; gas_mock_test17 updated. Full test suite passed. Needs owner: Code.gs paste + enable Google Sheets API service + run setup + New version. 3 order-management suggestions added.
- 2026-12-07 05:40 (scheduled run, branch auto/2026-12-07-0540-archive-workplans): 1 Sheet task: archive button also moves work plans found by name (every month folder, old 'דף עבודה <order>' docs) and any work plan / photo folder of an order no longer in הזמנות (e.g. archived before the last version); the button works even with 0 finished orders to move only those leftovers (google-sheets/Code.gs, SETUP.md; checks added to dev/gas_mock_test19.js, mock folders in gas_mock_test14.js). Full test suite passed (site pages unchanged). Needs owner: Code.gs paste + New version (no setup). 3 order-management suggestions added (refund reminder, next step in one click, work plan not made).
- 2026-12-07 (owner request): removed google-sheets/COLUMNS.md (not used); rule 2.9 now points only to the column guide Google Doc.
- 2026-12-07 (owner request, branch auto/2026-12-07-0811-archive-files-folder): archive PDF + Sheet now saved in ארכיון הזמנות/קבצי ארכיון (next to דפי עבודה and תמונות מהסדנה); older loose archive files move there on the next archive run or with 'סידור תיקיית הדרייב' (google-sheets/Code.gs, SETUP.md; tests gas_mock_test14/15 updated). Needs Code.gs paste + New version (no setup).
- 2026-12-07 (owner): answer rules 2.1/2.1a: shortest answer, owner action first and exact.
- 2026-12-07 (owner request, branch auto/2026-12-07-0830-pdf-rtl): Hebrew PDFs (orders export, archive, work plans, Drive 'קרא אותי') read right to left: every paragraph RTL + right-aligned, tables mirrored (first column on the right); archive Sheet copy RTL (google-sheets/Code.gs; mock records direction in dev/gas_mock_test.js, checks in gas_mock_test7.js). Needs Code.gs paste + Save + New version (no setup).
- 2026-12-07 10:40 (scheduled run, branch auto/2026-12-07-1040-site-review): no BACKLOG tasks; site review (every page, product, plan and category, he/en, 390/1280: no console errors, broken links/images, overflow, duplicate ids or missing translations; only the known [placeholders]). Bug fixed in Code.gs: changing several orders at once (drag or paste) to 'בוטל' didn't give back their coupons, and to 'שולם' didn't make missing work plans; now each row's coupon is given back once and missing work plans are made in the background (google-sheets/Code.gs, SETUP.md; checks added to dev/gas_mock_test17.js). Full test suite passed. Needs Code.gs paste + New version (no setup). 3 order-management suggestions added (delivered but not paid, expected ready date at 'שולם', red tab when urgent).
- 2026-12-07 12:39 (scheduled run, branch auto/2026-12-07-1239-site-review): no BACKLOG tasks; site review (184 page views: every page, product, plan and category, he/en, 390/1280: no console errors, broken links/images, overflow, duplicate ids or missing translations; only the known [placeholders]). Full test suite passed. Bugs fixed in Code.gs: status page dropped a delivery date typed as text ('24/12/2026'), now read like the urgency column; morning email said '1 ימים מהאישור', now 'יום / יומיים / X ימים מהאישור' ('אושרה היום' for 0) (google-sheets/Code.gs; checks added to dev/gas_mock_test9.js, gas_mock_test17.js). Needs Code.gs paste + New version (no setup). 3 order-management suggestions added (dated internal notes, delivery-date email, cancellation email).
- 2026-12-07 13:50 (manual): 'קישור לתשלום' may be a link (button) or plain text like 'בביט למספר 054-5410844' (line with the amount); empty → new הגדרות row 'אמצעי תשלום ברירת מחדל'. Files: google-sheets/Code.gs (payBlock_), SETUP.md; column guide Google Doc updated; new test dev/gas_mock_test20.js. Needs Code.gs paste + Save + run setup (adds the settings row).
- 2026-12-07 14:30 (manual, owner): quantity in the order form (− / + stepper, 1–10, 'from stock' max 1); summary and total × qty (delivery once). Sheet: new last column 'כמות'; מחיר / מחיר הרכבה / תוספת גימור in the row are for all items; emails and PDF export show '× qty'; work plan multiplies all parts/materials. Files: assets/order.js, assets/style.css, assets/site-data.js (only orders.maxQuantity added), google-sheets/Code.gs, SETUP.md, column guide Google Doc; tests dev/qty_test.py, dev/gas_mock_test21.js; dev/finish_test.py totals updated for ₪49 delivery. Needs Code.gs paste + Save + run setup + New version.
- 2026-12-07 14:45 (manual, owner): הזמנות columns 'כמות' and 'תאריך אספקה' swapped (כמות now right after מחיר, תאריך אספקה last). setup moves existing columns with their data (arrangeOrderColumns_, moveColumns; a column missing in the middle is inserted, not written over another header). Files: google-sheets/Code.gs; tests gas_mock_test.js (moveColumns/insertColumnBefore mocks), gas_mock_test21.js. Needs Code.gs paste + Save + run setup + New version.
