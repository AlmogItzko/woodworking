# Sheet columns: what each one means

One line per column. **(auto)** = filled by the system, don't type in it. Everything else is yours to fill or change. In הזמנות, the 'Who fills it' column says where each value comes from.
Never delete, rename or move columns by hand: the system relies on the names. Removed columns are deleted by running `setup`.

## הזמנות (orders)

**Who fills it:** **Website** = from the customer's order form · **מוצרים** = copied from the מוצרים tab when the order arrives · **System** = calculated or recorded automatically · **You** = you type or change it.
Only the **You** columns need your hands; don't edit the others (fix the source instead, e.g. a price in מוצרים).

| Column | Who fills it | Meaning |
|---|---|---|
| מספר הזמנה | System | Order number, e.g. SH-2026-0012. Never repeats, also after archiving |
| תאריך | System | When the order arrived |
| סטטוס | **You** | Dropdown: חדש → בבירור → אושר → ממתין לתשלום → שולם → בייצור → מוכן למשלוח → נמסר → נסגר (or בוטל). Starts as חדש. Changing it sends the matching customer email |
| שם / טלפון / אימייל / עיר | Website | Customer details |
| מוצר / מזהה מוצר | Website | Product name and its ID |
| אורך / עומק / גובה (ס"מ) | מוצרים | Product size |
| עץ | מוצרים | Wood |
| גימור | Website | The finish the customer chose |
| הערות לקוח | Website | What the customer wrote in the form |
| מחיר (₪) | מוצרים | Product price (the website's price is ignored) |
| תאריך אספקה | **You** | The promised delivery / pickup date. Drives the urgency, the morning email and the customer's status page |
| דף עבודה | System | Link to the work plan PDF. "בהכנה…" for about a minute after the order |
| שפה | Website | he / en: the language of the customer's emails |
| הערות פנימיות | **You** + System | Your private notes. The system also adds warnings here (price differences, missing data, possible double order) and 'לקוח חוזר' |
| קופון | Website | Coupon code the customer typed |
| הנחה | System | Discount, checked against the קופונים tab |
| אזור משלוח | Website | Delivery area the customer chose. Empty for pickup |
| דמי משלוח (₪) | System | Delivery cost for that area |
| סה"כ לתשלום (₪) | System | Price − discount + delivery + assembly + finish |
| קישור לתשלום | **You** | Paste a payment link (Bit / PayBox / card page). Added to the "order confirmed" email and the payment reminder |
| מייל אישור נשלח | System | When the "order confirmed" email was sent (status אושר) |
| קופון שוחרר | System | When a cancelled order gave its coupon use back |
| אופן קבלה | Website | משלוח or איסוף עצמי |
| הרכבה | Website | Whether the customer ordered assembly |
| מחיר הרכבה (₪) | מוצרים | Assembly price |
| שכבות גימור | Website | 1 or 2 coats |
| תוספת גימור (₪) | מוצרים | Finish cost (price per coat × coats) |
| תמונות מהסדנה | System + **You** | Link to this order's own photo folder (opened automatically inside Drive folder 'תמונות מהסדנה'). Upload photos of the piece there if you want. On status בייצור they are emailed to the customer; empty folder = no email |
| מייל ייצור נשלח | System | When that photos email was sent |
| מלאי או ייצור | Website | For "ready now" pieces: the ready piece from stock, or a new one |
| דחיפות | System | 🔴 late / due within 3 days · ⏳ stuck in its status too long (see הגדרות) · 🟠 within 7 days · 🔵 new · ⚪ waiting for payment or pickup. Updates on every change and every morning |
| וואטסאפ | System | Click to open a WhatsApp chat with the customer |
| תאריך אושר / שולם / בייצור / מוכן למשלוח / נמסר | System | When the order reached each status |
| תזכורת תשלום נשלחה | System | When the automatic payment reminder was sent (see הגדרות) |
| מייל מוכן נשלח | System | When the "your order is ready" email was sent |
| תזכורת איסוף נשלחה | System | When the automatic pickup reminder was sent (see הגדרות) |

## מוצרים (products)

The prices here are the ones that count: the site's prices are only for display.

| Column | Meaning |
|---|---|
| מזהה מוצר | Short English ID, no spaces (e.g. `oak-shelf`). It is the page address. Don't change it after orders exist |
| שם | Hebrew name on the site |
| אורך / עומק / גובה (ס"מ) | The fixed size. Also used by the cut templates (L, W, H) |
| עץ | Wood, Hebrew |
| הערות לייצור | Private: shown only on the work plan |
| מחיר (₪) | Kit price (self-assembly). Empty = "price on request". This is the price written into orders |
| הצג באתר | כן / לא. Empty = shown. לא hides the product without deleting it |
| חדר | Dropdown: the shop category |
| חדש | כן = shown under "חדש בסדנה" on the home page |
| שם באנגלית | Name on the English site. Empty = Hebrew name |
| תיאור / תיאור באנגלית | One or two sentences |
| עץ באנגלית | e.g. Oak |
| הערת מידה / באנגלית | Optional, shown after the size, e.g. לפאנל |
| זמן הכנה (שבועות) | e.g. 3–4. Shown on the product page |
| סוג טיפול | Dropdown: פנים / חוץ / קרש. Picks the care instructions text |
| תמונות | Photo paths, comma-separated, e.g. `photos/products/oak-shelf-1.jpg`. First = main photo |
| תוכנית בנייה | Optional plan ID (e.g. `coffee-table`): shows the 3D build view and plan link |
| מוכן במלאי | כן = a finished piece is in the workshop now (shown under "מוכן עכשיו") |
| הערת מלאי / באנגלית | Short note for the ready piece, e.g. "דגם תצוגה, 10% הנחה" |
| מחיר הרכבה (₪) | Empty = no assembly offered. 0 = included. A number = assembly price |
| גימורים | Finish list, comma-separated, e.g. `צבע אטום, צבע חצי שקוף, לכה שקופה`. The customer picks one + 1 or 2 coats. Empty = default list |
| גימורים באנגלית | Same list in English, same order (optional) |
| מחיר לשכבה (₪) | Price per coat for any finish (2 coats = twice). Empty = confirmed with the customer. 0 = included |
| מחיר לפני הנחה (₪) | Put the old price here and lower מחיר (₪) = the product is on sale (badge + "מבצעים" page). Empty = no sale |
| הערת מבצע / באנגלית | Optional sale note, e.g. "עד סוף דצמבר" |

## קופונים (coupons)

| Column | Meaning |
|---|---|
| קוד | The code customers type, e.g. SUMMER15 (case doesn't matter) |
| פעיל | כן / לא. לא stops it immediately |
| סוג | אחוז / סכום / משלוח חינם |
| ערך | 10 = 10% or ₪10. Empty for free shipping |
| תאריך התחלה / סיום | Validity, end day included. Empty = no limit |
| כמות מקסימלית | Total uses allowed. Empty = unlimited |
| נוצלו | (auto) Uses so far. You may reset it |
| מינימום הזמנה (₪) | Minimum product price. Empty = none |
| חל על | Empty = all products. Or product IDs / categories, comma-separated (e.g. `balcony-bench, מרפסת וגינה`) |
| הערה | Your note |

## ניוזלטר (newsletter)

| Column | Meaning |
|---|---|
| תאריך / אימייל / שפה | (auto) Sign-up date, address, he/en |
| הסכמה לדיוור | (auto) Agreed to get updates. Only these get emails |
| הוסר מהרשימה | (auto) Date the person unsubscribed. They are skipped from then on. To remove someone by hand: select the row → שורש → הסרה מרשימת התפוצה |
| עדכון אחרון נשלח | (auto) The last update they got (nobody gets the same one twice) |

## תבניות חיתוך (cut templates)

| Column | Meaning |
|---|---|
| מזהה מוצר | The product it belongs to |
| סוג | חלק (wood part) / פרזול (hardware) / חומר (glue, fabric…) |
| חלק / כמות | Part name and how many |
| נוסחת אורך / רוחב (מ"מ) | A number or a formula with L, W, H (the product size in mm), e.g. `L-90` |
| עובי (מ"מ) | Thickness |
| חומר | עץ = the order's wood. Anything else is shown by name (e.g. דיקט) |
| הערה | Shown on the work plan |

## הגדרות (settings)

Change only column ערך. Each row's own הסבר column explains it. Main ones: הזמנות פתוחות (כן/לא: turns ordering on/off), הודעה כשסגור (+ אנגלית), חוזרים בתאריך, תזכורת תשלום אחרי (ימים) (0 = off), מייל בוקר (כן/לא), תקוע בשלב אחרי (ימים) (step + days, e.g. `חדש 1, בבירור 3`; empty = off), תזכורת איסוף אחרי (ימים) (0 = off).

## Summary tabs: סיכום הזמנות, הזמנות לפי מוצר

(auto) Rebuilt from the menu שורש. Don't type in them: changes are overwritten.
