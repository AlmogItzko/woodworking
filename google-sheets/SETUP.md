# Google Sheets order system: setup and daily use

When setup is done:
- Every order from the website arrives as a row in the Sheet, and you get an email.
- Every newsletter sign-up goes to its own tab.
- Marking an order **"אושר"** (approved) emails the customer the total and a payment link.
- Every new order gets a work sheet (PDF named `<order number>_workplan.pdf`) with every cut, finish + coats, delivery or pickup and assembly, about a minute after it arrives (the **דף עבודה** column shows `בהכנה…` until then). It is saved to Drive, linked in the row and emailed to you. Marking **"שולם"** (paid) makes it only if it wasn't made yet; to refresh it after changes use the menu *יצירת דף עבודה לשורה המסומנת* (the old PDF goes to the trash).

Time needed: about 15 minutes. You need a Google account (ideally the business account).

> The Sheet itself is in Hebrew (tab names, column names, statuses, menu). This guide quotes those names exactly as they appear, with the English meaning in brackets.

---

## Step 1: Create the Sheet
1. Go to **sheets.new** and name the Sheet, e.g. "שורש — הזמנות".
2. In the menu: **Extensions → Apps Script**.
3. Delete everything in the editor and paste the full contents of `Code.gs`.
4. At the top of the code, in `CONFIG`, put your email in `OWNER_EMAIL`. If you leave it empty, notifications go to the Google account's email.
5. Save (disk icon, or Ctrl+S).

## Step 2: First run (setup)
1. In the toolbar, choose the function **setup** and click **Run**.
2. Google asks for permissions: **Review permissions** → choose your account.
3. You'll see "Google hasn't verified this app". That is expected, because this is your own code running in your own account: **Advanced → Go to … (unsafe) → Allow**.
   - Permissions used: the Sheet (to save orders), Gmail (to email you and customers), Drive and Docs (to create work sheets).
4. Back in the Sheet you now have 6 tabs: **הזמנות** (orders), **ניוזלטר** (newsletter), **מוצרים** (products), **תבניות חיתוך** (cut templates), **קופונים** (coupons), **הגדרות** (settings), plus a new menu called **"שורש"**.

## Step 3: Publish as a Web app
1. In the code editor: **Deploy → New deployment**.
2. Next to "Select type", click the gear → **Web app**.
3. **Execute as: Me**, and **Who has access: Anyone**.
4. Click **Deploy** and copy the **Web app URL**. It ends with `/exec`.
   - Use the `/exec` address, not one ending in `/dev` (that one only works while you are signed in).
   - It is not the Sheet's address (`docs.google.com/spreadsheets/...`).
   - Quick check: opening the URL in a browser shows a short JSON line, not an error or a sign-in page.

## Step 4: Connect the website
In `assets/site-data.js`:
```js
forms: {
  provider: 'sheets',
  sheets: { url: 'https://script.google.com/macros/s/……/exec' },
```
Both lines matter: if `provider` stays `'none'`, nothing is sent. Upload the updated file to GitHub.

## Step 5: Fill in the Products tab
**The website shows only the products in the מוצרים (products) tab.** Add, edit or hide products here; there is no need to touch the website files.
Changes appear on the site within about 5 minutes, because both the Sheet and visitors' browsers keep a copy for a few minutes.

One row per product. Columns 1–10 are for orders and production. Columns 11 onward control what the website shows.

| Column | What to enter |
|---|---|
| מזהה מוצר (product ID) | Short English ID, no spaces, e.g. `oak-shelf`. It becomes the page address: `product.html#oak-shelf`. Don't change it after orders exist |
| שם (name) | Hebrew name, shown on the site |
| אורך / עומק / גובה (ס"מ) (length / depth / height, cm) | The fixed size. Shown on the site and used as **L**, **W**, **H** in cut templates |
| עץ (wood) | Hebrew, shown on the site and the work sheet |
| הערות לייצור (production notes) | **Private.** Work sheet only, never sent to the website |
| מחיר (₪) (price) | Fixed **kit** price (self-assembly). Empty = "price on request". This is also the price written into each order |
| הצג באתר (show on site) | `כן` (yes) or `לא` (no). Empty = shown. Use `לא` to hide a product without deleting it |
| חדר (room) | Dropdown: which shop section it appears in |
| חדש (new) | `כן` (yes) puts it in "New" on the home page (first 4) |
| שם באנגלית (English name) | For the English site. Empty = Hebrew name is used |
| תיאור / תיאור באנגלית (description, Hebrew / English) | One or two sentences |
| עץ באנגלית (English wood) | e.g. `Oak` |
| הערת מידה / הערת מידה באנגלית (size note) | Optional, shown after the size, e.g. `לפאנל` / `per panel` |
| זמן הכנה (שבועות) (lead time, weeks) | e.g. `3–4` |
| סוג טיפול (care type) | Dropdown: `פנים` (indoor), `חוץ` (outdoor) or `קרש` (board). Picks the care text |
| תמונות (photos) | Photo paths in the website folder, e.g. `photos/products/oak-shelf-1.jpg`. Several = separate with commas. First = main photo. Upload the photo files to GitHub |
| תוכנית בנייה (build plan) | Optional: the ID of a matching plan, e.g. `wall-shelf`, to show a "Get the plan" link |
| מחיר הרכבה (₪) (assembly price) | Optional assembly add-on. Empty = no assembly offered for this product. `0` = assembly included free. A number = extra charge. This price (not the website's) is written into the order |
| גימורים (finishes) | Finish dropdown in the order form. A list separated by commas, e.g. `צבע אטום, צבע חצי שקוף, לכה שקופה`. The customer picks one finish and 1 or 2 coats; both coats are the same finish. Empty = the site offers its default list (צבע אטום / צבע חצי שקוף / לכה שקופה, price confirmed with the customer; not on boards) |
| גימורים באנגלית (finishes in English) | The same list in English, in the same order (optional; missing names show in Hebrew) |
| מחיר לשכבה (₪) (price per coat) | One price for every finish, per coat: 1 coat = this price, 2 coats = twice. Empty = price confirmed with the customer. `0` = included |

- Anything sent from a browser can be altered, so each order takes its size and price from this tab, not from the website.
- If you change a price, an order placed in the next few minutes may show the old price on the site. The Sheet still records the new price and adds an internal note.
- If the Sheet can't be reached, visitors see the last copy their browser saved; first-time visitors see an empty shop until it loads.

## Step 6: Test
1. On the website, open a product page and send a test order.
2. Check the shop shows only your products from the מוצרים (products) tab.
3. Within a few seconds of ordering: a new row in **הזמנות** (orders), with the size and price already filled in, and a "הזמנה חדשה SH-…" (new order) email. About a minute later the **דף עבודה** (work sheet) column changes from `בהכנה…` to a link, and you get an email with `SH-…_workplan.pdf`. (The first time, Google may ask you to allow the script to manage triggers: allow it.)
4. Change the row's status to **"אושר"** (approved). The test email address gets a confirmation email.
5. Change the status to **"שולם"** (paid). The work sheet is not made again (it already exists).
6. Sign up to the newsletter on the website and check the address appears in **ניוזלטר** (newsletter).

---

## Opening and closing orders (the "הגדרות" tab)
| Setting | What it does |
|---|---|
| הזמנות פתוחות (orders open) | `כן` (yes) = customers can order. `לא` (no) = ordering is off across the whole site. The cell turns green or red |
| הודעה כשסגור (closed message) | The Hebrew text shown on the site while ordering is off |
| הודעה כשסגור (אנגלית) (closed message, English) | The same text for the English site |
| חוזרים בתאריך (back on) | Optional. The day you start taking orders again, shown in the message. Format: a date, e.g. `2027-01-05` |
| סרטון אינסטגרם בעמוד הבית (Instagram video on the home page) | A link to an Instagram reel or post, e.g. `https://www.instagram.com/reel/ABC123/` (in Instagram: ⋯ → Copy link). The home page shows it under 'מהסדנה באינסטגרם' with a link to the Instagram page. When a new video goes up, paste its link here; the site shows it within a few minutes. Empty = the section is hidden |

While ordering is off:
- A banner with your message appears at the top of every page.
- Order forms are replaced by your message and a "Notify me on WhatsApp" button. Order buttons are hidden.
- Product pages, prices and the newsletter keep working.
- The Sheet also refuses any order sent while it is off, so an order from a page opened before you switched it off is blocked too. The customer sees your message.

Changes appear on the site within about 5 minutes (visitors' browsers keep a copy for a few minutes). Orders are blocked immediately.

The `orders` settings in `site-data.js` still work, but the Sheet switch is the easier one to use.

## Daily use
- **Statuses:** חדש (new) → בבירור (checking) → **אושר** (approved: confirmation email sent) → ממתין לתשלום (awaiting payment) → **שולם** (paid: work sheet created) → בייצור (in production) → מוכן למשלוח (ready to ship) → נמסר (delivered) → נסגר (closed). You can set **בוטל** (cancelled) at any point.
- Fill in **תאריך אספקה** (delivery date) and **הערות פנימיות** (internal notes) before marking "שולם" (paid) so they appear on the work sheet.
- **The "שורש" menu:**
  - *יצירת דף עבודה לשורה המסומנת* (create a work sheet for the selected row): creates the work sheet again.
  - *בדיקת תבנית חיתוך* (check cut template): shows the cut list without creating a file. Useful when building a new template.
  - *הוספת תבניות מוכנות ללשונית תבניות חיתוך* (add ready templates): adds a ready template (parts, hardware, materials) to **תבניות חיתוך** for every product that has none (matched by product ID or its 'תוכנית בנייה'). Your existing rows are never changed. `setup` does the same.
  - *סיכום כל ההזמנות* (summary of all orders): counts orders by status, paid revenue, open (unpaid) amount, coupon discounts, shipping, and totals per product and per month. The full table is written to a tab called **סיכום הזמנות** (created on first use, refreshed every time); cancelled orders are not counted in the sums.
  - *סיכום כל ההזמנות* (summarize all orders): fills the **סיכום הזמנות** tab (by status, paid / open amounts, discounts, shipping, per product, per month) and shows a short popup.
  - *כמה הזמנות לכל מוצר* (orders per product): fills the **הזמנות לפי מוצר** tab: for each product, how many orders, how many are open (not paid yet), in work (paid, not delivered yet), delivered/closed, and the total amount. Cancelled orders are not counted. Run it again to refresh.
  - *ייצוא הזמנות ל-PDF (עם מסננים)* (export orders to PDF with filters): dates (empty = no limit), product, status (one status, or the groups open / in work / paid), delivery or pickup, delivery area, finish, coupon (with / without / a code), and optionally cancelled orders. Click **יצירת PDF**. The PDF has the chosen filters at the top, a summary, a per-product table and the list of orders (with finish + coats, delivery or pickup + area, assembly), on a landscape page; it is saved in the Drive folder **"שורש — דפי עבודה" → "דוחות" → year**.
  - *סידור תיקיית הדרייב* (tidy the Drive folder): see the Drive folder notes below.
  - *ארכיון: הזמנות שהסתיימו* (archive finished orders): orders with status נמסר / נסגר / בוטל (optionally only those from before a date) are saved in the Drive folder **"שורש — דפי עבודה" → "ארכיון הזמנות" → "קבצי ארכיון"** as a PDF and as a Google Sheet with every column, and only then removed from **הזמנות**. Each archived order's work plan PDF and its photo folder move along, into **ארכיון הזמנות → דפי עבודה** and **ארכיון הזמנות → תמונות מהסדנה** (links in the archive Sheet keep working; a file that can't be moved is named in the dialog and the archive goes on). Work plans are also found by name (`<order>_workplan.pdf` in every month folder, old `דף עבודה <order>` docs), and any work plan or photo folder of an order no longer in **הזמנות** (e.g. archived before this version) moves too; the button works even with no finished orders, to move only those leftovers. Open and in-work orders stay. Order numbers keep counting (never repeat). Archived orders no longer show on the website's 'Where is my order?' page, and the summary / per-product menus then count only the orders left in the tab.
  - *שליחת עדכון לרשימת התפוצה (ניוזלטר)* (send an update to the newsletter list): write a title and text (optional button link and English version), click 'test to me' first, then 'send to all'. It goes only to people with **כן** in 'הסכמה לדיוור' and nothing in 'הוסר מהרשימה'; every email has a one-click unsubscribe link that fills 'הוסר מהרשימה' automatically. Nobody gets the same update twice; with a free Gmail account about 100 people a day, the rest go the next time you click send.
  - *הסרה מרשימת התפוצה (שורות מסומנות)* (remove from the list): for people who ask by reply, WhatsApp or phone. In the **ניוזלטר** tab select their row (or several rows) and choose this; it writes today's date in 'הוסר מהרשימה'. Someone who signs up again on the site is put back on the list.
  - *התקנה מחדש* (re-run setup): adds new tabs and columns after a code update. It does not delete data.
- Drive folder **"שורש — דפי עבודה"** is kept in sub-folders (a short **"קרא אותי"** doc in it explains them):
  - **דפי עבודה / <year-month>**: each order's `<order number>_workplan.pdf` to print, by order month. Only the PDF is kept; making it again replaces the old one.
  - **דוחות / <year>**: PDFs from *ייצוא הזמנות ל-PDF*.
  - **ארכיון הזמנות**: archived orders, in 3 folders: **קבצי ארכיון** (PDF + Sheet of each archive run), **דפי עבודה** and **תמונות מהסדנה**. Older archive files left loose in ארכיון הזמנות move into קבצי ארכיון on the next archive run or with *סידור תיקיית הדרייב*.
  - Menu *סידור תיקיית הדרייב* (also run by `setup`) moves older loose files into these folders and creates the "קרא אותי" doc. Safe to run again; other files are left alone.

### Order tracking: what is urgent, new, late or waiting
All of this fills itself in. Run **setup** once after pasting the new code (adds the columns, the settings rows and the morning trigger).
- **Row colour = status.** Every status has its own soft colour (hover over the **סטטוס** header for the key): חדש yellow, בבירור light purple, אושר light orange, ממתין לתשלום light red, שולם green, בייצור blue, מוכן למשלוח teal, נמסר / נסגר grey, בוטל grey with grey text.
- **דחיפות** (urgency) column D, right after **סטטוס** (setup moves it there with its data), also shown as the colour of the **order number** (column A):
  - 💸 refund: a paid order (**תאריך שולם** filled) that was set to **בוטל**: '💸 להחזיר ₪1,250' (red) until you write the refund date in the column **הוחזר**;
  - 🔴 late, or the delivery date (**תאריך אספקה**) is in 3 days or less (e.g. '🔴 אספקה מחר', '🔴 באיחור יומיים');
  - ⏳ stuck: the order has been in its status longer than allowed in **'תקוע בשלב אחרי (ימים)'** (tab **הגדרות**, default `חדש 1, בבירור 3, שולם 3, בייצור 21`; write step + days, comma-separated; a step not written = no limit; empty = off). Counted from the step's date (חדש / בבירור: the order date). Example: '⏳ תקוע 4 ימים ב-בבירור' (orange). Only 🔴 comes before it;
  - ⚠️ work plan not made: **דף עבודה** still says 'בהכנה…' 30 minutes after the order (or after 'שולם'), so the background job failed: menu שורש → *יצירת דף עבודה לשורה המסומנת*. Also listed in the morning email;
  - 🟠 delivery date this week (up to 7 days);
  - 📅 paid / in production (שולם / בייצור) with no **תאריך אספקה**: '📅 לקבוע תאריך אספקה' (orange), and the empty date cell is red. The *סיכום כל ההזמנות* summary counts them;
  - 🔵 new order, not handled yet (status חדש);
  - 🚚 ready with delivery (מוכן למשלוח + משלוח) and no delivery date in the next 7 days: '🚚 לתאם משלוח' until **נמסר**;
  - ⚪ waiting for the customer: payment (אושר / ממתין לתשלום) or pickup (מוכן למשלוח + איסוף עצמי), with the days and the reminder, e.g. '⚪ ממתין לתשלום 6 ימים · תזכורת נשלחה', '⚪ ממתין לאיסוף 3 ימים' (from **תאריך אושר** / **תאריך מוכן למשלוח**);
  - empty: in work with no time pressure, or finished.
  It updates when you change the status, the delivery date, אופן קבלה or הוחזר, every morning, and from menu *עדכון דחיפות עכשיו*.
- **Delivery date with the weekday:** **תאריך אספקה** shows e.g. 'יום א׳ 20/12/2026' (cell format set by setup; you still type just the date). The morning email shows the day too.
- **Compact view:** the first 4 columns (מספר הזמנה, תאריך, סטטוס, דחיפות) stay in sight when you scroll sideways, and the rarely used columns (מזהה מוצר, sizes, דף עבודה, שפה, the 'email sent' / reminder columns, the step dates) are in groups that fold with the '−' / '+' above the column letters. Setup folds them; menu *הזמנות: הצגת כל העמודות* opens all, *הזמנות: תצוגה מקוצרת* folds them again. Nothing is moved or deleted.
- **Date of every step:** **תאריך אושר / שולם / בייצור / מוכן למשלוח / נמסר** get the date and time when the status changes to that step (ממתין לתשלום keeps the approval date; נסגר fills נמסר only if empty). Changing several rows at once (drag or paste) also fills the dates (only empty ones) and the urgency of every row, gives back the coupon of every row set to בוטל, and queues the work plan of every row set to שולם that has none; it sends no customer emails: for those, change one row at a time.
- **Photos of each order:** about a minute after an order arrives (and for every open order when you run setup), a folder `<order> · <product> · <name>` is opened inside your Drive folder **תמונות מהסדנה** (its ID is `ORDER_PHOTOS_FOLDER_ID` at the top of Code.gs), and its link goes into the order's **תמונות מהסדנה** column. Upload photos of that piece there if you want (up to 6 are sent, 10 MB each). When the status becomes **בייצור**, the customer gets an email with those photos inside, saying it is their own piece being made. Empty folder = no email; upload later and use menu שורש → שליחת תמונות מהסדנה ללקוח.
- **How the customer pays:** the order-confirmed email and the payment reminder show the order's **קישור לתשלום**. A link (https://…) becomes a 'לתשלום מאובטח' button; plain text such as `בביט למספר 055-4697875` becomes a 'לתשלום:' line with the amount. If the cell is empty, the **הגדרות** row **אמצעי תשלום ברירת מחדל** is used (link or text); if that is empty too, the usual note is shown.
- **וואטסאפ** column: a '💬 וואטסאפ' link per order. Click → WhatsApp opens to that customer with 'שלום <name>, לגבי הזמנה SH-… (<product>)' ready (English for English orders). The same link is next to the phone in the new-order email.
- **Possible double order:** a new order with the same phone and the same product as an open order from the last 48 hours gets 'ייתכן שכפולה של SH-…' in **הערות פנימיות**, and it is the first line in the new-order email's 'לבדוק:' box. Nothing is deleted: you decide.
- **'לבדוק:' box in the new-order email:** every warning the system wrote in **הערות פנימיות** (possible double order, price on the site differs from the Sheet, coupon not applied, product missing from **מוצרים**, 'from stock' but no longer in stock, assembly asked with pickup…) is listed in a yellow box at the top of the email, and the subject starts with ⚠️. No warnings = no box.
- **Returning customer:** a new order from a phone that already has orders (in **הזמנות** or archived; cancelled ones don't count) gets 'לקוח חוזר: הזמנה קודמת SH-…' (or 'N הזמנות קודמות (…)') in **הערות פנימיות** and a blue line in the new-order email.
- **Filter views** (menu *יצירת תצוגות סינון להזמנות*, also run by setup): saved views in **הזמנות**: **חדשות** (חדש / בבירור), **ממתינות לתשלום** (oldest approval first), **בעבודה** (שולם / בייצור / מוכן למשלוח, by delivery date), **לאיסוף או משלוח** (the same, only with a delivery date, by date). Choose one in Data → Filter views (נתונים → תצוגות סינון); others working in the Sheet are not affected. Needs the **Google Sheets API** service once: in the Apps Script editor, Services (+) → Google Sheets API → Add.
- **Next step in one click:** select any cell of an order and choose menu שורש → *לשלב הבא (שורה מסומנת)*. The order moves one step (חדש → בבירור → אושר → ממתין לתשלום → שולם → בייצור → מוכן למשלוח → נמסר → נסגר) exactly as if you picked it in the list (step date, colour, urgency, customer email), and a message says what happened, e.g. 'SH-2026-0012: שולם → בייצור, נשלח מייל עם התמונות'. It never moves to בוטל; at נסגר / בוטל it does nothing.
- **Date in front of internal notes:** type a new line at the end of **הערות פנימיות** (or in an empty cell) → it moves to the top with the day, e.g. '12/12: ביקש לדחות לשבוע הבא', above the older lines. Fixing a typo inside existing text changes nothing. Notes the system writes get the day too.
- **Estimated hour on the delivery date:** **תאריך אספקה** shows day, date and hour ('יום א׳ 20/12/2026 14:00'). Type e.g. `20/12/2026 14:00`; a date without an hour shows 00:00, which means 'no hour' and the customer is told only the day. The hour appears in the customer message ('… בשעה 14:00'), the morning email ('מחר 11:30'), the work plan and the status page; changing only the hour also sends an update.
- **Delivery date email:** when you type or change **תאריך אספקה** on an order in שולם / בייצור / מוכן למשלוח, the customer gets a short message after **הגדרות → 'הודעת תאריך אספקה אחרי (דקות)'** minutes from your last change (default 5; 0 = at once) (a quick fix of a wrong date sends only the final one): 'הספסל יהיה מוכן בסביבות יום א׳ 20/12/2026', or 'עדכון: …' when the date changed, with the status-page link (Hebrew/English). A date typed before payment is sent when the order becomes שולם. The automatic estimate written at שולם is **not** sent. The date sent is saved in **תאריך אספקה שנשלח ללקוח**. Turn off in **הגדרות**: **'מייל תאריך אספקה ללקוח'** = לא.
- **WhatsApp instead of email (Kapso):** the Hebrew order form has a ticked box 'אני רוצה לקבל עדכונים על ההזמנה בוואטסאפ (במקום מייל)', saved as **עדכונים בוואטסאפ** (כן / לא). When **הגדרות → 'הודעות וואטסאפ ללקוח'** = כן (default לא), those customers get the order messages as approved WhatsApp templates through Kapso instead of email: approved (+ total + how to pay), payment reminder, production started, delivery date, ready for pickup / delivery, pickup reminder, cancelled. 'Order received' and the workshop-photos email are still emailed too (WhatsApp is sent in addition). English orders, unticked box or a failed message → the email, as before; **הודעות וואטסאפ** shows each message ('12/12 10:30 אושרה ✓' or '✗ <reason>', newest on top) and a failure also goes into **הערות פנימיות**. Setup: (1) the Kapso API key in Apps Script → ⚙️ Project Settings → Script Properties → `KAPSO_API_KEY` (never in the code); (2) the phone number ID is `KAPSO_PHONE_NUMBER_ID` in `CONFIG`; (3) the 9 templates created in Kapso (WhatsApp → Templates; names in `WA_TEMPLATES` in Code.gs, texts in the doc 'WhatsApp order templates (Kapso)'), category Utility, language Hebrew; (4) menu *בדיקת וואטסאפ (הודעת ניסיון אליך)* sends a test; (5) then set the הגדרות row to כן. Google asks once to allow the external connection. **Channel per stage:** 8 הגדרות rows 'ערוץ: התקבלה / אושרה / תזכורת תשלום / בייצור / תאריך אספקה / מוכן / תזכורת איסוף / ביטול', each a dropdown וואטסאפ / מייל / שניהם (defaults: התקבלה and בייצור = שניהם, the rest = וואטסאפ). וואטסאפ = WhatsApp only (email if it can't be sent); מייל = email only; שניהם = both. Workshop photos go only by email, so 'ערוץ: בייצור' = וואטסאפ means no photos.
- **Template texts (2026-12-16):** the owner's new wording. Values sent per template: received = name, order no. · in_production = name, order no. · ready_pickup = name, order no., product, workshop address, pickup days/hours · ready_delivery = name, order no., product, delivery date ('ביום …' or 'במועד שנתאם איתך בקרוב') · pickup_reminder = name, order no., product, address · thank_you = name, social links sentence, Google review sentence. The new wording is in the `_v2` templates (see below), so Code.gs can be installed before they are approved.
- **Form protection (security review 28/12/2026):**
  - **Limits** (CacheService, constants `LIMITS` in Code.gs): orders 3 per phone and 3 per email per hour, 20 per hour for the whole site; recommendations 10 per 6 hours; newsletter 3 per email per 6 hours, 30 per hour; order-status lookups 10 per phone per hour; wrong coupon codes 30 per hour (then all coupon checks wait for the hour). Over the limit the site says to try again later or write on WhatsApp.
  - **Name** in orders and recommendations: up to 40 characters, no links (it goes into WhatsApp messages and emails).
  - **Cloudflare Turnstile** (anti-bot, free): off until both keys are set. Site key → assets/site-data.js `forms.turnstileSiteKey`; secret key → Apps Script → Script Properties → `TURNSTILE_SECRET`. With the secret set, a form without a valid token is refused.
  - **Coupons:** 'נוצלו' goes up when the order is marked שולם, not when it is placed (orders from before 28/12/2026 were already counted).
  - **Recommendation photos** are private until 'לפרסם' = כן (then shared by link; back to לא = private). Daily backup run fixes any that were missed.
  - **Newsletter double opt-in:** new sign-ups are 'ממתין לאישור' and get an email with a confirmation link; only after the click they become כן (only כן gets the newsletter).
  - **Errors:** the browser gets only 'server'; the details are in Apps Script → Executions.
  - **Prices only from the Sheet (30/12/2026):** product, assembly and finish prices are never taken from the browser. Missing in 'מוצרים' → the cell stays empty with a note 'לתמחר ידנית' (and what the site showed). Shipping is computed by the Sheet from the zones in assets/site-data.js on the live site (read as text, cached 1 hour): pickup price, zone price, freeAbove, free-shipping coupon; a different value from the browser is corrected and noted. If the site can't be read: the browser's value only if 0–1000, noted 'לא נבדקו'.
  - **Content-Security-Policy (30/12/2026):** every page has a CSP meta tag (dev/build2.py `CSP`): scripts only from the site, Cloudflare Turnstile and the 404 page's inline script (sha256). A new outside service (fonts, form provider, embed) must be added to `CSP` in build2.py, or it will be blocked. No inline onclick/onerror. Test: dev/csp_test.py.
- **Recommendations (home page 'ממליצים עלינו'):** visitors send first name, 1–5 stars, text and one optional photo (shrunk to 1600 px in the browser). Each goes to the new tab 'המלצות' with 'לפרסם' = לא, the photo to Drive folder 'המלצות' (shared by link), and you get an email. Set 'לפרסם' = כן to show it on the site (newest first, up to 12, within ~5 minutes); back to לא removes it. 'חדש בסדנה' is hidden when no product has 'חדש' = כן.
- **Work plan from your planning sheet:** מוצרים → 'גיליון תכנון (קישור)' = link to the product's tab in your planning sheet (open the tab, copy the address bar, so it ends with #gid=…). The work plan then shows that tab's Cut List, Buy List and Boards Buy List (rows with 0 / N/A left out, 'Area Factor' column dropped) instead of the cut template, plus the '1D Cutting Optimization Work Plan' (per item; columns that are empty everywhere are left out). More than one item ordered: an extra column with the amount for all items (beams: 'at most'). If the tab can't be read, the work plan says so and uses the cut template. The quantity ordered is always shown at the top.
- **Order photo folder, for you:** each new order gets its 'תמונות מהסדנה' folder right away. The new-order email has a link '📷 תיקיית התמונות מהסדנה', and the work plan PDF has a QR code (made by quickchart.io) that opens the folder on your phone for uploading photos. The folder stays private to your Google account.
- **WhatsApp to you on a new order:** הגדרות → 'וואטסאפ אליי על הזמנה חדשה (טלפון)' = your personal number (not the business number). Needs the Kapso template `shoresh_new_order_owner` (order no., product, customer, folder link). Empty = off.
- **Business WhatsApp number (since 22/12/2026): 055-4697875.** On the site: assets/site-data.js (whatsapp, phone). In Code.gs: CONFIG.KAPSO_BUSINESS_PHONE. Kapso Phone number ID 1568194803041557 (in CONFIG; a Script Property KAPSO_PHONE_NUMBER_ID, if set, wins).
- **_v2 templates:** the 16/12 wording lives in new templates named `…_v2` (e.g. `shoresh_order_received_v2`). Until a _v2 template is approved, the code sends the old template (same name without _v2) with its old values, and 'הודעות וואטסאפ' shows '✓ (נוסח ישן)'. So Code.gs can be installed now.
- **Pickup address and hours:** הגדרות → 'כתובת הסדנה' (default קיבוץ מעוז חיים) and 'ימים ושעות איסוף' (free text; empty = 'נתאם איתך בהודעה'). Used in WhatsApp and email.
- **Delivery-date WhatsApp:** pickup orders get `shoresh_due_pickup` ('הזמנה X תהיה מוכנה לאיסוף בתאריך …'), delivery orders get `shoresh_due_delivery` ('הזמנה X מוכנה. השליח צפוי למסור אותה בתאריך …'). Until those templates are approved, the old `shoresh_delivery_date` is sent instead. The email uses the same wording.
- **Delivery-date message not sent?** Mark the order row → menu שורש → 'בדיקת הודעת תאריך אספקה (שורה מסומנת)'. It lists every condition (✓ / ✗ / ⚠ = email goes instead of WhatsApp) and, when all is fine, offers to send now. The column 'תאריך אספקה שנשלח ללקוח' may be folded in the compact view ('הזמנות: הצגת כל העמודות' shows it).
- **Workshop photo on WhatsApp at 'בייצור':** when the order's photo folder has a photo (jpeg/png up to 5 MB), the WhatsApp 'בייצור' message is the template `shoresh_in_production_photo_v3` with that first photo on top, plus 'עוד תמונות מחכות לך במייל.' whenever the customer has an email address (the photo email is then sent too), or 'נשלח עוד עדכונים בהמשך.' when there is no email. No suitable photo, or the upload fails → the plain `shoresh_in_production` text template. The photo is uploaded to WhatsApp through Kapso (`/media`).
- **Thank-you after delivery:** when an order becomes **נמסר**, the customer gets 'תודה שקנית אצלנו' once, after **הגדרות → 'הודעת תודה אחרי (דקות)'** minutes (default 60; 0 = at once; לא = never), only if the order is still נמסר / נסגר then. It asks for a Google review (**'קישור לביקורת בגוגל'**; empty = 'נשמח לשמוע מה דעתך') and lists the social links filled in **'קישור אינסטגרם' / 'קישור פייסבוק' / 'קישור יוטיוב' / 'קישור טיקטוק'**. Channel: **'ערוץ: תודה'**; WhatsApp template `shoresh_thank_you`. Date in **הודעת תודה נשלחה**. A one-off trigger sends it; the morning run is a backup.
- **Status moved back by mistake:** changing the status to an earlier step (e.g. נמסר → בייצור, or out of בוטל) shows a pop-up: 'SH-… חזרה מ"נמסר" ל"בייצור". מיילים ללקוח לא נשלחו. לבטל?'. כן = the old status comes back; לא = the change stays. Either way no customer email is sent and the step dates don't change. (In the phone app there is no pop-up: the change stays, with no emails.)
- **Estimated delivery date at 'שולם':** when an order becomes **שולם** with an empty **תאריך אספקה**, it is filled with the paid date + the product's **זמן הכנה (שבועות)** from **מוצרים** (a range like '3–4' uses the higher number), and **הערות פנימיות** says 'תאריך אספקה משוער…'. Change it any time. No making time = stays empty (📅 warning).
- **A sold 'ready now' piece:** when an order taken **מהמלאי** becomes **אושר** or **שולם**, that product's **מוכן במלאי** in **מוצרים** becomes 'לא', so the site stops offering it (within ~5 minutes), with a note in **הערות פנימיות**. If the order is cancelled, set it back to 'כן' yourself.
- **Cancellation email:** when the status becomes **בוטל**, the customer gets a short email once (date in **מייל ביטול נשלח**): 'הזמנה SH-… בוטלה', plus 'ההחזר יועבר אליך בימים הקרובים' if it was already paid (Hebrew/English). Not sent when several rows change at once. Turn off with `SEND_CANCEL_EMAIL: false`.
- **'Ready' email:** when the status becomes **מוכן למשלוח**, the customer gets a short email once (date in **מייל מוכן נשלח**): pickup → 'ready for pickup' + the workshop address (`PICKUP_ADDRESS` in `CONFIG`, empty = 'we'll arrange the pickup') and how to coordinate; delivery → 'we'll contact you to arrange delivery' + the delivery date if filled. Turn off with `SEND_READY_EMAIL: false`.
- **Automatic payment reminder:** every morning, orders in **אושר / ממתין לתשלום** for at least **'תזכורת תשלום אחרי (ימים)'** days (tab **הגדרות**, default 2, 0 = off), counted from **תאריך אושר** (older orders: **מייל אישור נשלח**), get one email with the total and the payment link (Hebrew/English). The date goes in **תזכורת תשלום נשלחה**, so it is sent once. Menu *תזכורת תשלום ללקוח (שורה מסומנת)* sends one now (also again).
- **Automatic pickup reminder:** every morning, pickup orders (**איסוף עצמי**) in **מוכן למשלוח** for at least **'תזכורת איסוף אחרי (ימים)'** days (tab **הגדרות**, default 4, 0 = off), counted from **תאריך מוכן למשלוח** (older orders: **מייל מוכן נשלח**), get one short email (Hebrew/English): 'the <product> is waiting for you at the workshop, reply or WhatsApp to arrange pickup' (+ `PICKUP_ADDRESS`). The date goes in **תזכורת איסוף נשלחה**. Menu *תזכורת איסוף ללקוח (שורה מסומנת)* sends one now (also again).
- **Morning email** (~07:00, `MORNING_HOUR` in `CONFIG`; **'מייל בוקר'** in **הגדרות**: כן / לא): a money line under the title ('ממתין לתשלום: ₪4,800 (3) · בעבודה: ₪12,300 (5) · יוצא השבוע: ₪3,100 (2)', from **סה"כ לתשלום**), cancelled orders still to refund (💸), late orders, stuck orders (⏳, longest first), orders to go out in the next 7 days, new orders not handled yet, orders waiting for payment (days since approval, ⏰ = past the reminder days), ready for pickup (days ready, 'תזכורת איסוף נשלחה'), in work, and the payment / pickup reminders sent that morning. Orders whose work plan was not made (⚠️) get their own section. Lines in 🔴 late, waiting for payment and waiting for pickup end with **📞** (opens the dialer) and **WhatsApp** (chat with a ready message); nothing is sent by itself. When 10 or more finished orders (נמסר / נסגר / בוטל without an open refund) ended over 30 days ago, a grey line at the bottom suggests the archive (nothing is archived by itself). Each order number links to its row. Not sent on a day with no open orders and nothing to refund. Menu *שליחת מייל הבוקר עכשיו* sends it now.

### Approving an order
1. Check the order. The price is already filled in from the Products tab. Correct **דמי משלוח (₪)** (shipping fee) if needed.
2. If you have a payment link, paste it in **קישור לתשלום** (payment link).
3. Set the status to **"אושר"** (approved). The customer gets an email in Hebrew or English, depending on the language they ordered in. It lists the item, size, price, discount, shipping, **total** and payment link.
4. **סה"כ לתשלום (₪)** (total to pay) fills itself in, and **מייל אישור נשלח** (confirmation sent) is ticked so the email is never sent twice.
- If the price is empty, the customer is **not** emailed and you get a reminder instead. Fill in the price and set "אושר" (approved) again.
- To stop customer emails entirely, set `SEND_CUSTOMER_CONFIRMATION` to `false` in `CONFIG`.

### Delivery, pickup and assembly
- Customers choose **משלוח עד הבית** (delivery) or **איסוף עצמי מהסדנה** (pickup). The order shows this in **אופן קבלה** (how received).
- Products are priced as **kits for self-assembly**. If the product has an assembly price, customers can tick **הרכבה** (assembly) for that extra amount. Not available with pickup.
- The order shows **הרכבה** (yes/no) and **מחיר הרכבה (₪)**. The total, the emails and the work sheet include it.
- **Finish and coats:** the order form has two dropdowns: finish (from **גימורים**) and coats (1 or 2), with the price on the coats choice. The order's **גימור** column gets the chosen finish, **שכבות גימור** gets 1 or 2, and **תוספת גימור (₪)** gets **מחיר לשכבה** × coats (from the מוצרים tab, not the website). Empty **מחיר לשכבה** = price confirmed with the customer (a note is added in **הערות פנימיות**). The total, the emails and the work sheet include it. Coupons apply to the product price only.
- **Older Sheets (גימור א / ב / ג columns):** running **setup** once moves them to the new layout: the names become one **גימורים** list, **מחיר לשכבה** takes the old **מחיר שכבה שנייה** (or **מחיר גימור א** if that was empty), and the old columns are deleted. Check the price per coat afterwards.
- To offer assembly only in some areas later: in `site-data.js`, `assembly: { zones: ['center', 'sharon'] }` (zone ids from `shipping.zones`).

### Cancelling
Status **"בוטל"** (cancelled) returns the coupon use (if any) to the coupon's count. This happens once only, even if you switch statuses back and forth.

## Coupons (the "קופונים" tab)
Each row is a code. Codes are checked **in the Sheet**, not on the website, so nobody can read the list of codes in the site's public source code.

| Column | What to enter |
|---|---|
| קוד (code) | Letters and numbers, e.g. `SUMMER15`. Upper or lower case doesn't matter |
| פעיל (active) | `כן` (yes) or `לא` (no). Set to `לא` (no) to stop a code immediately |
| סוג (type) | `אחוז` (percent), `סכום` (fixed amount in ₪) or `משלוח חינם` (free shipping) |
| ערך (value) | 10 = 10% / 200 = ₪200. Leave empty for free shipping |
| תאריך התחלה / סיום (start / end date) | Validity. Empty = no limit. The end day is included |
| כמות מקסימלית (maximum uses) | Total number of uses. Empty = unlimited |
| נוצלו (used) | Counts up by itself with each order. You can reset it by hand |
| מינימום הזמנה (₪) (minimum order) | Empty = no minimum |
| חל על (applies to) | Empty = all products. Or product IDs or rooms, comma-separated: `balcony-bench, outdoor` |

- The examples WELCOME10, BALCONY200 and FREESHIP are created **inactive**. Activate them only if you want to use them.
- On the website, a "בדיקה" (check) button tells the customer at once whether the code is valid. The Sheet checks the code again when the order is saved, against the Products tab price, so the limit and dates can't be bypassed.
- If a code runs out between the check and the order being sent, the order is saved **without** the discount and a note is added to הערות פנימיות (internal notes).
- To hide the coupon field on the website: in `site-data.js`, set `coupons: { enabled: false }`.

## Website settings (`assets/site-data.js`)
- **`products.source`**: `'sheet'` (default) shows only the products from the מוצרים (products) tab. `'file'` uses the `PRODUCTS` list in `site-data.js` instead. The products in `site-data.js` are only examples, shown while no Sheet URL is set.
- **`orders.open`**: `false` closes ordering (the "הגדרות" tab in the Sheet does the same without editing files). A banner appears on the site and order forms are replaced with a "Notify me on WhatsApp" button.
- **`orders.closedFrom` / `orders.closedUntil`**: a scheduled closure, e.g. a holiday from `'2026-12-20'` to `'2027-01-05'`. The site closes and reopens by itself. Both dates are included.
- **`orders.closedMessage_he`**: the text shown while closed. `banner: false` hides the top banner.
- **`orders.approval`**: `'manual'` (recommended): every order waits for your approval, and payment is requested only in the approval email. `'auto'`: if a product has a payment link, a "Pay" button appears on its page.
- **`shipping.zones`**: each zone has `price` (₪) and `days` (delivery time). **`price: null`** means "price confirmed with you". That is the current setting, until you decide on prices. `0` = free.
- **`shipping.freeAbove`**: free shipping above an amount, e.g. `2000`. `null` = off.
- **`shipping.pickup`**: pickup from the workshop (`enabled`, `price`).
- **`shipping.enabled: false`** hides the delivery area field entirely.

## Adding a cut template for a product
The **תבניות חיתוך** (cut templates) tab has one row per part:

| Column | What to enter |
|---|---|
| מזהה מוצר (product ID) | Same as the product's `id` in `site-data.js` |
| סוג (type) | `חלק` (part) for wood parts, `פרזול` (hardware) for screws, hinges etc., `חומר` (material) for glue, fabric and other consumables |
| חלק / כמות (part / quantity) | Part name and number of pieces |
| נוסחת אורך / רוחב (length / width formula) | In millimetres. A fixed number (`300`) or a formula using **L** (length), **W** (depth) and **H** (height) from the Products tab, in mm |
| עובי (thickness) | In mm |
| חומר (material) | `עץ` = the wood of the order (oak, iroko…). Anything else (e.g. `דיקט`) is shown by name |

Because sizes are now fixed, plain numbers are enough. Formulas still work and save time if you later sell the same piece in a second size.

**Formula examples:** `L-90` (product length minus 90 mm), `(W-10)/3` (a third of the depth minus gaps), `H-22`.
Only numbers, L, W, H, `+ - * /` and brackets are allowed.

### What the work plan PDF works out from the template
- **עץ לקנייה (wood to buy):** parts narrower than 20 cm are packed onto 3 m or 4 m boards (whichever needs less wood for that size), with the cutting layout per board and the offcut, 5 mm per saw cut. Parts 20 cm wide or more, and plywood, are listed as panels with their size and the total m² (+10%).
- **פרזול וחומרים (hardware and materials):** every `פרזול` and `חומר` row, plus sandpaper discs per grit (80 / 120 / 180, boards also 240) by surface area.
- **גימור: כמויות (finish amounts):** surface area of all parts × coats ÷ coverage (solid paint 8, semi-transparent 12, lacquer 10, oil 15, hard-wax oil 24 m² per litre) + 15%, and the can size to buy. An estimate: check the can.
- Products with no rows in the tab use the built-in ready template (the PDF says so).

> ⚠ **The ready templates are starting points.** Before relying on any template, build one piece from it and check every measurement. A mistake in a template repeats in every order.

## Updating the code later
Paste the new code → save → **Deploy → Manage deployments →** pencil → Version: **New version → Deploy**.
The URL stays the same, so nothing changes on the website.
After a code update that adds tabs or columns, also run **"התקנה מחדש"** (re-run setup) from the "שורש" menu.

## Later: automatic payment confirmation
The code can already receive a "paid" message from a payment provider (`action=paid`, the order number and a password in `CONFIG.PAYMENT_TOKEN`).
When you choose a payment provider, we'll connect it so you don't have to change the status by hand.

> 🔒 Write the password **only in the Apps Script editor**, never in the `Code.gs` file in the website folder: that folder is public on GitHub.
- **Quantity:** customers choose how many items with − / + in the order form (1–10; `MAX_QUANTITY` in Code.gs and `orders.maxQuantity` in site-data.js). The order's **כמות** column gets the number, and **מחיר (₪)**, **מחיר הרכבה (₪)** and **תוספת גימור (₪)** are already for all the items (per item × quantity), so totals, emails and reports stay right. Delivery is charged once. If you change **כמות** by hand, change those prices too. The work plan multiplies every part, board and finish amount by the quantity.
