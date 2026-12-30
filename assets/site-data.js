/* ==================================================================
   SITE SETTINGS — the only file you normally need to edit.
   Text fields come in pairs: `name` (English) and `name_he` (Hebrew).
   Anything marked TODO must be filled in before going live.
================================================================== */
window.SITE = {
  brand: 'shoresh',
  whatsapp: '972554697875',          // international format, no + or spaces
  email: 'almog.itzko@gmail.com',
  phone: '055-4697875',

  /* ---------- SITE PHOTOS (files in photos/site/) ----------
     Leave '' to show the labelled placeholder. alt / alt_he = description for screen readers. */
  photos: {
    hero:   { src: 'photos/site/background.jpg', alt: 'Handmade wooden furniture at home', alt_he: 'רהיטי עץ בעבודת יד בבית' },   // e.g. 'photos/site/hero.jpg'
    maker:  { src: '', alt: '', alt_he: '' },   // home page, "The studio"
    studio: { src: '', alt: '', alt_he: '' }    // studio page
  },

  /* ---------- FORMS ----------
     provider:
       'none'      – forms validate but show "not connected yet" (default while building)
       'formspree' – works on GitHub Pages and Netlify. Create forms at formspree.io and paste the IDs.
       'web3forms' – works on GitHub Pages and Netlify. Get a free access key at web3forms.com.
       'netlify'   – only after moving to Netlify. Submissions appear under Netlify → Forms.
       'sheets'    – RECOMMENDED. Your own Google Sheet: orders + newsletter, email alert, work-order PDFs.
                     Setup: google-sheets/SETUP.md, then paste the Web app URL below. */
  forms: {
    provider: 'sheets',
    sheets: { url: 'https://script.google.com/macros/s/AKfycbxI9Sp0eDuL5Hh6qswoZsB0RKueMKxzXLxlACfstfG5qrjaW7JuoB33-ZKYSNeRdEBu/exec' },                         // e.g. 'https://script.google.com/macros/s/AKfy…/exec'
    formspree: { order: '', newsletter: '' },   // e.g. 'xyzabcd' from https://formspree.io/f/xyzabcd
    web3forms: { accessKey: '' },
    // Cloudflare Turnstile (anti-bot check on the forms). Site key from dash.cloudflare.com → Turnstile. '' = off.
    // The secret key goes ONLY in Apps Script → Script Properties → TURNSTILE_SECRET (never here).
    turnstileSiteKey: '0x4AAAAAAHI8EcCVDF6emZP_'
  },

  /* ---------- ORDERS: open / closed / approval ----------
     open:        true = taking orders, false = closed (forms are replaced by a message; WhatsApp stays available)
     closedFrom / closedUntil: optional automatic closing window, 'YYYY-MM-DD' (e.g. holidays). Both dates inclusive.
     banner:      true = show a notice strip at the top of every page while closed
     approval:    'manual' = every order is reviewed by you; the customer gets a confirmation email when you mark it "אושר"
                  in the sheet, and pays after that (recommended for made-to-order furniture)
                  'auto'   = if a product has a payment link (payments.physical = 'link'), "Pay now" is shown right away */
  orders: {
    open: true,
    closedFrom: '',
    closedUntil: '',
    banner: true,
    approval: 'manual',
    maxQuantity: 10,          // most items of one product per order (the − / + in the order form); keep in step with MAX_QUANTITY in Code.gs
    closedMessage: 'We’re not taking new orders right now. Message us on WhatsApp and we’ll let you know when we reopen.',
    closedMessage_he: 'כרגע איננו מקבלים הזמנות חדשות. כתבו לנו בוואטסאפ ונעדכן כשנחזור.'
  },

  /* ---------- PRODUCTS SOURCE ----------
     source: 'sheet' = the shop shows only the products in the Google Sheet's "מוצרים" tab
             (needs forms.provider 'sheets' and the Web app URL above).
             'file'  = the shop shows the PRODUCTS list further down in this file.
     While no Sheet URL is set, the example PRODUCTS below are shown so the design can be previewed. */
  products: { source: 'sheet' },

  /* ---------- COUPONS ----------
     enabled: true shows a coupon field on order forms. Needs forms.provider = 'sheets'.
     The coupon codes themselves are kept in your Google Sheet (tab "קופונים") — NOT here,
     because this file is public and usage limits can only be counted on the server. */
  coupons: { enabled: true },

  /* ---------- SHIPPING (finished furniture, Israel) ----------
     price: number in ₪, or null = "price confirmed with you" (until you decide on prices).
     freeAbove: order subtotal in ₪ from which delivery is free (null = never).
     Add, remove or rename zones freely; `id` must stay unique. */
  shipping: {
    enabled: true,
    freeAbove: null,
    zones: [
      { id: 'center',    name: 'Center (Gush Dan)',         name_he: 'מרכז וגוש דן',      price: 49, days: '' },
      { id: 'sharon',    name: 'Sharon',                    name_he: 'השרון',             price: 49, days: '' },
      { id: 'shfela',    name: 'Shfela',                    name_he: 'השפלה',             price: 49, days: '' },
      { id: 'jerusalem', name: 'Jerusalem area',            name_he: 'ירושלים והסביבה',   price: 49, days: '' },
      { id: 'north',     name: 'North and Haifa',           name_he: 'חיפה והצפון',       price: 49, days: '' },
      { id: 'south',     name: 'South',                     name_he: 'הדרום',             price: 49, days: '' },
      { id: 'eilat',     name: 'Eilat and the Arava',       name_he: 'אילת והערבה',       price: 49, days: '' }
    ],
    pickup: { enabled: true, name: 'Pickup from the workshop', name_he: 'איסוף עצמי מהסדנה', price: 0,
      // where the workshop is, shown on product pages and in the order form (empty = not shown). mapUrl optional (Google Maps link).
      city: '', city_he: '', address: '', address_he: '', mapUrl: '' },
    note: '',
    note_he: ''
  },

  /* ---------- ASSEMBLY (optional, paid) ----------
     Products are sold as kits for self-assembly at the price shown. Customers can add assembly
     for the price in the Sheet's "מוצרים" tab, column "מחיר הרכבה (₪)" (empty = no assembly offered, 0 = free).
     zones: null = assembly available in every delivery area. To limit it later, list zone ids, e.g. ['center', 'sharon'].
     Not available with pickup. */
  assembly: { enabled: true, zones: null },

  /* ---------- FINISH (order form) ----------
     Two dropdowns in the order form: finish + number of coats (1 or 2).
     The finish list comes from the Sheet's "מוצרים" tab (גימור א/ב/ג with prices) when a product has it;
     otherwise this default list is used. price: null = price confirmed with the customer, 0 = included, number = extra.
     Not offered on boards (care: 'board'). */
  finishOptions: [
    { key: 'solid', name: 'Solid colour', name_he: 'צבע אטום', price: null },
    { key: 'semi', name: 'Semi-transparent stain', name_he: 'צבע חצי שקוף', price: null },
    { key: 'clear', name: 'Clear lacquer', name_he: 'לכה שקופה', price: null }
  ],
  // colour charts: a finish whose name contains `match` gets a 'colour' box in the order form with a link to the chart
  finishFans: [
    // required: true = the customer must type a colour before sending
    { match: 'אטום', url: 'https://www.sundeck.co.il/%D7%9E%D7%A0%D7%99%D7%A4%D7%AA-%D7%92%D7%95%D7%95%D7%A0%D7%99%D7%9D//10462/', required: true },
    // colors = a dropdown instead of a free text box (Tambour water-based silk varnish, לכה (clear) + 24 colours)
    { match: 'חצי שקוף', url: 'https://tambourpaints.com/fan_category/%D7%95%D7%A8%D7%A0%D7%99%D7%AA/', colors: [
        { he: 'לכה', en: 'Lacquer' },
        { he: 'אבוקדו', en: 'Avocado', code: 'A611' },
        { he: 'אגוז', en: 'Walnut', code: 'A534' },
        { he: 'אגוז כהה', en: 'Dark walnut', code: 'A535' },
        { he: 'אדום חם', en: 'Warm red', code: 'A507' },
        { he: 'אורן', en: 'Pine', code: 'A540' },
        { he: 'אפור סתוי', en: 'Autumn grey', code: 'A501' },
        { he: 'אפור עתיק', en: 'Antique grey', code: 'A555' },
        { he: 'דובדבן', en: 'Cherry', code: 'A531' },
        { he: 'ונגה', en: 'Wenge', code: 'A532' },
        { he: 'ורוד עתיק', en: 'Antique pink', code: 'A503' },
        { he: 'חלודה', en: 'Rust', code: 'A615' },
        { he: 'טיק', en: 'Teak', code: 'A536' },
        { he: 'ירוק יער', en: 'Forest green', code: 'A553' },
        { he: 'ירוק ערבה', en: 'Willow green', code: 'A512' },
        { he: 'ירוק שקד', en: 'Almond green', code: 'A511' },
        { he: 'כחול גלים', en: 'Wave blue', code: 'A509' },
        { he: 'כחול ים', en: 'Sea blue', code: 'A502' },
        { he: 'כחול מעושן', en: 'Smoky blue', code: 'A613' },
        { he: 'לבן חם', en: 'Warm white', code: 'A550' },
        { he: 'מהגוני', en: 'Mahogany', code: 'A533' },
        { he: 'ערמון', en: 'Chestnut', code: 'A542' },
        { he: 'פוליסנדר', en: 'Palisander', code: 'A530' },
        { he: 'פיוטר', en: 'Pewter', code: 'A614' },
        { he: 'שחור', en: 'Black', code: 'A541' }
      ] }
  ],

  /* ---------- PAYMENTS (infrastructure only — not connected yet) ----------
     digital  = the PDF plans. provider: 'none' | 'link' | 'payhip' | 'lemonsqueezy' | 'stripe-link'
                'link'/'stripe-link' use each plan's `checkout.url`;
                'payhip' uses each plan's `checkout.payhipId`;
                'lemonsqueezy' uses each plan's `checkout.url` and opens it as an overlay once their script is added.
     physical = finished furniture in Israel. provider: 'enquiry' | 'link'
                'enquiry' (default) = order form / WhatsApp, you send a payment link after confirming details;
                'link' = each product's `checkout.url` (e.g. a Grow / PayPlus / Cardcom payment page). */
  payments: {
    digital: { provider: 'none', currency: 'USD', symbol: '$' },
    physical: { provider: 'enquiry', currency: 'ILS', symbol: '₪' },
    bundles: {
      outdoor: { price: null, checkout: { url: '', payhipId: '' } },
      allAccess: { price: null, checkout: { url: '', payhipId: '' } }
    }
  }
};

/* ---------- PLANS (digital, sold worldwide) ---------- */
window.PLANS = [
  { id: 'balcony-bench', model: 'bench', category: 'balcony', level: 'beginner', time: 'weekend', tools: 'power',
    name: 'Balcony bench with storage', name_he: 'ספסל מרפסת עם אחסון',
    size: '1200 × 450 × 460 mm', sizeImperial: '47¼ × 17¾ × 18⅛ in', parts: 12,
    blurb: 'A lidded bench that hides cushions, tools or toys and seats two on the smallest balcony.',
    blurb_he: 'ספסל עם מכסה שמסתיר כריות, כלים או צעצועים, ומושיב שניים גם במרפסת הקטנה ביותר.',
    price: null, checkout: { url: '', payhipId: '' }, featured: true },
  { id: 'rail-table', model: 'table', category: 'balcony', level: 'beginner', time: 'afternoon', tools: 'drill',
    name: 'Fold-down rail table', name_he: 'שולחן מעקה מתקפל',
    size: '900 × 400 mm top', sizeImperial: '35½ × 15¾ in top', parts: 7,
    blurb: 'Hangs on the balcony railing and folds flat when you need the space back.',
    blurb_he: 'נתלה על מעקה המרפסת ומתקפל כשצריך את המקום בחזרה.',
    price: null, checkout: { url: '', payhipId: '' }, featured: true },
  { id: 'raised-planter', model: 'planter', category: 'garden', level: 'beginner', time: 'afternoon', tools: 'power',
    name: 'Raised planter, 3 sizes', name_he: 'אדנית מוגבהת, 3 גדלים',
    size: '800 × 400 × 700 mm', sizeImperial: '31½ × 15¾ × 27½ in', parts: 9,
    blurb: 'A waist-height herb garden. One plan, three sizes, all from standard boards.',
    blurb_he: 'גינת תבלינים בגובה המותניים. תוכנית אחת, שלושה גדלים, הכול מקרשים סטנדרטיים.',
    price: null, checkout: { url: '', payhipId: '' }, featured: true },
  { id: 'pergola-kit', model: 'pergola', category: 'garden', level: 'intermediate', time: 'longer', tools: 'power',
    name: 'Pergola, 3 × 3 m', name_he: 'פרגולה 3×3 מ\'',
    size: '3000 × 3000 × 2400 mm', sizeImperial: '9′10″ × 9′10″ × 7′10″', parts: 13,
    blurb: 'Freestanding shade for a yard or roof terrace, with an optional sukkah conversion.',
    blurb_he: 'צל עצמאי לחצר או למרפסת גג, עם אפשרות להסבה לסוכה.',
    price: null, checkout: { url: '', payhipId: '' }, featured: true },
  { id: 'step-stool', model: 'stool', category: 'indoor', level: 'beginner', time: 'afternoon', tools: 'drill',
    name: 'Kitchen step stool', name_he: 'שרפרף מדרגה למטבח',
    size: '420 × 300 × 450 mm', sizeImperial: '16½ × 11¾ × 17¾ in', parts: 9,
    blurb: 'Sturdy enough to stand on, good-looking enough to leave out.',
    blurb_he: 'יציב מספיק כדי לעמוד עליו, ויפה מספיק כדי להשאיר אותו בחוץ.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'wall-shelf', model: 'shelf', category: 'indoor', level: 'beginner', time: 'afternoon', tools: 'drill',
    name: 'Floating wall shelf', name_he: 'מדף קיר צף',
    size: '900 × 220 mm', sizeImperial: '35½ × 8¾ in', parts: 2,
    blurb: 'A hidden-bracket shelf for kitchens and living rooms.',
    blurb_he: 'מדף עם תושבת נסתרת למטבח ולסלון.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'oak-bed', model: 'bed', category: 'indoor', level: 'intermediate', time: 'longer', tools: 'power',
    name: 'Oak bed frame', name_he: 'מסגרת מיטה מאלון',
    size: '2100 × 1700 × 350 mm', sizeImperial: '82⅝ × 66⅞ × 13¾ in', parts: 18,
    blurb: 'A low, quiet bed frame with a slatted base, for a 160 × 200 mattress.',
    blurb_he: 'מסגרת מיטה נמוכה ושקטה עם בסיס דקים, למזרן 160×200.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'oak-nightstand', model: 'nightstand', category: 'indoor', level: 'intermediate', time: 'weekend', tools: 'power',
    name: 'Oak nightstand', name_he: 'שידת לילה מאלון',
    size: '450 × 350 × 550 mm', sizeImperial: '17¾ × 13¾ × 21⅝ in', parts: 8,
    blurb: 'A small nightstand with one drawer and an open shelf for books.',
    blurb_he: 'שידת לילה קטנה עם מגירה אחת ומדף פתוח לספרים.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'privacy-screen', model: 'screen', category: 'balcony', level: 'beginner', time: 'afternoon', tools: 'power',
    name: 'Slatted privacy screen', name_he: 'מחיצת פרטיות מרושתת',
    size: '900 × 40 × 1800 mm per panel', sizeImperial: '35⅜ × 1⅝ × 70⅞ in per panel', parts: 13,
    blurb: 'Modular panels that block the view but let the breeze through.',
    blurb_he: 'פאנלים מודולריים שחוסמים את המבט ונותנים לרוח לעבור.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'coffee-table', model: 'coffee', category: 'indoor', level: 'intermediate', time: 'weekend', tools: 'power',
    name: 'Low coffee table', name_he: 'שולחן קפה נמוך',
    size: '1100 × 600 × 400 mm', sizeImperial: '43¼ × 23⅝ × 15¾ in', parts: 12,
    blurb: 'A low table with a shelf underneath for books and blankets.',
    blurb_he: 'שולחן נמוך עם מדף מתחת לספרים ולשמיכות.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'dining-table', model: 'dining', category: 'indoor', level: 'intermediate', time: 'longer', tools: 'power',
    name: 'Dining table for 8', name_he: 'שולחן אוכל ל-8',
    size: '2000 × 950 × 750 mm', sizeImperial: '78¾ × 37⅜ × 29½ in', parts: 14,
    blurb: 'A solid table with breadboard ends that stays flat for years.',
    blurb_he: 'שולחן מעץ מלא עם קצוות רוחב שנשאר ישר לאורך שנים.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false },
  { id: 'serving-board', model: 'board', category: 'indoor', level: 'beginner', time: 'afternoon', tools: 'power',
    name: 'Serving and challah board', name_he: 'קרש הגשה וחלה',
    size: '450 × 280 × 20 mm', sizeImperial: '17¾ × 11 × ¾ in', parts: 10,
    blurb: 'A striped board with small feet and room for an engraving. A great first project.',
    blurb_he: 'קרש מפוספס עם רגליות ומקום לחריטה. פרויקט ראשון מצוין.',
    price: null, checkout: { url: '', payhipId: '' }, featured: false }
];

/* ---------- ROOMS ---------- */
window.SHOP = {
  rooms: [
    { id: 'bedroom', name: 'Bedroom', name_he: 'חדר שינה', line: 'Beds, nightstands, benches', line_he: 'מיטות, שידות לילה, ספסלים',
      photo: '', note: 'Bedroom, oak bed and nightstand, morning light', note_he: 'חדר שינה, מיטת אלון ושידה, אור בוקר' },
    { id: 'outdoor', name: 'Balcony and garden', name_he: 'מרפסת וגינה', line: 'Benches, tables, planters, pergolas', line_he: 'ספסלים, שולחנות, אדניות, פרגולות',
      photo: '', note: 'Balcony at sunset, bench, planters, city view', note_he: 'מרפסת בשקיעה, ספסל, אדניות ונוף עירוני' },
    { id: 'kitchen', name: 'Kitchen', name_he: 'מטבח', line: 'Boards, shelves, step stools', line_he: 'קרשים, מדפים, שרפרפים',
      photo: '', note: 'Kitchen counter with boards and a shelf', note_he: 'שיש במטבח עם קרשים ומדף' },
    { id: 'living', name: 'Living room', name_he: 'סלון', line: 'Coffee tables, shelving', line_he: 'שולחנות קפה, מדפים',
      photo: '', note: 'Living room, coffee table and shelving', note_he: 'סלון, שולחן קפה ומדפים' },
    { id: 'dining', name: 'Dining and Shabbat', name_he: 'פינת אוכל ושבת', line: 'Tables, challah boards, Judaica', line_he: 'שולחנות, קרשי חלה, יודאיקה',
      photo: '', note: 'Shabbat table, challah board and candles', note_he: 'שולחן שבת, קרש חלה ונרות' },
    { id: 'gifts', name: 'Gifts', name_he: 'מתנות', line: 'Engraved and personal', line_he: 'חריטה אישית',
      photo: '', note: 'Gift-wrapped engraved board', note_he: 'קרש חרוט עטוף למתנה' }
  ]
};

/* ---------- FINISHED PIECES: EXAMPLES ----------
   Shown only when products.source is 'file', or while no Sheet URL is set.
   With the Sheet connected, edit products in the Sheet's "מוצרים" tab instead.
   size: [length, depth, height] in cm. Fixed: the customer cannot change it. Use null for a size that does not apply.
   sizeNote / sizeNote_he: optional short note shown after the size (e.g. "per panel").
   price: fixed kit price in ₪ (number). null = shown as "price on request" until you set it.
   finishes: optional finish choice in the order form (otherwise SITE.finishOptions is used): [{ key: 'a', name: '…', name_he: '…', price: 0 }] (price 0 = included, number = extra).
   layer2Price: optional price for a second coat (null/missing = price confirmed with the customer, 0 = free).
   perCoat: true = one price per coat for every finish (Sheet column 'מחיר לשכבה'): price shown on the coats choice; each finish price = layer2Price = the price per coat.
   assemblyPrice: optional assembly price in ₪ (null/missing = no assembly option, 0 = free).
   photos: list of { src: 'photos/products/oak-bed-1.jpg', alt: '…', alt_he: '…' }. First photo = main photo.
   Leave photos empty to show placeholders. Use the photo tool (tools/photo-tool.html) to prepare files. */
window.PRODUCTS = [
  { id: 'oak-bed', room: 'bedroom', isNew: true, plan: 'oak-bed',
    name: 'Oak bed frame', name_he: 'מסגרת מיטה מאלון',
    meta: 'Solid oak · 160 × 200 mattress', meta_he: 'אלון מלא · למזרן 160×200',
    desc: 'A low, quiet bed frame in solid oak with a slatted base. No metal brackets, no squeaks.',
    desc_he: 'מסגרת מיטה נמוכה ושקטה מאלון מלא, עם בסיס דקים. בלי תושבות מתכת ובלי חריקות.',
    wood: 'Oak', wood_he: 'אלון', size: [210, 170, 35], sizeNote: 'for a 160 × 200 mattress', sizeNote_he: 'למזרן 160×200', leadWeeks: '4–6', care: 'indoor',
    finishes: [{ key: 'a', name: 'Natural oil', name_he: 'שמן טבעי', price: 0 }, { key: 'b', name: 'Hard-wax oil', name_he: 'שמן־שעווה קשה', price: 250 }], layer2Price: 200,
    assemblyPrice: 450, price: null, checkout: { url: '' }, photos: [] },
  { id: 'oak-nightstand', room: 'bedroom', isNew: true, plan: 'oak-nightstand',
    name: 'Oak nightstand', name_he: 'שידת לילה מאלון',
    meta: 'One drawer, open shelf', meta_he: 'מגירה אחת ומדף פתוח',
    desc: 'A small nightstand with a soft-close drawer and an open shelf for books.',
    desc_he: 'שידת לילה קטנה עם מגירה בטריקה שקטה ומדף פתוח לספרים.',
    wood: 'Oak', wood_he: 'אלון', size: [45, 35, 55], sizeNote: '', sizeNote_he: '', leadWeeks: '3–4', care: 'indoor',
    finishes: [{ key: 'a', name: 'Natural oil', name_he: 'שמן טבעי', price: 0 }, { key: 'b', name: 'Hard-wax oil', name_he: 'שמן־שעווה קשה', price: 80 }], layer2Price: 60,
    assemblyPrice: 150, price: null, checkout: { url: '' }, photos: [] },
  { id: 'balcony-bench', room: 'outdoor', isNew: true, plan: 'balcony-bench',
    name: 'Balcony bench with storage', name_he: 'ספסל מרפסת עם אחסון',
    meta: 'Iroko · 120 cm', meta_he: 'איורוקו · 120 ס"מ',
    desc: 'Seats two, hides the cushions inside, and shrugs off sun and sea air.',
    desc_he: 'מושיב שניים, מסתיר את הכריות בפנים, ועומד בשמש ובאוויר הים.',
    wood: 'Iroko', wood_he: 'איורוקו', size: [120, 45, 46], sizeNote: '', sizeNote_he: '', leadWeeks: '3–4', care: 'outdoor',
    finishes: [{ key: 'a', name: 'Clear outdoor oil', name_he: 'שמן חוץ שקוף', price: 0 }, { key: 'b', name: 'Tinted outdoor oil (UV)', name_he: 'שמן חוץ גוון עם הגנת UV', price: 150 }], layer2Price: 120,
    assemblyPrice: 200, price: null, checkout: { url: '' }, photos: [] },
  { id: 'rail-table', room: 'outdoor', isNew: false, plan: 'rail-table',
    name: 'Fold-down rail table', name_he: 'שולחן מעקה מתקפל',
    meta: 'Teak · hangs on any railing', meta_he: 'טיק · נתלה על כל מעקה',
    desc: 'A breakfast table that hangs on the railing and folds away in a second.',
    desc_he: 'שולחן ארוחת בוקר שנתלה על המעקה ומתקפל בשנייה.',
    wood: 'Teak', wood_he: 'טיק', size: [90, 40, null], sizeNote: 'tabletop', sizeNote_he: 'משטח', leadWeeks: '2–3', care: 'outdoor',
    assemblyPrice: 120, price: null, checkout: { url: '' }, photos: [] },
  { id: 'raised-planter', room: 'outdoor', isNew: false, plan: 'raised-planter',
    name: 'Raised planter', name_he: 'אדנית מוגבהת',
    meta: 'Cedar · 3 sizes', meta_he: 'ארז · 3 גדלים',
    desc: 'Grow herbs at waist height. Lined, drained and ready to plant.',
    desc_he: 'מגדלים תבלינים בגובה המותניים. מרופדת, עם ניקוז ומוכנה לשתילה.',
    wood: 'Cedar', wood_he: 'ארז', size: [80, 40, 70], sizeNote: '', sizeNote_he: '', leadWeeks: '2–3', care: 'outdoor',
    assemblyPrice: 150, price: null, checkout: { url: '' }, photos: [] },
  { id: 'privacy-screen', room: 'outdoor', isNew: false, plan: 'privacy-screen',
    name: 'Slatted privacy screen', name_he: 'מחיצת פרטיות מרושתת',
    meta: 'Oiled pine · modular', meta_he: 'אורן משומן · מודולרית',
    desc: 'Modular panels that block the neighbours’ view but let the breeze through.',
    desc_he: 'פאנלים מודולריים שחוסמים את המבט מהשכנים אבל נותנים לרוח לעבור.',
    wood: 'Pine', wood_he: 'אורן', size: [90, 4, 180], sizeNote: 'per panel', sizeNote_he: 'לפאנל', leadWeeks: '2–3', care: 'outdoor',
    assemblyPrice: 150, price: null, checkout: { url: '' }, photos: [] },
  { id: 'pergola', room: 'outdoor', isNew: false, plan: 'pergola-kit',
    name: 'Pergola, built and installed', name_he: 'פרגולה כולל התקנה',
    meta: '3 × 3 m · built and installed', meta_he: '3×3 מ\' · כולל התקנה',
    desc: 'Built and installed by us. Ready for shade cloth or vines.',
    desc_he: 'נבנית ומותקנת על ידינו. מוכנה לרשת צל או לצמחייה.',
    wood: 'Iroko', wood_he: 'איורוקו', size: [300, 300, 240], sizeNote: '', sizeNote_he: '', leadWeeks: '4–6', care: 'outdoor',
    assemblyPrice: 900, price: null, checkout: { url: '' }, photos: [] },
  { id: 'step-stool', room: 'kitchen', isNew: false, plan: 'step-stool',
    name: 'Kitchen step stool', name_he: 'שרפרף מדרגה למטבח',
    meta: 'Oak · hard-wax oil', meta_he: 'אלון · שמן־שעווה קשה',
    desc: 'For the top shelf, for the kids at the counter, or as an extra seat.',
    desc_he: 'למדף העליון, לילדים ליד השיש, או ככיסא נוסף.',
    wood: 'Oak', wood_he: 'אלון', size: [42, 30, 45], sizeNote: '', sizeNote_he: '', leadWeeks: '2', care: 'indoor',
    assemblyPrice: 80, price: null, checkout: { url: '' }, photos: [] },
  { id: 'wall-shelf', room: 'kitchen', isNew: true, plan: 'wall-shelf',
    name: 'Floating wall shelf', name_he: 'מדף קיר צף',
    meta: '90 cm · hidden bracket', meta_he: '90 ס"מ · תושבת נסתרת',
    desc: 'A thick shelf with no visible brackets. Installed by us in the centre.',
    desc_he: 'מדף עבה בלי תושבות גלויות. התקנה על ידינו באזור המרכז.',
    wood: 'Oak', wood_he: 'אלון', size: [90, 22, 4], sizeNote: '', sizeNote_he: '', leadWeeks: '2', care: 'indoor',
    assemblyPrice: 120, price: null, checkout: { url: '' }, photos: [] },
  { id: 'olive-board', room: 'kitchen', isNew: false, plan: 'serving-board',
    name: 'Olive wood serving board', name_he: 'קרש הגשה מעץ זית',
    meta: 'Each one unique', meta_he: 'כל אחד שונה',
    desc: 'Cut from local olive wood. Every board has its own grain and shape.',
    desc_he: 'נחתך מעץ זית מקומי. לכל קרש עורקים וצורה משלו.',
    wood: 'Olive', wood_he: 'זית', size: [40, 20, 2], sizeNote: 'each board is unique, size varies by about 2 cm', sizeNote_he: 'כל קרש ייחודי, המידה משתנה בכ-2 ס"מ', leadWeeks: '1', care: 'board',
    price: null, checkout: { url: '' }, photos: [] },
  { id: 'coffee-table', room: 'living', isNew: false, plan: 'coffee-table',
    name: 'Low coffee table', name_he: 'שולחן קפה נמוך',
    meta: 'Oak · 110 × 60 cm', meta_he: 'אלון · 110×60 ס"מ',
    desc: 'A low table with a shelf underneath for books and blankets.',
    desc_he: 'שולחן נמוך עם מדף מתחת לספרים ולשמיכות.',
    wood: 'Oak', wood_he: 'אלון', size: [110, 60, 40], sizeNote: '', sizeNote_he: '', leadWeeks: '3–4', care: 'indoor',
    finishes: [{ key: 'a', name: 'Natural oil', name_he: 'שמן טבעי', price: 0 }, { key: 'b', name: 'Hard-wax oil', name_he: 'שמן־שעווה קשה', price: 120 }], layer2Price: 100,
    assemblyPrice: 150, price: null, checkout: { url: '' }, photos: [] },
  { id: 'dining-table', room: 'dining', isNew: false, plan: 'dining-table',
    name: 'Dining table', name_he: 'שולחן אוכל',
    meta: 'Solid oak · seats 8', meta_he: 'אלון מלא · 8 סועדים',
    desc: 'Built to fit your room and your family, with a top that gets better with every dinner.',
    desc_he: 'נבנה לפי החדר והמשפחה שלכם, עם משטח שרק משתבח מכל ארוחה.',
    wood: 'Oak', wood_he: 'אלון', size: [200, 95, 75], sizeNote: 'seats 8', sizeNote_he: '8 סועדים', leadWeeks: '5–7', care: 'indoor',
    finishes: [{ key: 'a', name: 'Natural oil', name_he: 'שמן טבעי', price: 0 }, { key: 'b', name: 'Hard-wax oil', name_he: 'שמן־שעווה קשה', price: 200 }], layer2Price: 180,
    assemblyPrice: 350, price: null, checkout: { url: '' }, photos: [] },
  { id: 'challah-board', room: 'dining', isNew: false, plan: 'serving-board',
    name: 'Challah board', name_he: 'קרש חלה',
    meta: 'Olive or oak · engraving', meta_he: 'זית או אלון · חריטה',
    desc: 'For Shabbat and holidays, with optional engraving in Hebrew.',
    desc_he: 'לשבת ולחגים, עם אפשרות לחריטה אישית.',
    wood: 'Olive', wood_he: 'זית', size: [45, 28, 2], sizeNote: '', sizeNote_he: '', leadWeeks: '1–2', care: 'board',
    price: null, checkout: { url: '' }, photos: [] },
  { id: 'engraved-board', room: 'gifts', isNew: false, plan: 'serving-board',
    name: 'Engraved gift board', name_he: 'קרש מתנה עם חריטה',
    meta: 'Your names, laser engraved', meta_he: 'השמות שלכם, בחריטת לייזר',
    desc: 'A personal gift for weddings, housewarmings and holidays.',
    desc_he: 'מתנה אישית לחתונה, לחנוכת בית ולחגים.',
    wood: 'Oak', wood_he: 'אלון', size: [40, 25, 2], sizeNote: '', sizeNote_he: '', leadWeeks: '1', care: 'board',
    price: null, checkout: { url: '' }, photos: [] }
];

/* Care instructions shown on product pages, by `care` key. */
window.CARE = {
  indoor: { en: 'Wipe with a dry or slightly damp cloth. Re-oil once a year with the oil we provide.',
            he: 'לנגב במטלית יבשה או לחה מעט. לשמן פעם בשנה בשמן שמצורף.' },
  outdoor: { en: 'Re-oil twice a year (spring and autumn). Keep feet off standing water. Grey patina is natural and can be oiled back.',
             he: 'לשמן פעמיים בשנה (אביב וסתיו). לא להשאיר רגליים במים עומדים. הגוון האפרפר טבעי וניתן להחזיר אותו בשימון.' },
  board: { en: 'Hand wash only, dry upright. Rub with food-safe oil when it looks dry.',
           he: 'שטיפה ביד בלבד, לייבש בעמידה. למרוח שמן מאכל ייעודי כשהקרש נראה יבש.' }
};

/* Shop the room: points on the big photo (x, y in % of the photo). */
window.SHOP_THE_ROOM = {
  title: 'A balcony in Tel Aviv', title_he: 'מרפסת בתל אביב',
  note: 'Styled balcony, wide shot, golden hour', note_he: 'מרפסת מעוצבת, צילום רחב, שעת זהב',
  photo: '', alt: '', alt_he: '',
  spots: [
    { product: 'balcony-bench', x: 34, y: 66 },
    { product: 'rail-table', x: 66, y: 48 },
    { product: 'raised-planter', x: 82, y: 72 },
    { product: 'privacy-screen', x: 16, y: 34 }
  ]
};
