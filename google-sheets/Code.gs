/**
 * שורש — מערכת הזמנות בגוגל שיטס
 * ---------------------------------
 * מה הקוד עושה:
 *  1. מקבל הזמנות והרשמות לניוזלטר מהאתר ושומר אותן כשורות בגיליון.
 *  2. שולח לך מייל על כל הזמנה חדשה.
 *  3. כשמשנים סטטוס של הזמנה ל"שולם" — מחשב את רשימת החיתוכים לפי המידות שהוזמנו,
 *     מייצר דף עבודה (Google Doc + PDF) בתיקייה בדרייב, ושולח לך אותו במייל.
 *
 * התקנה: ראו את הקובץ SETUP.md. בקצרה: הדבקה → הרצת setup → פרסום כ-Web app.
 */

/* ======================= הגדרות — לשנות כאן ======================= */
const CONFIG = {
  OWNER_EMAIL: '',                     // המייל שלך. ריק = המייל של חשבון הגוגל שמריץ את הקוד
  BUSINESS_NAME: 'שורש',
  FOLDER_NAME: 'שורש — דפי עבודה',      // תיקייה בדרייב לדפי העבודה (תיווצר אוטומטית)
  PAID_STATUS: 'שולם',                  // הסטטוס שמפעיל יצירת דף עבודה
  PAYMENT_TOKEN: '',                    // לעתיד: סיסמה סודית לעדכון תשלום אוטומטי מספק התשלום
  NOTIFY_NEWSLETTER: false,             // true = מייל גם על כל הרשמה לניוזלטר
  APPROVED_STATUS: 'אושר',              // הסטטוס ששולח ללקוח מייל אישור עם הסכום הסופי
  CANCELLED_STATUS: 'בוטל',             // הסטטוס שמחזיר את הקופון למלאי
  SEND_ORDER_RECEIPT: true,             // מייל ללקוח מיד כשההזמנה מתקבלת, עם כל הפרטים. false = לא לשלוח
  SEND_CUSTOMER_CONFIRMATION: true,     // false = לא לשלוח ללקוח מייל אישור
  CUSTOMER_PAYMENT_NOTE: 'קישור לתשלום יישלח בנפרד אם לא מופיע כאן.',
  CUSTOMER_PAYMENT_NOTE_EN: 'If there is no payment link here, we will send one separately.',
  PRODUCTION_STATUS: 'בייצור',          // הסטטוס ששולח ללקוח מייל "התחלנו לבנות" עם התמונות מהעמודה "תמונות מהסדנה"
  READY_STATUS: 'מוכן למשלוח',          // הסטטוס ששולח ללקוח מייל "מוכן" (איסוף / תיאום משלוח)
  SEND_READY_EMAIL: true,               // false = לא לשלוח מייל "מוכן"
  SEND_CANCEL_EMAIL: true,              // מייל ללקוח כשההזמנה עוברת ל"בוטל" (עם שורת החזר כסף אם שולם). false = לא לשלוח
  ORDER_PHOTOS_FOLDER_ID: '1Be64fVZ6gpJxpwxcryqWVsyI60v-IsxS',   // תיקיית "תמונות מהסדנה" בדרייב: לכל הזמנה נפתחת בה תיקייה משלה. ריק = לא לפתוח תיקיות
  MAX_QUANTITY: 10,   // הכי הרבה יחידות מאותו מוצר בהזמנה אחת (צריך להתאים ל-order.maxQuantity באתר)
  PICKUP_ADDRESS: '',                   // ישן: הכתובת נקבעת עכשיו בהגדרות → "כתובת הסדנה" (ברירת מחדל: קיבוץ מעוז חיים)
  MORNING_HOUR: 7,                      // השעה של מייל הבוקר ושל התזכורות האוטומטיות
  // מספר הוואטסאפ ב-Kapso (Phone number ID). מ-22/12/2026 המספר של העסק הוא 055-4697875: את ה-ID החדש שמים ב-Script Properties → KAPSO_PHONE_NUMBER_ID
  // (גובר על הערך כאן). המפתח: Script Properties → KAPSO_API_KEY (לא כאן!)
  KAPSO_PHONE_NUMBER_ID: '1568194803041557',     // 055-4697875 (from 22/12/2026). Old 054-5410844 was 1507926579069632
  KAPSO_BUSINESS_PHONE: '972554697875',          // מספר הוואטסאפ של העסק: אי אפשר לשלוח אליו הודעות
  SITE_URL: 'https://almogitzko.github.io/woodworking/'   // כתובת האתר (לקישור "מה מצב ההזמנה שלי?" במיילים)
};

const SHEETS = { SUMMARY: 'סיכום הזמנות', BY_PRODUCT: 'הזמנות לפי מוצר', ORDERS: 'הזמנות', NEWS: 'ניוזלטר', PRODUCTS: 'מוצרים', CUTS: 'תבניות חיתוך', COUPONS: 'קופונים', SETTINGS: 'הגדרות', REVIEWS: 'המלצות' };
// לשונית "הגדרות": [שם ההגדרה, ערך ברירת מחדל, הסבר]. הערכים נקראים לפי השם בעמודה A.
const SETTINGS_ROWS = [
  ['הזמנות פתוחות', 'כן', 'לא = אי אפשר להזמין באתר. מופיעה הודעה, וטופסי ההזמנה מוחלפים בכפתור וואטסאפ. גם הזמנה שנשלחת ברגע הסגירה נחסמת.'],
  ['הודעה כשסגור', 'כרגע איננו מקבלים הזמנות חדשות. כתבו לנו בוואטסאפ ונעדכן כשנחזור.', 'הטקסט שמוצג באתר בעברית כשההזמנות סגורות'],
  ['הודעה כשסגור (אנגלית)', 'We’re not taking new orders right now. Message us on WhatsApp and we’ll let you know when we reopen.', 'אותו טקסט באתר האנגלי'],
  ['חוזרים בתאריך', '', 'לא חובה. תאריך שמוצג בהודעה ("נחזור לקבל הזמנות ב-…")'],
  ['תזכורת תשלום אחרי (ימים)', 2, 'הזמנה שאושרה (סטטוס "אושר" / "ממתין לתשלום") ועדיין לא "שולם" אחרי כמה ימים: הלקוח מקבל מייל תזכורת אחד עם הסכום וקישור התשלום. נבדק כל בוקר. 0 = לא לשלוח.'],
  ['מייל בוקר', 'כן', 'כן = כל בוקר בסביבות 07:00 מגיע אליך מייל קצר: מה דחוף, מה חדש, מה ממתין לתשלום ומה צריך לצאת השבוע. לא נשלח ביום בלי הזמנות פתוחות.'],
  ['תקוע בשלב אחרי (ימים)', 'חדש 1, בבירור 3, שולם 3, בייצור 21', 'הזמנה שנשארת בשלב יותר ימים מהמספר: בעמודה "דחיפות" מופיע "⏳ תקוע 4 ימים ב-בבירור" (כתום), והיא מופיעה במייל הבוקר. כותבים: שלב ומספר, מופרדים בפסיקים. שלב שלא כתוב = בלי מגבלה. "חדש" ו"בבירור" נספרים מתאריך ההזמנה. ריק = לא לבדוק.'],
  ['אמצעי תשלום ברירת מחדל', '', 'מה שמופיע במייל "ההזמנה אושרה" ובתזכורת כשהעמודה "קישור לתשלום" ריקה. קישור (https://…) = כפתור "לתשלום מאובטח". טקסט, למשל "בביט למספר 055-4697875" = שורה "לתשלום: …" עם הסכום. ריק = ההודעה הרגילה (נשלח קישור לתשלום).'],
  ['תזכורת איסוף אחרי (ימים)', 4, 'הזמנה עם איסוף עצמי שהיא "מוכן למשלוח" כמה ימים ועוד לא נאספה: הלקוח מקבל מייל תזכורת אחד ("מחכה לך בסדנה"). נבדק כל בוקר. 0 = לא לשלוח.'],
  ['מייל תאריך אספקה ללקוח', 'כן', 'כן = כשממלאים או משנים "תאריך אספקה" בהזמנה ששולמה (שולם / בייצור / מוכן למשלוח), הלקוח מקבל מייל קצר עם התאריך, כ-5 דקות אחרי השינוי האחרון. התאריך המשוער שנכתב לבד ב"שולם" לא נשלח. לא = לא לשלוח.'],
  ['וואטסאפ אליי על הזמנה חדשה (טלפון)', '', 'המספר הפרטי שלך (לא המספר של העסק). כשמלא: על כל הזמנה חדשה מגיעה אליך הודעת וואטסאפ עם מספר ההזמנה, המוצר, הלקוח וקישור לתיקיית התמונות שלה (תבנית shoresh_new_order_owner ב-Kapso). ריק = בלי.'],
  ['הודעות וואטסאפ ללקוח', 'לא', 'כן = עדכוני ההזמנה נשלחים ללקוח בוואטסאפ (דרך Kapso) במקום במייל, ללקוחות שסימנו "עדכונים בוואטסאפ" בטופס ושהזמינו בעברית. אם הוואטסאפ נכשל, נשלח מייל כרגיל. מייל "קיבלנו את ההזמנה" ותמונות מהסדנה ממשיכים להישלח גם במייל. להפעיל רק אחרי שכל התבניות אושרו ב-Kapso. לא = רק מייל.'],
  // ערוץ לכל שלב: וואטסאפ / מייל / שניהם (פועל רק כש"הודעות וואטסאפ ללקוח" = כן; אחרת הכול במייל)
  ['ערוץ: התקבלה', 'שניהם', 'הודעת "קיבלנו את ההזמנה". וואטסאפ = רק וואטסאפ (אם לא נשלח: מייל). מייל = רק מייל. שניהם = גם וגם.'],
  ['ערוץ: אושרה', 'וואטסאפ', 'אישור ההזמנה + סה"כ + אופן התשלום. וואטסאפ / מייל / שניהם.'],
  ['ערוץ: תזכורת תשלום', 'וואטסאפ', 'תזכורת תשלום (בוקר / תפריט). וואטסאפ / מייל / שניהם.'],
  ['ערוץ: בייצור', 'שניהם', 'התחלנו לבנות. התמונות מהסדנה נשלחות רק במייל, לכן וואטסאפ = בלי תמונות. וואטסאפ / מייל / שניהם.'],
  ['ערוץ: תאריך אספקה', 'וואטסאפ', 'התאריך שנקבע / השתנה. וואטסאפ / מייל / שניהם.'],
  ['הודעת תאריך אספקה אחרי (דקות)', 5, 'כמה דקות אחרי השינוי האחרון ב"תאריך אספקה" נשלחת ללקוח ההודעה עם התאריך. ההמתנה מאפשרת לתקן טעות בלי שהלקוח יקבל שתי הודעות. 0 = מיד (כל תיקון = הודעה נוספת).'],
  ['ערוץ: מוכן', 'וואטסאפ', 'מוכן לאיסוף / מוכן למשלוח. וואטסאפ / מייל / שניהם.'],
  ['ערוץ: תזכורת איסוף', 'וואטסאפ', 'תזכורת איסוף מהסדנה. וואטסאפ / מייל / שניהם.'],
  ['כתובת הסדנה', 'קיבוץ מעוז חיים', 'הכתובת לאיסוף עצמי. מופיעה בהודעת "מוכן לאיסוף" ובתזכורת האיסוף (וואטסאפ ומייל).'],
  ['ימים ושעות איסוף', '', 'מתי אפשר לבוא לאסוף, בטקסט חופשי. למשל: א׳–ה׳ 16:00–19:00, ו׳ 9:00–12:00. מופיע בהודעת "מוכן לאיסוף". ריק = "נתאם איתך בהודעה".'],
  ['ערוץ: ביטול', 'וואטסאפ', 'ההזמנה בוטלה (+ החזר אם שולם). וואטסאפ / מייל / שניהם.'],
  ['ערוץ: תודה', 'וואטסאפ', '"תודה שקנית אצלנו" אחרי "נמסר" (+ ביקורת בגוגל ורשתות). וואטסאפ / מייל / שניהם.'],
  // הודעת תודה אחרי מסירה + קישורים שמופיעים בה
  ['הודעת תודה אחרי (דקות)', 60, 'כמה דקות אחרי שהסטטוס עובר ל"נמסר" נשלחת ללקוח הודעת "תודה שקנית אצלנו" (פעם אחת). 0 = מיד. לא = לא לשלוח בכלל.'],
  ['קישור לביקורת בגוגל', '', 'הקישור לכתיבת ביקורת בעמוד העסק בגוגל (Google Business → "קבלת ביקורות" / Ask for reviews). מופיע בהודעת התודה. ריק = ההודעה מבקשת לשמוע מה דעתם, בלי קישור.'],
  ['קישור אינסטגרם', 'https://www.instagram.com/_wood.nuts_/', 'מופיע בהודעת התודה. ריק = לא מופיע.'],
  ['קישור פייסבוק', '', 'מופיע בהודעת התודה. ריק = לא מופיע.'],
  ['קישור יוטיוב', '', 'מופיע בהודעת התודה. ריק = לא מופיע.'],
  ['קישור טיקטוק', '', 'מופיע בהודעת התודה. ריק = לא מופיע.'],
  ['סרטון אינסטגרם בעמוד הבית', '', 'קישור לסרטון או פוסט באינסטגרם (למשל https://www.instagram.com/reel/ABC123/). הוא מוצג בדף הבית תחת "מהסדנה באינסטגרם", עם קישור לעמוד האינסטגרם. כשעולה סרטון חדש: מדביקים כאן את הקישור שלו (באינסטגרם: ⋯ → העתקת קישור). האתר מתעדכן תוך כמה דקות. ריק = החלק לא מוצג.']
];
const STATUSES = ['חדש', 'בבירור', 'אושר', 'ממתין לתשלום', 'שולם', 'בייצור', 'מוכן למשלוח', 'נמסר', 'נסגר', 'בוטל'];
const COUPON_HEADERS = ['קוד', 'פעיל', 'סוג', 'ערך', 'תאריך התחלה', 'תאריך סיום', 'כמות מקסימלית', 'נוצלו', 'מינימום הזמנה (₪)', 'חל על', 'הערה'];
// "דחיפות" (ליד הסטטוס, 2026-12-11): מתמלא לבד לפי סטטוס + תאריך אספקה (מתעדכן בכל שינוי וכל בוקר).
const ORDER_HEADERS = ['מספר הזמנה', 'תאריך', 'סטטוס', 'דחיפות', 'שם', 'טלפון', 'אימייל', 'עיר', 'מוצר', 'מזהה מוצר',
  'אורך (ס"מ)', 'עומק (ס"מ)', 'גובה (ס"מ)', 'עץ', 'גימור', 'הערות לקוח', 'מחיר (₪)', 'כמות', 'דף עבודה', 'שפה', 'הערות פנימיות',
  'קופון', 'הנחה', 'אזור משלוח', 'דמי משלוח (₪)', 'סה"כ לתשלום (₪)', 'קישור לתשלום', 'מייל אישור נשלח', 'קופון שוחרר',
  'אופן קבלה', 'הרכבה', 'מחיר הרכבה (₪)',
  // "גימור" (למעלה) = הגימור שהלקוח בחר. "שכבות גימור" = 1 או 2. "תוספת גימור" = מחיר הגימור + שכבה שנייה, מלשונית "מוצרים".
  'שכבות גימור', 'תוספת גימור (₪)',
  // "תמונות מהסדנה": קישור לתיקיית ההזמנה בדרייב (נפתחת לבד כדקה אחרי ההזמנה). מעלים לשם תמונות של הרהיט.
  // אפשר גם להוסיף קישורים לתמונות (מופרדים ברווח או בשורה חדשה).
  // כשהסטטוס הופך ל"בייצור" הלקוח מקבל מייל עם התמונות. "מייל ייצור נשלח" = מתי נשלח (ריק = עוד לא).
  'תמונות מהסדנה', 'מייל ייצור נשלח',
  // "מלאי או ייצור": לרהיט שמסומן "מוכן במלאי" הלקוח בוחר: "מהמלאי" (הרהיט הגמור מהסדנה) או "ייצור חדש".
  'מלאי או ייצור',
  // "וואטסאפ" = קישור לשיחה עם הלקוח (מתמלא לבד).
  'וואטסאפ',
  // התאריך שבו ההזמנה עברה לכל שלב (נרשם לבד כשמשנים סטטוס).
  'תאריך אושר', 'תאריך שולם', 'תאריך בייצור', 'תאריך מוכן למשלוח', 'תאריך נמסר',
  // מתי נשלחה תזכורת תשלום אוטומטית / מייל "מוכן" ללקוח (ריק = עוד לא).
  'תזכורת תשלום נשלחה', 'מייל מוכן נשלח',
  // מתי נשלחה תזכורת איסוף אוטומטית (ריק = עוד לא).
  'תזכורת איסוף נשלחה',
  // מתי נשלח ללקוח מייל "ההזמנה בוטלה" (ריק = עוד לא).
  'מייל ביטול נשלח',
  // תאריך האספקה האחרון שנשלח ללקוח במייל (ריק = עוד לא נשלח). משנים "תאריך אספקה" → מייל חדש כעבור ~5 דקות.
  'תאריך אספקה שנשלח ללקוח',
  // וואטסאפ ללקוח: "עדכונים בוואטסאפ" = מה שהלקוח סימן בטופס (כן / לא). "הודעות וואטסאפ" = מה נשלח (✓) או נכשל (✗), החדש למעלה.
  'עדכונים בוואטסאפ', 'הודעות וואטסאפ',
  // מתי נשלחה ללקוח הודעת "תודה שקנית אצלנו" (כמה דקות אחרי "נמסר", לפי הגדרות). ריק = עוד לא.
  'הודעת תודה נשלחה',
  // "תאריך אספקה" (הוחלף במקום עם "כמות", 2026-12-07). "כמות" (ליד המחיר): כמה יחידות מאותו מוצר (ריק = 1).
  // "מחיר", "מחיר הרכבה" ו"תוספת גימור" בשורה הם כבר לכל היחידות (מחיר ליחידה × כמות).
  // "הוחזר": הזמנה ששולמה ובוטלה — כותבים כאן את התאריך שבו הכסף הוחזר ללקוח. עד אז "דחיפות" מראה "💸 להחזיר ₪X".
  'הוחזר',
  'תאריך אספקה'];
// לשונית "מוצרים": המידות והמחיר הקבועים של כל מוצר. המחיר כאן הוא הקובע (לא המחיר שנשלח מהאתר).
// עמודות 1–8: ייצור והזמנות. עמודות 9 ואילך: מה שמוצג באתר. "הערות לייצור" לא נשלחות לאתר.
const PRODUCT_HEADERS = ['מזהה מוצר', 'שם', 'אורך (ס"מ)', 'עומק (ס"מ)', 'גובה (ס"מ)', 'עץ', 'הערות לייצור', 'מחיר (₪)',
  'הצג באתר', 'חדר', 'חדש', 'שם באנגלית', 'תיאור', 'תיאור באנגלית', 'עץ באנגלית', 'הערת מידה', 'הערת מידה באנגלית',
  'זמן הכנה (שבועות)', 'סוג טיפול', 'תמונות', 'תוכנית בנייה',
  // "מוכן במלאי" = כן: רהיט גמור שכבר נמצא בסדנה (דגם תצוגה, החזרה, יחידה אחת). מופיע באתר תחת "מוכן עכשיו".
  'מוכן במלאי', 'הערת מלאי', 'הערת מלאי באנגלית',
  // ריק = לא מציעים הרכבה למוצר הזה. 0 = הרכבה כלולה. מספר = תוספת מחיר להרכבה (המחיר באתר הוא מחיר הקיט).
  'מחיר הרכבה (₪)',
  // בחירת גימור בהזמנה: "גימורים" = רשימה מופרדת בפסיקים (למשל: צבע אטום, צבע חצי שקוף, לכה שקופה). הלקוח בוחר אחד + 1 או 2 שכבות (שתי השכבות מאותו גימור).
  // "גימורים באנגלית" = אותה רשימה באותו סדר (לא חובה). "מחיר לשכבה": מחיר לכל שכבה (2 שכבות = פעמיים). ריק = המחיר יאושר מול הלקוח. 0 = כלול.
  // רשימה ריקה = האתר מציע: צבע אטום / צבע חצי שקוף / לכה שקופה.
  'גימורים', 'גימורים באנגלית', 'מחיר לשכבה (₪)',
  // מבצע: "מחיר לפני הנחה" גבוה מ"מחיר (₪)" = המוצר במבצע. האתר מציג את המחיר הישן מחוק ומופיע בעמוד "מבצעים". ריק = לא במבצע.
  // ההזמנה תמיד לפי "מחיר (₪)".
  'מחיר לפני הנחה (₪)', 'הערת מבצע', 'הערת מבצע באנגלית',
  // קישור ללשונית של המוצר בגיליון התכנון שלך ("מידות ועלויות"). כשמלא: דף העבודה לוקח משם את Cut List ו-Buy List.
  'גיליון תכנון (קישור)'];
const PCOL = {}; PRODUCT_HEADERS.forEach(function (h, i) { PCOL[h] = i; });
const ROOMS = { 'חדר שינה': 'bedroom', 'מרפסת וגינה': 'outdoor', 'מטבח': 'kitchen', 'סלון': 'living', 'פינת אוכל ושבת': 'dining', 'מתנות': 'gifts' };
const CARE_TYPES = { 'פנים': 'indoor', 'חוץ': 'outdoor', 'קרש': 'board' };
const COL = {}; ORDER_HEADERS.forEach(function (h, i) { COL[h] = i + 1; });

/* ======================= התקנה ראשונית ======================= */
/** להריץ פעם אחת מתוך עורך הקוד: בוחרים setup ולוחצים Run. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  try { ss.setSpreadsheetLocale('iw_IL'); } catch (e) { /* locale is optional */ }

  const orders = getOrCreate_(ss, SHEETS.ORDERS, ORDER_HEADERS);
  // קודם לסדר את העמודות, ורק אחר כך לעצב לפי COL (אחרת עיצוב תאריך נופל על עמודה שעוד לא זזה)
  arrangeOrderColumns_(orders);   // עמודות שהוזזו (למשל "כמות" ↔ "תאריך אספקה") עוברות למקומן עם כל הנתונים
  orders.setFrozenRows(1);
  orders.getRange(2, COL['סטטוס'], 999, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  orders.getRange(2, COL['תאריך'], 999, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  orders.getRange(2, COL['תאריך אספקה'], 999, 1).setNumberFormat(DUE_FORMAT);   // עם היום בשבוע: "יום א׳ 20/12/2026"
  orders.getRange(2, COL['הוחזר'], 999, 1).setNumberFormat('dd/MM/yyyy');
  orders.getRange(2, COL['כמות'], 999, 1).setNumberFormat('0');
  fixQtyColumn_(orders);   // תיקון: כמות שהוצגה כתאריך / תאריך אספקה שנפל בעמודת כמות
  colorStatuses_(orders);

  // הוספת עמודות חדשות לגיליון קיים (בלי לגעת בנתונים)
  const have = orders.getRange(1, 1, 1, Math.max(orders.getLastColumn ? orders.getLastColumn() : ORDER_HEADERS.length, 1)).getValues()[0];
  ORDER_HEADERS.forEach(function (h, i) { if (have[i] !== h && have.indexOf(h) === -1) orders.getRange(1, i + 1).setValue(h).setFontWeight('bold').setBackground('#F1EDE6'); });

  const coupons = getOrCreate_(ss, SHEETS.COUPONS, COUPON_HEADERS);
  coupons.setFrozenRows(1);
  coupons.getRange(2, 2, 499, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build());
  coupons.getRange(2, 3, 499, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['אחוז', 'סכום', 'משלוח חינם'], true).build());
  coupons.getRange(2, 5, 499, 2).setNumberFormat('dd/MM/yyyy');
  if (coupons.getLastRow() < 2) {
    const y = new Date().getFullYear();
    coupons.getRange(2, 1, 3, COUPON_HEADERS.length).setValues([
      ['WELCOME10', 'לא', 'אחוז', 10, new Date(y, 0, 1), new Date(y + 1, 11, 31), 50, 0, '', '', 'דוגמה: 10% להזמנה ראשונה'],
      ['BALCONY200', 'לא', 'סכום', 200, new Date(y, 0, 1), new Date(y + 1, 11, 31), 20, 0, 1500, 'outdoor', 'דוגמה: ₪200 על רהיטי מרפסת וגינה מעל ₪1,500'],
      ['FREESHIP', 'לא', 'משלוח חינם', '', '', '', '', 0, '', '', 'דוגמה: משלוח חינם, בלי הגבלת זמן']
    ]);
  }

  getOrCreate_(ss, SHEETS.NEWS, ['תאריך', 'אימייל', 'הסכמה לדיוור', 'שפה', 'הוסר מהרשימה', 'עדכון אחרון נשלח']).setFrozenRows(1);
  const reviews = getOrCreate_(ss, SHEETS.REVIEWS, REVIEW_HEADERS); reviews.setFrozenRows(1);
  reviews.getRange(2, REVIEW_HEADERS.indexOf('לפרסם') + 1, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build());

  const products = getOrCreate_(ss, SHEETS.PRODUCTS, PRODUCT_HEADERS);
  products.setFrozenRows(1);
  migrateFinishColumns_(products);
  removeOldProductColumns_(products);
  // גיליון קיים: עדכון שמות העמודות והוספת עמודת המחיר (בלי לגעת בנתונים)
  products.getRange(1, 1, 1, PRODUCT_HEADERS.length).setValues([PRODUCT_HEADERS]).setFontWeight('bold').setBackground('#F1EDE6');
  const yesNo = SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build();
  products.getRange(2, PCOL['הצג באתר'] + 1, 499, 1).setDataValidation(yesNo);
  products.getRange(2, PCOL['חדש'] + 1, 499, 1).setDataValidation(yesNo);
  products.getRange(2, PCOL['מוכן במלאי'] + 1, 499, 1).setDataValidation(yesNo);
  products.getRange(2, PCOL['חדר'] + 1, 499, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(ROOMS), true).build());
  products.getRange(2, PCOL['סוג טיפול'] + 1, 499, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(CARE_TYPES), true).build());
  if (products.getLastRow() < 2) {
    products.appendRow(['balcony-bench', 'ספסל מרפסת עם אחסון', 120, 45, 46, 'איורוקו', 'לבדוק ישרות הארגז לפני הדבקת הרצפה', '',
      'כן', 'מרפסת וגינה', 'כן', 'Balcony bench with storage', 'מושיב שניים, מסתיר את הכריות בפנים, ועומד בשמש ובאוויר הים.',
      'Seats two, hides the cushions inside, and shrugs off sun and sea air.', 'Iroko', '', '', '3–4', 'חוץ', '', 'balcony-bench']);
  }

  const cuts = getOrCreate_(ss, SHEETS.CUTS, ['מזהה מוצר', 'סוג', 'חלק', 'כמות', 'נוסחת אורך (מ"מ)', 'נוסחת רוחב (מ"מ)', 'עובי (מ"מ)', 'חומר', 'הערה']);
  // תבנית מוכנה לכל מוצר שעוד אין לו (לא נוגע בתבניות קיימות). L = אורך, W = עומק, H = גובה — במ"מ.
  try { addDefaultTemplates(); } catch (e) { console.error(e); }

  // טריגר: שינוי סטטוס ל"שולם" → דף עבודה
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'onStatusEdit') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onStatusEdit').forSpreadsheet(ss).onEdit().create();
  // טריגר יומי (בוקר): דחיפות מתעדכנת, תזכורות תשלום, מייל בוקר
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailyOrders') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('dailyOrders').timeBased().everyDays(1).atHour(CONFIG.MORNING_HOUR).create();
  } catch (e) { console.error(e); }
  ['תאריך אושר', 'תאריך שולם', 'תאריך בייצור', 'תאריך מוכן למשלוח', 'תאריך נמסר', 'תזכורת תשלום נשלחה', 'מייל מוכן נשלח', 'תזכורת איסוף נשלחה', 'מייל ביטול נשלח', 'הודעת תודה נשלחה']
    .forEach(function (h) { orders.getRange(2, COL[h], 999, 1).setNumberFormat('dd/MM/yyyy HH:mm'); });
  orders.getRange(2, COL['תאריך אספקה שנשלח ללקוח'], 999, 1).setNumberFormat('dd/MM/yyyy HH:mm');

  const st = getOrCreate_(ss, SHEETS.SETTINGS, ['הגדרה', 'ערך', 'הסבר']);
  st.setFrozenRows(1); st.setColumnWidth(1, 190); st.setColumnWidth(2, 420); st.setColumnWidth(3, 520);
  const haveSettings = st.getLastRow() > 1 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); }) : [];
  SETTINGS_ROWS.forEach(function (r) { if (haveSettings.indexOf(r[0]) === -1) st.appendRow(r); });   // מוסיף רק הגדרות חסרות, לא דורס ערכים
  placeSettingsRows_(st);
  const openCell = st.getRange(settingRow_(st, 'הזמנות פתוחות'), 2);
  openCell.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build()).setFontWeight('bold').setHorizontalAlignment('center');
  st.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('כן').setBackground('#D7EFDD').setFontColor('#1E6B3A').setRanges([openCell]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('לא').setBackground('#F8D7D3').setFontColor('#9B1C12').setRanges([openCell]).build()
  ]);
  st.getRange(2, 3, st.getLastRow() - 1, 1).setWrap(true).setFontColor('#555555');
  st.getRange(settingRow_(st, 'מייל בוקר'), 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build());
  ['הודעות וואטסאפ ללקוח', 'מייל תאריך אספקה ללקוח'].forEach(function (k) { const r = settingRow_(st, k); if (r > 0) st.getRange(r, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['כן', 'לא'], true).build()); });
  Object.keys(WA_CHANNEL_ROWS).forEach(function (k) { const r = settingRow_(st, WA_CHANNEL_ROWS[k]); if (r > 0) st.getRange(r, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(WA_CHANNELS, true).build()); });
  try { refreshOrders_(); } catch (e) { console.error(e); }   // דחיפות + קישורי וואטסאפ להזמנות קיימות
  try { ensureOrderPhotoFolders_(); } catch (e) { console.error(e); }   // תיקיית תמונות לכל הזמנה פתוחה
  try { backfillArchivedPhones_(); } catch (e) { console.error(e); }
  try { orderFilterViews_(); } catch (e) { console.error(e); }
  try { compactOrderView_(orders); } catch (e) { console.error(e); }   // עמודות ראשיות קפואות + עמודות נדירות מקופלות   // תצוגות סינון (צריך את השירות Google Sheets API)   // "לקוח חוזר" מכיר גם הזמנות שכבר בארכיון
  try { organizeDrive(); } catch (e) { console.error(e); getFolder_(); }   // תיקיות + "קרא אותי"; מעביר קבצים ישנים
  clearProductsCache_();
  // הודעה שלא חוסמת: חלון alert היה ממתין ללחיצה בלשונית הגיליון, וכשמריצים מהעורך זה נתקע עד מגבלת 6 הדקות.
  notify_('ההתקנה הושלמה. עכשיו: Deploy → New deployment → Web app (ראו מדריך).');
}

/** תפריט "שורש" בתוך הגיליון */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('שורש')
    .addItem('לשלב הבא (שורה מסומנת)', 'nextStepForSelectedRow')
    .addItem('יצירת דף עבודה לשורה המסומנת', 'workOrderForSelectedRow')
    .addItem('בדיקת תבנית חיתוך (תצוגה מקדימה)', 'previewCutsForSelectedRow')
    .addItem('הוספת תבניות מוכנות ללשונית תבניות חיתוך', 'addDefaultTemplates')
    .addItem('סיכום כל ההזמנות', 'showOrdersSummary')
    .addItem('כמה הזמנות לכל מוצר', 'showOrdersByProduct')
    .addItem('ייצוא הזמנות ל-PDF (עם מסננים)', 'showExportDialog')
    .addItem('ארכיון: הזמנות שהסתיימו', 'showArchiveDialog')
    .addItem('סידור תיקיית הדרייב', 'organizeDrive')
    .addItem('שליחת תמונות מהסדנה ללקוח (שורה מסומנת)', 'productionUpdateForSelectedRow')
    .addItem('פתיחת תיקיות תמונות להזמנות פתוחות', 'photoFoldersNow')
    .addItem('תזכורת תשלום ללקוח (שורה מסומנת)', 'paymentReminderForSelectedRow')
    .addItem('תזכורת איסוף ללקוח (שורה מסומנת)', 'pickupReminderForSelectedRow')
    .addItem('בדיקת הודעת תאריך אספקה (שורה מסומנת)', 'dueDateCheckForSelectedRow')
    .addItem('עדכון דחיפות עכשיו', 'refreshOrdersNow')
    .addItem('יצירת תצוגות סינון להזמנות', 'orderFilterViewsNow')
    .addItem('הזמנות: תצוגה מקוצרת (קיפול עמודות נדירות)', 'compactViewNow')
    .addItem('הזמנות: הצגת כל העמודות', 'fullViewNow')
    .addItem('שליחת מייל הבוקר עכשיו', 'morningSummaryNow')
    .addItem('בדיקת וואטסאפ (הודעת ניסיון אליך)', 'whatsappTestNow')
    .addItem('שליחת עדכון לרשימת התפוצה (ניוזלטר)', 'showNewsletterDialog')
    .addItem('הסרה מרשימת התפוצה (שורות מסומנות)', 'removeSelectedFromNewsletter')
    .addSeparator()
    .addItem('התקנה מחדש (בטוח, לא מוחק נתונים)', 'setup')
    .addToUi();
}

/* ======================= קבלת נתונים מהאתר ======================= */
function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p['bot-field']) return json_({ ok: true });                          // ספאם
    if (p.action === 'paid') return json_(markPaidFromProvider_(p));          // לעתיד: ספק תשלום
    if (!captchaOk_(p)) return json_({ ok: false, captcha: true });          // Cloudflare Turnstile (כשמוגדר)
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      if (p['form-name'] === 'newsletter') return json_(saveNewsletter_(p));
      if (p['form-name'] === 'review') return json_(saveReview_(p));
      if (!getSettings_().ordersOpen) return json_({ ok: false, closed: true });   // נסגר בלשונית "הגדרות"
      return json_(saveOrder_(p));
    } finally { lock.releaseLock(); }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });   // הפרטים רק ביומן (console), לא לדפדפן
  }
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'coupon') {
    // ניחוש קודים: אחרי COUPON_FAILS_PER_HOUR קודים שגויים (מכל המבקרים יחד) בדיקת הקופונים נעצרת לשעה
    if (rateCount_('cpnfail', 0, 3600) >= LIMITS.COUPON_FAILS_PER_HOUR) return json_({ ok: false, reason: 'limit' });
    const found = findCoupon_(p.code);
    if (!found) { rateCount_('cpnfail', 1, 3600); return json_({ ok: false, reason: 'notfound' }); }
    const r = validateCoupon(found.c, { productId: clean_(p.product), room: clean_(p.room), subtotal: num_(p.subtotal), now: new Date() });
    return json_(r.ok ? { ok: true, type: r.type, value: r.value, label: r.label } : { ok: false, reason: r.reason, min: r.min, scope: r.scope });
  }
  if (p.action === 'status') {
    // ניחוש מספרי הזמנה לטלפון מסוים: עד STATUS_PER_HOUR בדיקות לכל טלפון בשעה
    const k = phoneKey_(p.phone);
    if (k && !rateOk_('st_' + k, LIMITS.STATUS_PER_HOUR, 3600)) return json_({ ok: false, reason: 'limit' });
    return json_(orderStatus(p.id, p.phone));
  }
  if (p.action === 'confirm') return newsletterConfirmPage_(confirmNewsletter_(p.e, p.t), p.l);
  if (p.action === 'unsubscribe') return p.format === 'json' ? json_(unsubscribe(p.e, p.t)) : unsubscribePage_(unsubscribe(p.e, p.t), p.l);
  if (p.action === 'products') { const st = getSettings_(); try { st.reviews = publicReviews_(); } catch (err) { console.error(err); } return json_({ ok: true, products: publicProducts_(), settings: st }); }
  if (p.action === 'settings') return json_({ ok: true, settings: getSettings_() });
  return json_({ ok: true, service: CONFIG.BUSINESS_NAME + ' orders' });
}

/** אותה בדיקת טלפון כמו באתר (assets/forms.js): נייד/VoIP 05X/07X + 7 ספרות, קווי 02/03/04/08/09 + 7 ספרות,
 *  +972 / 00972 / 972; מחו"ל: + או 00 ו-8–15 ספרות. מחזיר '' כשתקין, אחרת 'chars' | 'short' | 'long' | 'bad'. */
function phoneProblem_(v) {
  v = String(v || '').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
  if (/[^\d\s()+.\-]/.test(v) || /.\+/.test(v)) return 'chars';
  let d = v.replace(/\D/g, '');
  const intl = /^(\+|00)/.test(v);
  if (intl && /^00/.test(v)) d = d.slice(2);
  if (intl || /^972/.test(d)) {
    if (/^972/.test(d)) d = '0' + d.slice(3).replace(/^0/, '');
    else return d.length < 8 ? 'short' : d.length > 15 ? 'long' : '';
  }
  if (d.length < 2) return 'short';
  if (d.charAt(0) !== '0') return 'bad';
  const len = /^0[57]/.test(d) ? 10 : /^0[2-489]/.test(d) ? 9 : 0;
  if (!len) return 'bad';
  return d.length < len ? 'short' : d.length > len ? 'long' : '';
}

// ---- Email check (same rules as assets/forms.js; the site also looks the domain up) ----------------------------------------------------------------------------------
// 1) format (one @, English letters, no spaces, real-looking domain, length limits)
// 2) the ending must be a real one (.com, .co.il, .net …); a typo like .commm / .con gets 'did you mean'
// 3) near-misses of big providers (gmial.com, gmail.commm, fdsfdgmail.com, gmail.co.il …) get 'did you mean'
// 4) on Send (and when leaving the field) the domain is looked up (Google public DNS): no such domain,
//    or it can't receive email → refused. If the lookup can't be done, the address is accepted.
var EM_GOOD = ['gmail.com', 'googlemail.com', 'walla.co.il', 'walla.com', 'hotmail.com', 'hotmail.co.il', 'hotmail.co.uk', 'outlook.com', 'outlook.co.il', 'live.com', 'live.co.uk', 'msn.com',
  'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'protonmail.com', 'proton.me', 'pm.me', 'gmx.com', 'gmx.net', 'gmx.de', 'web.de',
  'mail.com', 'email.com', 'mail.ru', 'yandex.ru', 'yandex.com', 'zoho.com', 'fastmail.com', 'hey.com', 'tutanota.com', 'tuta.io', 'bezeqint.net', 'netvision.net.il', '012.net.il', 'zahav.net.il', 'smile.net.il', 'inter.net.il', 'nana10.co.il', 'post.bgu.ac.il', 'mail.huji.ac.il', 'tauex.tau.ac.il', 'campus.technion.ac.il'];
var EM_MAIN = ['gmail.com', 'walla.co.il', 'hotmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'bezeqint.net', 'netvision.net.il', 'zahav.net.il', 'protonmail.com', 'aol.com'];
// real endings people use (+ every 2-letter country ending below). Anything else is checked by the lookup.
var EM_TLD = ('com net org edu gov mil int info biz name pro mobi app dev io ai co me tv cc ws xyz online site store shop tech blog art design studio space live life world today news media email '
  + 'cloud digital agency company center group solutions services network systems works zone club family center house home land city global academy school education university college '
  + 'photo photography gallery music video film games fun team social chat link click page website web one top vip win best bio eco green energy farm garden wood furniture build construction '
  + 'consulting marketing finance capital ventures fund money law legal health care clinic dental fitness yoga travel tours hotel restaurant cafe kitchen wine beer fashion style shoes jewelry '
  + 'events wedding love gift gifts toys kids baby pet dog farm codes software tools engineering industries properties realty estate rentals parts supply supplies plus cool ninja guru expert '
  + 'rocks run red blue pink black gold land jobs careers work biz church foundation ngo charity sarl gmbh ltd inc llc srl ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj '
  + 'bm bn bo br bs bt bw by bz ca cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg er es et eu fi fj fk fm fo fr ga gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy '
  + 'hk hm hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc '
  + 'ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv '
  + 'tw tz ua ug uk us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw').split(' ');
var EM_TLD_COMMON = ['com', 'net', 'org', 'co.il', 'org.il', 'net.il', 'ac.il', 'gov.il', 'muni.il', 'k12.il', 'co.uk', 'io', 'info', 'me', 'biz', 'edu', 'de', 'fr', 'us', 'ca', 'ru', 'il'];
var EM_PLACEHOLDER = ['example.com', 'example.org', 'example.net', 'example.co.il', 'test.com', 'domain.com', 'email.co.il', 'mail.co.il'];
function lev(a, b) {           // edit distance, a swap of two letters counts as 1
  var d = [], i, j;
  for (i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (j = 0; j <= b.length; j++) d[0][j] = j;
  for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function emSplit(dom) {        // 'mail.walla.co.il' → { name: 'walla', tld: 'co.il' }
  var p = dom.split('.'), two = p.slice(-2).join('.');
  var tld = p.length > 2 && /^(co|org|net|ac|gov|muni|k12|com|edu)\.[a-z]{2}$/.test(two) ? two : p[p.length - 1];
  var rest = dom.slice(0, dom.length - tld.length - 1).split('.');
  return { name: rest[rest.length - 1] || '', tld: tld };
}
function emTldOk(tld) { return EM_TLD.indexOf(tld.split('.').pop()) >= 0; }
// the big provider this domain is probably a typo of ('' = none)
function emNear(dom) {
  if (EM_GOOD.indexOf(dom) >= 0) return '';
  var s = emSplit(dom), best = '', bd = 99;
  EM_MAIN.forEach(function (g) {
    var gs = emSplit(g), dd = lev(dom, g);
    if (dd <= (g.length >= 9 ? 2 : 1) && dd < bd) { best = g; bd = dd; }                              // gmial.com, gmail.commm
    else if (dom.length > g.length && dom.slice(-g.length) === g && dom.slice(-g.length - 1, -g.length) !== '.' && bd > 3) { best = g; bd = 3; }   // fdsfdgmail.com
    else if (s.name === gs.name && bd > 4) { best = g; bd = 4; }                                      // gmail.co.il
    else if (gs.name.length >= 5 && s.name.length >= 4 && lev(s.name, gs.name) <= (gs.name.length >= 7 ? 2 : 1) && bd > 5) { best = g; bd = 5; }   // gmial.co.il, wala.co.il
  });
  return best;
}
// '' = OK, else { code, fix? }  codes: chars noat format long tld typo placeholder
function emailCheck(v) {
  v = String(v || '').trim().replace(/^mailto:/i, '');
  if (!v) return '';
  if (/[^\x21-\x7e]/.test(v)) return { code: 'chars' };
  var at = v.indexOf('@');
  if (at < 0) {
    var low = v.toLowerCase();
    for (var i = 0; i < EM_GOOD.length; i++) { var g = EM_GOOD[i]; if (low.length > g.length && low.slice(-g.length) === g) return { code: 'noat', fix: v.slice(0, -g.length).replace(/[.]$/, '') + '@' + g }; }
    return { code: 'noat' };
  }
  if (v.indexOf('@', at + 1) >= 0) return { code: 'format' };
  var local = v.slice(0, at), dom = v.slice(at + 1).toLowerCase();
  if (/,/.test(dom) && !/,.*,/.test(dom)) { var cfix = local + '@' + dom.replace(',', '.'); if (!emailCheck(cfix) || emailCheck(cfix).code === 'typo') return { code: 'format', fix: cfix }; }
  if (/\.$/.test(dom) && dom.length > 1) return { code: 'format', fix: local + '@' + dom.replace(/\.+$/, '') };
  if (/^www\./.test(dom) && dom.split('.').length > 2) return { code: 'typo', fix: local + '@' + dom.slice(4) };
  if (v.length > 254 || local.length > 64) return { code: 'long' };
  if (!/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+$/.test(local) || /^\.|\.$|\.\./.test(local)) return { code: 'format' };
  if (dom.indexOf('.') < 0) {
    for (var j = 0; j < EM_MAIN.length; j++) if (lev(dom, emSplit(EM_MAIN[j]).name) <= 1) return { code: 'typo', fix: local + '@' + EM_MAIN[j] };
    return { code: 'format' };
  }
  var labels = dom.split('.');
  if (labels.some(function (l) { return !l || l.length > 63 || !/^[a-z0-9-]+$/.test(l) || /^-|-$/.test(l); })) return { code: 'format' };
  var near = emNear(dom);
  if (near) return { code: 'typo', fix: local + '@' + near };
  var tldLast = labels[labels.length - 1];
  if (!/^[a-z]{2,}$/.test(tldLast) && !/^xn--[a-z0-9-]+$/.test(tldLast)) return { code: 'format' };
  if (EM_PLACEHOLDER.indexOf(dom) >= 0) return { code: 'placeholder' };
  if (!emTldOk(tldLast) && !/^xn--/.test(tldLast)) {
    // unknown ending: a near miss of a common one is a typo (.commm → .com); others are left to the lookup
    var s = emSplit(dom), base = dom.slice(0, dom.length - s.tld.length - 1), bt = '', bd = 99;
    EM_TLD_COMMON.forEach(function (t) { var dd = lev(s.tld, t); if (dd < bd) { bd = dd; bt = t; } });
    if (bd <= 2 && base) return { code: 'tld', fix: local + '@' + base + '.' + bt, tld: s.tld };
    return { code: 'tldcheck', tld: tldLast };
  }
  return '';
}

/** שגיאות אימייל שאין עליהן ויכוח (פורמט, אותיות, חסר @, ארוך, כתובת לדוגמה). '' = תקין. */
function emailHardProblem_(v) {
  const r = emailCheck(v);
  return r && ['chars', 'noat', 'format', 'long', 'placeholder'].indexOf(r.code) >= 0 ? r.code : '';
}

function saveOrder_(p) {
  if (!clean_(p.name) || !clean_(p.phone)) return { ok: false, error: 'missing name or phone' };
  const nameBad = nameProblem_(p.name);
  if (nameBad) return { ok: false, error: 'invalid name', field: 'name', reason: nameBad };      // השם נכנס להודעות ללקוח: בלי קישורים, קצר
  const phoneBad = phoneProblem_(p.phone);
  if (phoneBad) return { ok: false, error: 'invalid phone', field: 'phone', reason: phoneBad };   // האתר מציג את הודעת הטלפון
  const emailBad = clean_(p.email) ? emailHardProblem_(clean_(p.email)) : '';
  if (emailBad) return { ok: false, error: 'invalid email', field: 'email', reason: emailBad };    // האתר מציג את הודעת האימייל
  // הגבלת כמות: לכל טלפון, לכל מייל, ולכל האתר בשעה (נגד הזמנות מזויפות שמפעילות וואטסאפ ומיילים לזרים)
  if (!rateOk_('ord_ph_' + phoneKey_(p.phone), LIMITS.ORDERS_PER_PHONE_HOUR, 3600)
    || (clean_(p.email) && !rateOk_('ord_em_' + clean_(p.email).toLowerCase(), LIMITS.ORDERS_PER_EMAIL_HOUR, 3600))
    || !rateOk_('ord_all', LIMITS.ORDERS_PER_HOUR, 3600)) return { ok: false, limit: true };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  try { ensureOrderLayout_(sh); } catch (e) { console.error(e); }   // הקוד עודכן אבל setup עוד לא הורץ: לסדר עמודות לפני הכתיבה
  const id = nextOrderId_(sh);
  const product = getProduct_(clean_(p.product_id));
  const row = [];
  row[COL['מספר הזמנה'] - 1] = id;
  row[COL['תאריך'] - 1] = new Date();
  row[COL['סטטוס'] - 1] = 'חדש';
  row[COL['שם'] - 1] = clean_(p.name);
  row[COL['טלפון'] - 1] = "'" + clean_(p.phone);          // ' שומר אפס מוביל
  row[COL['אימייל'] - 1] = clean_(p.email);
  row[COL['עיר'] - 1] = clean_(p.city);
  row[COL['מוצר'] - 1] = clean_(p.product);
  row[COL['מזהה מוצר'] - 1] = clean_(p.product_id);
  // מוצרים במידה קבועה: המידות והמחיר נלקחים מלשונית "מוצרים". אם המוצר לא מופיע שם, משתמשים במה שהאתר שלח ומוסיפים הערה.
  const notes = [];
  const pick = function (fromSheet, fromSite) { return fromSheet !== '' && fromSheet !== null && fromSheet !== undefined ? fromSheet : (num_(fromSite) || ''); };
  row[COL['אורך (ס"מ)'] - 1] = pick(product && product.L, p.length);
  row[COL['עומק (ס"מ)'] - 1] = pick(product && product.W, p.width);
  row[COL['גובה (ס"מ)'] - 1] = pick(product && product.H, p.height);
  const sitePrice = num_(p.subtotal);
  let price = product && product.price ? product.price : '';
  if (clean_(p.product_id)) {
    if (!product) notes.push('המוצר ' + clean_(p.product_id) + ' לא מופיע בלשונית "מוצרים"');
    // אין מחיר בגיליון: לא לוקחים את המחיר מהדפדפן (אפשר לזייף אותו). המחיר נשאר ריק לתמחור ידני.
    if (!price) notes.push('אין מחיר בלשונית "מוצרים": לתמחר ידנית' + (sitePrice ? ' (באתר הוצג ₪' + sitePrice + ')' : ''));
    else if (price && sitePrice && Number(sitePrice) !== Number(price)) notes.push('באתר הוצג מחיר ₪' + sitePrice + ', בגיליון ₪' + price + ' (ייתכן שהאתר הציג מחיר ישן)');
  }
  // כמות: מחיר, הרכבה וגימור נרשמים לכל היחידות (ליחידה × כמות), כך שכל הסיכומים והמיילים נשארים נכונים
  const qty = orderQty_(p.quantity);
  row[COL['כמות'] - 1] = qty;
  if (qty > 1 && p.stock === 'stock') notes.push('הלקוח ביקש ' + qty + ' יחידות מהמלאי, לבדוק כמה יש');
  const times = function (v) { return v === '' || v === null || v === undefined ? v : Math.round(Number(v) * qty * 100) / 100; };
  row[COL['מחיר (₪)'] - 1] = times(price);
  row[COL['עץ'] - 1] = clean_(p.wood) || (product ? product.wood : '');
  // גימור ושכבות: המחיר נלקח מלשונית "מוצרים" (לא מהאתר)
  const fin = finishFor_(product, p, notes);
  if (fin.name) row[COL['גימור'] - 1] = fin.name + colourPart_(p.finish_color);   // "צבע אטום · גוון: RAL 7016" (גוון מהמניפה, לא חובה)
  row[COL['שכבות גימור'] - 1] = fin.layers || '';
  row[COL['תוספת גימור (₪)'] - 1] = fin.extra === null ? '' : times(fin.extra);
  row[COL['הערות לקוח'] - 1] = clean_(p.message);
  row[COL['שפה'] - 1] = clean_(p.language);
  row[COL['עדכונים בוואטסאפ'] - 1] = /^(on|yes|true|1|כן)$/i.test(clean_(p.whatsapp_updates)) ? 'כן' : 'לא';
  row[COL['אזור משלוח'] - 1] = clean_(p.shipping_name) || clean_(p.shipping_zone);
  const pickup = clean_(p.delivery) === 'pickup' || clean_(p.shipping_zone) === 'pickup';
  row[COL['אופן קבלה'] - 1] = pickup ? 'איסוף עצמי' : 'משלוח';
  if (p.stock === 'stock' || p.stock === 'new') {
    row[COL['מלאי או ייצור'] - 1] = p.stock === 'stock' ? 'מהמלאי' : 'ייצור חדש';
    if (p.stock === 'stock' && product && !product.ready) notes.push('הלקוח בחר "מהמלאי" אבל המוצר כבר לא מסומן "מוכן במלאי", לבדוק');
  }
  // הרכבה: המחיר נלקח מלשונית "מוצרים" (לא מהאתר). לא זמינה באיסוף עצמי.
  if (clean_(p.assembly) === 'yes') {
    const asmSheet = product ? product.assemblyPrice : null;
    if (pickup) { row[COL['הרכבה'] - 1] = 'לא'; notes.push('הלקוח סימן הרכבה עם איסוף עצמי, ההרכבה לא נרשמה'); }
    else {
      row[COL['הרכבה'] - 1] = 'כן';
      if (asmSheet !== null && asmSheet !== undefined) {
        row[COL['מחיר הרכבה (₪)'] - 1] = times(asmSheet);
        if (p.assembly_price !== '' && p.assembly_price !== undefined && Number(p.assembly_price) !== Number(asmSheet)) notes.push('באתר הוצג מחיר הרכבה ₪' + p.assembly_price + ', בגיליון ₪' + asmSheet);
      } else {
        row[COL['מחיר הרכבה (₪)'] - 1] = '';   // לא מהדפדפן
        notes.push('אין מחיר הרכבה בלשונית "מוצרים": לתמחר ידנית' + (num_(p.assembly_price) ? ' (באתר הוצג ₪' + num_(p.assembly_price) + ')' : ''));
      }
    }
  } else row[COL['הרכבה'] - 1] = 'לא';
  const code = clean_(p.coupon).toUpperCase();
  if (code) {
    const found = findCoupon_(code);
    const r = found ? validateCoupon(found.c, { productId: clean_(p.product_id), room: clean_(p.room), subtotal: (price || num_(p.subtotal)) * qty, now: new Date() }) : { ok: false, reason: 'notfound' };
    if (r.ok) {
      row[COL['קופון'] - 1] = code;
      row[COL['הנחה'] - 1] = r.label;
      // "נוצלו" עולה רק כשההזמנה משולמת (countCouponUse_), כדי שהזמנות מזויפות לא יגמרו קופון מוגבל
    } else {
      notes.push('קופון ' + code + ' לא הוחל (' + r.reason + ')');
    }
  }
  // דמי משלוח: מחושבים כאן לפי אזורי המשלוח של האתר (site-data.js), לא לפי מה שהדפדפן שלח
  const ship = shippingFor_(p, pickup, (Number(price) || 0) * qty, row[COL['קופון'] - 1] ? findCoupon_(code) : null, notes);
  row[COL['דמי משלוח (₪)'] - 1] = ship;
  // ייתכן שכפולה: אותו טלפון + אותו מוצר בהזמנה פתוחה מה-48 שעות האחרונות. לא מוחקים כלום, רק הערה.
  // כל ההערות (מחיר שונה, קופון שלא הוחל, מוצר חסר…) מופיעות גם במייל "הזמנה חדשה" בתיבה "לבדוק:".
  const warnings = notes.slice(), info = [];
  try {
    const prev = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues() : [];
    const dups = findDuplicateOrders(prev, p.phone, clean_(p.product_id) || clean_(p.product), new Date());
    if (dups.length) { const w = 'ייתכן שכפולה של ' + dups.join(', '); notes.unshift(w); warnings.unshift(w + ' (אותו טלפון ואותו מוצר, פחות מ-48 שעות)'); }
    // לקוח חוזר: הזמנות קודמות מאותו טלפון (בלשונית ובארכיון, בלי שבוטלו ובלי כפולות אפשריות)
    const back = returningCustomer_(prev, p.phone, dups);
    if (back) { notes.push(back); info.push(back); }
  } catch (e) { console.error(e); }
  row[COL['הערות פנימיות'] - 1] = notes.join(' · ');
  row[COL['דף עבודה'] - 1] = WORKPLAN_PENDING;     // דף העבודה נוצר ברקע תוך כדקה (הלקוח לא מחכה לו)
  for (let i = 0; i < ORDER_HEADERS.length; i++) {
    if (row[i] === undefined) row[i] = '';
    else if (typeof row[i] === 'string' && /^[=+\-@]/.test(row[i])) row[i] = "'" + row[i];   // טקסט של לקוח לא הופך לנוסחה
  }
  row[COL['וואטסאפ'] - 1] = waFormula_(row[COL['טלפון'] - 1], row[COL['שם'] - 1], id, row[COL['מוצר'] - 1], row[COL['שפה'] - 1]);
  row[COL['דחיפות'] - 1] = urgencyOf(row, new Date()).label;
  sh.appendRow(row);
  const newRow = sh.getLastRow();
  let folderUrl = '';
  try { folderUrl = photoFolderForRow_(sh, newRow); } catch (e) { console.error(e); }   // תיקיית "תמונות מהסדנה" כבר עכשיו, בשביל הקישור במייל ובוואטסאפ
  try { notifyNewOrder_(id, p, newRow, warnings, info, folderUrl); } catch (e) { console.error(e); }
  try { waOwnerNewOrder_(readOrder_(newRow), folderUrl); } catch (e) { console.error(e); }
  let receiptByWa = false;
  try { const o = readOrder_(newRow); receiptByWa = waOnce_(o, 'received', [o.name, o.id], [o.name, o.id, productShort_(o.product)]); } catch (e) { console.error(e); }
  if (!receiptByWa) { try { sendReceipt_(newRow); } catch (e) { console.error(e); } }
  try { scheduleWorkplans_(); } catch (e) { console.error(e); }
  return { ok: true, id: id };
}

/** הגימור שהלקוח בחר → { name, layers, extra }. המחירים מלשונית "מוצרים"; אם חסרים שם, לוקחים מהאתר ומוסיפים הערה. */
function finishFor_(product, p, notes) {
  const key = clean_(p.finish), wantLayers = clean_(p.layers) === '2' ? 2 : (clean_(p.layers) === '1' ? 1 : 0);
  const list = product && product.finishes ? product.finishes : [];
  const out = { name: '', layers: wantLayers, extra: null };
  let extra = 0, known = false, manual = false;
  if (list.length) {
    let f = list.filter(function (x) { return x.key === key; })[0];
    if (!f) { f = list[0]; if (key) notes.push('הגימור שנבחר באתר (' + (clean_(p.finish_name) || key) + ') לא נמצא, נרשם ' + f.name_he + ', לבדוק'); }
    out.name = f.name_he; known = true;
    if (f.price !== null && f.price !== undefined) extra += Number(f.price) || 0;
    else { manual = true; notes.push('אין "מחיר לשכבה" למוצר בלשונית "מוצרים": לתמחר את הגימור ידנית'); }
  } else if (key) {
    out.name = clean_(p.finish_name) || key; known = true; manual = true;   // השם מהאתר, המחיר לא
    notes.push('אין גימורים למוצר בלשונית "מוצרים": הגימור נלקח מהאתר, לתמחר ידנית');
  }
  if (wantLayers === 2) {
    const l2 = product ? product.layer2Price : null;
    if (l2 !== null && l2 !== undefined) extra += Number(l2) || 0;
    else { manual = true; notes.push('הלקוח ביקש 2 שכבות גימור ואין "מחיר לשכבה" בלשונית "מוצרים": לתמחר ידנית'); }
    known = true;
  }
  if (manual) return out;   // extra = null → התא ריק, לתמחור ידני (לא מחירים מהדפדפן)
  if (known) {
    out.extra = extra;
    if (p.finish_extra !== '' && p.finish_extra !== undefined && Number(p.finish_extra) !== extra) notes.push('באתר הוצגה תוספת גימור ₪' + p.finish_extra + ', בגיליון ₪' + extra);
  }
  return out;
}
/** דמי משלוח לפי האתר: איסוף = מחיר האיסוף; אזור = המחיר שלו; null באתר = '' (יאושר מול הלקוח);
 *  מעל freeAbove או קופון "משלוח חינם" = 0. אזור לא מוכר = '' + הערה. אם לא הצלחתי לקרוא את האתר: מה שהדפדפן שלח,
 *  רק אם הוא מספר בין 0 ל-1000, עם הערה "לא נבדק". */
function shippingFor_(p, pickup, subtotal, coupon, notes) {
  const sent = p.shipping_price === '' || p.shipping_price === undefined || p.shipping_price === null ? '' : Number(p.shipping_price);
  const t = shippingTable_();
  if (!t) {
    if (sent === '' || !(sent >= 0 && sent <= 1000)) { if (sent !== '') notes.push('דמי משלוח לא תקינים מהאתר (' + p.shipping_price + '), לבדוק'); return ''; }
    notes.push('דמי המשלוח לא נבדקו מול האתר (₪' + sent + '), לבדוק');
    return sent;
  }
  let z = null;
  if (pickup) z = t.pickup;
  else z = t.zones[clean_(p.shipping_zone)] || null;
  if (!z) { notes.push('אזור משלוח לא מוכר (' + (clean_(p.shipping_zone) || 'ריק') + '): לקבוע דמי משלוח ידנית'); return ''; }
  let v = z.price;
  if (v === null) v = '';
  else if (!pickup && t.freeAbove && subtotal >= t.freeAbove) v = 0;
  if (v !== '' && coupon && coupon.c) { try { const r = validateCoupon(coupon.c, { productId: clean_(p.product_id), room: clean_(p.room), subtotal: subtotal, now: new Date() }); if (r.ok && r.type === 'shipping') v = 0; } catch (e) { console.error(e); } }
  if (sent !== '' && v !== '' && Number(sent) !== Number(v)) notes.push('דמי משלוח: האתר שלח ₪' + sent + ', נרשם ₪' + v + ' לפי אזור המשלוח');
  return v;
}
/** אזורי המשלוח מ-site-data.js באתר החי (נשמר שעה). null = לא הצלחתי לקרוא. בלי להריץ את הקובץ: רק קריאת הטקסט. */
function shippingTable_() {
  const cache = CacheService.getScriptCache();
  try { const c = cache.get('shipTable'); if (c) return JSON.parse(c); } catch (e) { /* ignore */ }
  try {
    const url = String(CONFIG.SITE_URL || '').replace(/\/?$/, '/') + 'assets/site-data.js';
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    const t = parseShippingTable(r.getContentText());
    if (t) cache.put('shipTable', JSON.stringify(t), 3600);
    return t;
  } catch (e) { console.error(e); return null; }
}
/** (לוגיקה טהורה, נבדקת) מתוך הטקסט של site-data.js: { freeAbove, zones: {id: {price}}, pickup: {price} } או null. */
function parseShippingTable(js) {
  const i = String(js || '').indexOf('shipping:');
  if (i === -1) return null;
  const block = js.slice(i, i + 6000);
  const pv = function (s) { return s === 'null' ? null : Number(s); };
  const fa = /freeAbove:\s*(null|\d+(?:\.\d+)?)/.exec(block);
  const zones = {};
  const zre = /\{\s*id:\s*'([\w-]+)'[^}]*?price:\s*(null|\d+(?:\.\d+)?)/g;
  let m;
  const zs = block.indexOf('zones:'), ze = block.indexOf('pickup:');
  const zb = block.slice(zs, ze > zs ? ze : undefined);
  while ((m = zre.exec(zb))) zones[m[1]] = { price: pv(m[2]) };
  const pk = /pickup:\s*\{[^}]*?price:\s*(null|\d+(?:\.\d+)?)/.exec(block);
  if (!Object.keys(zones).length && !pk) return null;
  return { freeAbove: fa ? pv(fa[1]) : null, zones: zones, pickup: pk ? { price: pv(pk[1]) } : { price: 0 } };
}

/** מעבר מהמבנה הישן (גימור א/ב/ג + מחיר לכל גימור + מחיר שכבה שנייה) למבנה החדש (רשימה אחת + מחיר לשכבה).
 *  רץ מתוך setup, רק אם בגיליון עדיין יש עמודת "גימור א". הנתונים נשמרים: השמות מתאחדים לרשימה,
 *  המחיר לשכבה = "מחיר שכבה שנייה" (ואם ריק: "מחיר גימור א"). העמודות הישנות נמחקות. */
function migrateFinishColumns_(sh) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  const at = function (h) { return head.indexOf(h); };
  if (at('גימור א') < 0) return false;
  const n = Math.max(sh.getLastRow() - 1, 0);
  if (n) {
    const rows = sh.getRange(2, 1, n, head.length).getValues();
    const v = function (r, h) { const i = at(h); return i < 0 || r[i] === null || r[i] === undefined ? '' : String(r[i]).trim(); };
    const out = rows.map(function (r) {
      const he = ['א', 'ב', 'ג'].map(function (k) { return v(r, 'גימור ' + k); });
      const en = ['א', 'ב', 'ג'].map(function (k, i) { return he[i] ? (v(r, 'גימור ' + k + ' באנגלית') || he[i]) : ''; });
      const price = v(r, 'מחיר שכבה שנייה (₪)') !== '' ? v(r, 'מחיר שכבה שנייה (₪)') : v(r, 'מחיר גימור א (₪)');
      const enList = en.filter(String), heList = he.filter(String);
      return [heList.join(', '), enList.join(', ') === heList.join(', ') ? '' : enList.join(', '), price];
    });
    sh.getRange(2, at('גימור א') + 1, n, 3).setValues(out);   // גימור א | גימור א באנגלית | מחיר גימור א → גימורים | גימורים באנגלית | מחיר לשכבה
  }
  ['גימור ב', 'גימור ב באנגלית', 'מחיר גימור ב (₪)', 'מחיר שכבה שנייה (₪)', 'גימור ג', 'גימור ג באנגלית', 'מחיר גימור ג (₪)']
    .map(at).filter(function (i) { return i >= 0; }).sort(function (a, b) { return b - a; })
    .forEach(function (i) { sh.deleteColumn(i + 1); });
  return true;
}

/** עמודות שהוסרו מלשונית מוצרים ("גימור", "ימי עבודה משוערים"): נמחקות מגיליון קיים בהרצת setup. */
function removeOldProductColumns_(sh) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  ['גימור', 'ימי עבודה משוערים'].map(function (h) { return head.indexOf(h); }).filter(function (i) { return i >= 0; })
    .sort(function (a, b) { return b - a; }).forEach(function (i) { sh.deleteColumn(i + 1); });
}

/** הגוון שהלקוח כתב (קוד / שם מהמניפה) → " · גוון: …" אחרי שם הגימור. ריק = כלום. */
const COLOUR_SEP = ' · גוון: ';
function colourPart_(v) {
  const c = String(v === null || v === undefined ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return c ? COLOUR_SEP + c : '';
}
/** שם הגימור בשפת הלקוח (בגיליון נשמר בעברית, אולי עם " · גוון: …") */
function finishName_(o, he) {
  if (he || !o.finish) return o.finish;
  const at = String(o.finish).indexOf(COLOUR_SEP);
  const base = at === -1 ? o.finish : String(o.finish).slice(0, at), colour = at === -1 ? '' : String(o.finish).slice(at + COLOUR_SEP.length);
  const product = getProduct_(o.productId);
  const f = product && product.finishes ? product.finishes.filter(function (x) { return x.name_he === base; })[0] : null;
  return (f ? f.name : base) + (colour ? ' · colour: ' + colour : '');
}
function finishLine_(o, he, money) {
  if (!o.finish || (!o.layers && o.finishExtra === '')) return null;
  const layers = Number(o.layers) === 2 ? (he ? ' · 2 שכבות' : ' · 2 coats') : '';
  const extra = Number(o.finishExtra) || 0;
  return [he ? 'גימור' : 'Finish', finishName_(o, he) + layers + ' · ' + (extra ? '+' + money(extra) : (he ? 'כלול' : 'included'))];
}

function saveNewsletter_(p) {
  const email = clean_(p.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || emailHardProblem_(email)) return { ok: false, error: 'bad email', field: 'email', reason: emailHardProblem_(email) || 'format' };
  if (p.consent !== 'yes') return { ok: false, error: 'no consent' };
  // אישור כפול: נכנס כ"ממתין לאישור" ומקבל מייל עם קישור. רק אחרי הלחיצה = "כן" (ורק "כן" מקבל ניוזלטר).
  if (!rateOk_('nl_em_' + email.toLowerCase(), LIMITS.NEWS_PER_EMAIL_6H, 21600) || !rateOk_('nl_all', LIMITS.NEWS_PER_HOUR, 3600)) return { ok: false, limit: true };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.NEWS);
  const existing = sh.getRange(2, 2, Math.max(sh.getLastRow() - 1, 1), 1).getValues().flat().map(String);
  const at = existing.map(function (x) { return x.toLowerCase(); }).indexOf(email.toLowerCase());
  const lang = clean_(p.language) === 'en' ? 'en' : 'he';
  if (at === -1) sh.appendRow([new Date(), /^[=+\-@]/.test(email) ? "'" + email : email, NEWS_PENDING, lang, '']);
  else {
    const row = at + 2, consent = String(sh.getRange(row, NEWS_COL.CONSENT).getValue()).trim(), removed = sh.getRange(row, NEWS_COL.REMOVED).getValue();
    if (consent === 'כן' && !removed) return { ok: true, already: true };          // כבר ברשימה
    sh.getRange(row, NEWS_COL.CONSENT).setValue(NEWS_PENDING);                       // נרשם/ה שוב אחרי הסרה, או עוד לא אישר/ה
    sh.getRange(row, NEWS_COL.REMOVED).setValue('');
  }
  try { sendNewsletterConfirm_(email, lang); } catch (e) { console.error(e); }
  return { ok: true, confirm: true };
}
const NEWS_PENDING = 'ממתין לאישור';
function newsConfirmToken_(email) { return newsToken_('confirm:' + String(email).trim().toLowerCase()); }
function sendNewsletterConfirm_(email, lang) {
  const en = lang === 'en', base = webAppUrl_();
  if (!base) throw new Error('no web app url');
  const url = base + '?action=confirm&e=' + encodeURIComponent(email) + '&t=' + newsConfirmToken_(email) + (en ? '&l=en' : '');
  const name = CONFIG.BUSINESS_NAME;
  const subject = en ? 'Please confirm your subscription – ' + name : 'אישור הרשמה לעדכונים – ' + name;
  MailApp.sendEmail(email, subject, (en ? 'Confirm: ' : 'לאישור: ') + url, { name: name,
    htmlBody: '<div dir="' + (en ? 'ltr' : 'rtl') + '" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;max-width:560px">' +
      '<p>' + esc_(en ? 'Someone (hopefully you) signed this address up for updates and the free building plan from ' + name + '.' : 'מישהו (כנראה את/ה) רשם את הכתובת הזו לעדכונים ולתוכנית הבנייה החינמית של ' + name + '.') + '</p>' +
      '<p><a href="' + esc_(url) + '" style="display:inline-block;background:#1F3A2E;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">' + esc_(en ? 'Yes, sign me up' : 'כן, לאשר הרשמה') + '</a></p>' +
      '<p style="color:#666;font-size:14px">' + esc_(en ? 'Didn’t sign up? Just ignore this email and you won’t hear from us.' : 'לא נרשמת? אפשר להתעלם מהמייל ולא נשלח לך כלום.') + '</p></div>' });
}
function confirmNewsletter_(email, token) {
  email = String(email || '').trim();
  if (!email || String(token || '') !== newsConfirmToken_(email)) return { ok: false };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.NEWS);
  if (!sh || sh.getLastRow() < 2) return { ok: false };
  const list = sh.getRange(2, NEWS_COL.EMAIL, sh.getLastRow() - 1, 1).getValues().flat().map(function (x) { return String(x).replace(/^'/, '').trim().toLowerCase(); });
  const i = list.indexOf(email.toLowerCase());
  if (i === -1) return { ok: false };
  const row = i + 2, was = String(sh.getRange(row, NEWS_COL.CONSENT).getValue()).trim();
  sh.getRange(row, NEWS_COL.CONSENT).setValue('כן'); sh.getRange(row, NEWS_COL.REMOVED).setValue('');
  if (was !== 'כן' && CONFIG.NOTIFY_NEWSLETTER) { try { MailApp.sendEmail(owner_(), 'נרשם/ה חדש/ה לניוזלטר (אושר)', email); } catch (e) { console.error(e); } }
  return { ok: true };
}
function newsletterConfirmPage_(r, lang) {
  const en = lang === 'en', site = String(CONFIG.SITE_URL || '').replace(/\/?$/, '/');
  const t = r.ok ? (en ? 'You’re on the list. Thank you! Here is the free building plan:' : 'ההרשמה אושרה, תודה! הנה תוכנית הבנייה החינמית:')
    : (en ? 'This link isn’t valid. Please sign up again on the site.' : 'הקישור לא תקין. אפשר להירשם שוב באתר.');
  const plan = r.ok && CONFIG.SITE_URL ? '<p><a href="' + esc_(site + (en ? 'en/' : '') + 'plan.html') + '">' + esc_(en ? 'Open the plan' : 'לתוכנית הבנייה') + '</a></p>' : '';
  return HtmlService.createHtmlOutput('<div dir="' + (en ? 'ltr' : 'rtl') + '" style="font-family:Arial,sans-serif;font-size:18px;padding:40px;max-width:560px;margin:auto">' +
    '<p>' + esc_(t) + '</p>' + plan + '<p><a href="' + esc_(CONFIG.SITE_URL || '#') + '">' + esc_(CONFIG.BUSINESS_NAME) + '</a></p></div>').setTitle(CONFIG.BUSINESS_NAME);
}

/* ======================= המלצות מהאתר ======================= */
// לשונית "המלצות": כל המלצה נכנסת עם "לפרסם" = לא. רק "כן" מופיעה באתר (עמוד הבית).
const REVIEW_HEADERS = ['תאריך', 'שם', 'דירוג', 'המלצה', 'תמונה', 'לפרסם', 'שפה', 'הערות'];
const REVIEW_LIMITS = { NAME: 40, TEXT: 600, MIN_TEXT: 10, PHOTO_MB: 6, SHOW: 12 };
function saveReview_(p) {
  const name = clean_(p.name).slice(0, REVIEW_LIMITS.NAME), text = clean_(p.text), stars = Number(p.stars);
  if (!name) return { ok: false, field: 'name' };
  if (nameProblem_(name)) return { ok: false, field: 'name', reason: nameProblem_(name) };
  if (!rateOk_('rev_all', LIMITS.REVIEWS_PER_6H, 21600)) return { ok: false, limit: true };
  if (!(stars >= 1 && stars <= 5 && Math.round(stars) === stars)) return { ok: false, field: 'stars' };
  if (text.length < REVIEW_LIMITS.MIN_TEXT || text.length > REVIEW_LIMITS.TEXT) return { ok: false, field: 'text' };
  if (p.consent !== 'yes') return { ok: false, field: 'consent' };
  let photoUrl = '', note = '';
  const m = String(p.photo || '').match(/^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+\/=]+)$/);
  if (m) {
    try {
      const bytes = Utilities.base64Decode(m[2]);
      if (bytes.length > REVIEW_LIMITS.PHOTO_MB * 1048576) note = 'התמונה גדולה מדי ולא נשמרה';
      else {
        const f = reviewsFolder_().createFile(Utilities.newBlob(bytes, m[1], fmtDate_(new Date()).replace(/\//g, '-') + ' ' + name + (m[1] === 'image/png' ? '.png' : '.jpg')));
        photoUrl = f.getUrl();   // פרטית עד שמסמנים "לפרסם" = כן (reviewSharing_)
      }
    } catch (e) { console.error(e); note = 'שמירת התמונה נכשלה: ' + (e.message || e); }
  } else if (p.photo) note = 'התמונה לא בפורמט JPG/PNG ולא נשמרה';
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.REVIEWS) || getOrCreate_(SpreadsheetApp.getActive(), SHEETS.REVIEWS, REVIEW_HEADERS);
  const safe = function (v) { return /^[=+\-@]/.test(v) ? "'" + v : v; };
  sh.appendRow([new Date(), safe(name), stars, safe(text), photoUrl, 'לא', p.language === 'en' ? 'en' : 'he', note]);
  try {
    const url = SpreadsheetApp.getActive().getUrl() + '#gid=' + sh.getSheetId();
    MailApp.sendEmail({ to: owner_(), subject: 'המלצה חדשה מהאתר ממתינה לאישור: ' + '★'.repeat(stars) + ' ' + name,
      htmlBody: '<div dir="rtl" style="font-family:Arial,sans-serif"><p><b>' + esc_(name) + '</b> · ' + '★'.repeat(stars) + '☆'.repeat(5 - stars) + '</p><p>' + esc_(text) + '</p>' +
        (photoUrl ? '<p><a href="' + esc_(photoUrl) + '">התמונה</a></p>' : '') + (note ? '<p>⚠ ' + esc_(note) + '</p>' : '') +
        '<p>כדי שתופיע באתר: בלשונית <a href="' + url + '">המלצות</a> לשנות את "לפרסם" ל-<b>כן</b>.</p></div>' });
  } catch (e) { console.error(e); }
  return { ok: true };
}
/** "לפרסם" = כן → התמונה משותפת בקישור (כדי שהאתר יציג אותה). לא / ריק → פרטית שוב. */
function reviewSharing_(sh, row) {
  const H = REVIEW_HEADERS, r = sh.getRange(row, 1, 1, H.length).getValues()[0];
  const id = (String(r[H.indexOf('תמונה')] || '').match(/[-\w]{25,}/) || [])[0];
  if (!id) return false;
  const on = String(r[H.indexOf('לפרסם')]).trim() === 'כן';
  const f = DriveApp.getFileById(id);
  f.setSharing(on ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE, on ? DriveApp.Permission.VIEW : DriveApp.Permission.NONE);
  return true;
}
/** גיבוי יומי: כל השורות בלשונית "המלצות" לפי "לפרסם". */
function syncReviewSharing_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.REVIEWS);
  if (!sh || sh.getLastRow() < 2) return;
  for (let row = 2; row <= sh.getLastRow(); row++) { try { reviewSharing_(sh, row); } catch (e) { console.error(e); } }
}
/** תיקיית "המלצות" ליד תיקיית "תמונות מהסדנה" (או בתיקיית העסק). */
function reviewsFolder_() {
  let parent = null;
  try { const r = photosRoot_(); const ps = r && r.getParents(); parent = ps && ps.hasNext() ? ps.next() : null; } catch (e) { console.error(e); }
  if (!parent) parent = getFolder_();
  const it = parent.getFoldersByName('המלצות');
  return it.hasNext() ? it.next() : parent.createFolder('המלצות');
}
/** המלצות לאתר: רק "לפרסם" = כן, החדשות קודם, עד REVIEW_LIMITS.SHOW. */
function publicReviews_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.REVIEWS);
  if (!sh || sh.getLastRow() < 2) return [];
  const H = REVIEW_HEADERS, rows = sh.getRange(2, 1, sh.getLastRow() - 1, H.length).getValues();
  const g = function (r, h) { return r[H.indexOf(h)]; };
  return rows.filter(function (r) { return String(g(r, 'לפרסם')).trim() === 'כן' && Number(g(r, 'דירוג')) >= 1 && String(g(r, 'המלצה')).trim(); })
    .map(function (r) {
      const d = g(r, 'תאריך') instanceof Date ? g(r, 'תאריך') : null;
      const id = (String(g(r, 'תמונה') || '').match(/[-\w]{25,}/) || [])[0];
      return { name: String(g(r, 'שם')).replace(/^'/, '').trim(), stars: Math.max(1, Math.min(5, Math.round(Number(g(r, 'דירוג'))))),
        text: String(g(r, 'המלצה')).replace(/^'/, '').trim(), photo: id ? 'https://lh3.googleusercontent.com/d/' + id + '=w800' : '',
        date: d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM') : '', t: d ? d.getTime() : 0 };
    })
    .sort(function (a, b) { return b.t - a.t; }).slice(0, REVIEW_LIMITS.SHOW)
    .map(function (x) { delete x.t; return x; });
}

/* ======================= הגנה על הטפסים (בדיקת אבטחה 28/12/2026) ======================= */
const LIMITS = {
  ORDERS_PER_PHONE_HOUR: 3, ORDERS_PER_EMAIL_HOUR: 3, ORDERS_PER_HOUR: 20,   // הזמנות
  REVIEWS_PER_6H: 10,                                                        // המלצות (לכל האתר)
  NEWS_PER_EMAIL_6H: 3, NEWS_PER_HOUR: 30,                                   // ניוזלטר
  STATUS_PER_HOUR: 10,                                                       // בדיקת סטטוס, לכל טלפון
  COUPON_FAILS_PER_HOUR: 30,                                                 // קודי קופון שגויים, לכל האתר
  NAME_MAX: 40
};
const COUPON_COUNT_FROM = new Date(2026, 11, 28);    // מכאן "נוצלו" נספר בתשלום ולא בהזמנה
/** מונה בחלון זמן (CacheService). add = כמה להוסיף. מחזיר את הערך אחרי ההוספה. */
function rateCount_(key, add, seconds) {
  const c = CacheService.getScriptCache(), k = 'rl_' + String(key).slice(0, 200);
  const n = (parseInt(c.get(k), 10) || 0) + (add || 0);
  if (add) c.put(k, String(n), seconds);
  return n;
}
/** true = עוד מותר (וסופר את הניסיון הזה). */
function rateOk_(key, max, seconds) { return rateCount_(key, 1, seconds) <= max; }
/** שם (מופיע בהודעות וואטסאפ ובמיילים ללקוח): '' תקין, 'long' ארוך מדי, 'link' יש בו קישור. */
function nameProblem_(name) {
  name = String(name || '').trim();
  if (name.length > LIMITS.NAME_MAX) return 'long';
  if (/(https?:|www\.|:\/\/|@|\b[a-z0-9-]+\.(com|net|org|info|biz|io|co|il|ly|me|xyz|top|site|online|link|app|ru|cn)\b)/i.test(name)) return 'link';
  return '';
}
/** Cloudflare Turnstile: כשיש Script Property בשם TURNSTILE_SECRET, כל טופס חייב אסימון תקין. בלי → לא נבדק. */
function captchaOk_(p) {
  let secret = '';
  try { secret = String(PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET') || '').trim(); } catch (e) { return true; }
  if (!secret) return true;
  const token = String(p['cf-turnstile-response'] || '').trim();
  if (!token) return false;
  try {
    const r = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'post', payload: { secret: secret, response: token }, muteHttpExceptions: true });
    return r.getResponseCode() === 200 && JSON.parse(r.getContentText()).success === true;
  } catch (e) { console.error(e); return true; }   // Cloudflare לא זמין: לא חוסמים לקוחות אמיתיים (ההגבלות עדיין פועלות)
}

/** הזמנות קודמות של אותו טלפון → 'לקוח חוזר: …' או ''. rows = שורות הלשונית (לפני ההזמנה החדשה), skip = מספרים שלא לספור. */
function previousOrders(rows, phone, skip) {
  const key = phoneKey_(phone);
  if (!key) return [];
  skip = skip || [];
  return rows.filter(function (r) {
    const id = orderCell_(r, 'מספר הזמנה');
    return id && skip.indexOf(id) === -1 && orderCell_(r, 'סטטוס') !== CONFIG.CANCELLED_STATUS && phoneKey_(orderCell_(r, 'טלפון').replace(/^'/, '')) === key;
  }).map(function (r) { return orderCell_(r, 'מספר הזמנה'); });
}
function returningText(ids) {
  if (!ids.length) return '';
  return ids.length === 1 ? 'לקוח חוזר: הזמנה קודמת ' + ids[0] : 'לקוח חוזר: ' + ids.length + ' הזמנות קודמות (' + ids.slice(-5).join(', ') + (ids.length > 5 ? ', …' : '') + ')';
}
function returningCustomer_(rows, phone, skip) {
  let ids = previousOrders(rows, phone, skip);
  try { ids = (archivedOrdersOf_(phone) || []).filter(function (x) { return ids.indexOf(x) === -1; }).concat(ids); } catch (e) { console.error(e); }
  return returningText(ids);
}
/** ארכיון: טלפון → מספרי הזמנות (נשמר ב-Script Properties בכל העברה לארכיון, בלי הזמנות שבוטלו). */
const ARCHIVED_PHONES_KEY = 'archivedPhones';
function archivedPhones_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ARCHIVED_PHONES_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function archivedOrdersOf_(phone) { const key = phoneKey_(phone); return key ? (archivedPhones_()[key] || []) : []; }
function rememberArchivedPhones_(rows) {
  const map = archivedPhones_();
  rows.forEach(function (r) {
    const key = phoneKey_(orderCell_(r, 'טלפון').replace(/^'/, '')), id = orderCell_(r, 'מספר הזמנה');
    if (!key || !id || orderCell_(r, 'סטטוס') === CONFIG.CANCELLED_STATUS) return;
    map[key] = map[key] || [];
    if (map[key].indexOf(id) === -1) map[key].push(id);
  });
  PropertiesService.getScriptProperties().setProperty(ARCHIVED_PHONES_KEY, JSON.stringify(map));
}

/** פעם אחת (setup): הזמנות שכבר הועברו לארכיון לפני שהתחלנו לזכור טלפונים נקראות מגיליונות הארכיון. */
function backfillArchivedPhones_() {
  if (PropertiesService.getScriptProperties().getProperty(ARCHIVED_PHONES_KEY) !== null) return 0;
  const archive = archiveFolder_(), list = [];
  [archive, archiveFilesFolder_(archive)].forEach(function (d) { const it = d.getFiles(); while (it.hasNext()) list.push(it.next()); });
  let n = 0;
  const all = [];
  list.forEach(function (f) {
    if (f.getMimeType() !== MimeType.GOOGLE_SHEETS) return;
    try {
      const tab = SpreadsheetApp.openById(f.getId()).getSheetByName(SHEETS.ORDERS);
      if (!tab || tab.getLastRow() < 2) return;
      const head = tab.getRange(1, 1, 1, tab.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
      tab.getRange(2, 1, tab.getLastRow() - 1, head.length).getValues().forEach(function (v) {
        const r = []; ORDER_HEADERS.forEach(function (h, i) { const j = head.indexOf(h); r[i] = j < 0 ? '' : v[j]; }); all.push(r); n++;
      });
    } catch (e) { console.error(e); }
  });
  rememberArchivedPhones_(all);
  return n;
}

function notifyNewOrder_(id, p, row, warnings, info, folderUrl) {
  const url = SpreadsheetApp.getActive().getUrl() + '#gid=' + SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS).getSheetId() + '&range=A' + row;
  const wa = waUrl_(p.phone, p.name, id, p.product, p.language);
  const lines = [
    ['מוצר', withQty_(p.product, orderQty_(p.quantity))], ['כמות', orderQty_(p.quantity) > 1 ? orderQty_(p.quantity) + ' יחידות' : ''], ['שם', p.name], ['טלפון', p.phone], ['אימייל', p.email], ['עיר', p.city],
    ['מידות', [p.length, p.width, p.height].filter(String).join(' × ')], ['מחיר', p.subtotal ? '₪' + p.subtotal + (orderQty_(p.quantity) > 1 ? ' ליחידה' : '') : ''],
    ['אופן קבלה', clean_(p.delivery) === 'pickup' ? 'איסוף עצמי' : 'משלוח'], ['משלוח', p.shipping_name],
    ['הרכבה', clean_(p.assembly) === 'yes' ? 'כן' + (p.assembly_price ? ' (₪' + p.assembly_price + ')' : '') : 'לא'],
    ['גימור', clean_(p.finish_name) ? clean_(p.finish_name) + (clean_(p.layers) === '2' ? ' · 2 שכבות' : '') + (num_(p.finish_extra) ? ' (+₪' + p.finish_extra + ')' : '') : ''],
    ['קופון', p.coupon], ['הערות', p.message]
  ].filter(function (l) { return clean_(l[1]); });
  const html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px">' +
    '<h2 style="margin:0 0 12px">הזמנה חדשה ' + esc_(id) + '</h2>' +
    (warnings && warnings.length ? '<div style="margin:0 0 12px;padding:10px 14px;background:#FFF4CC;color:#5C4400;border:1px solid #E8C95A;border-radius:6px"><b>לבדוק:</b><ul style="margin:6px 0 0;padding-inline-start:20px">' +
      warnings.map(function (w) { return '<li>' + esc_(w) + '</li>'; }).join('') + '</ul></div>' : '') +
    (info && info.length ? '<p style="margin:0 0 12px;padding:8px 12px;background:#E3F0FB;color:#123E7A;border-radius:6px">' + info.map(esc_).join('<br>') + '</p>' : '') +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    lines.map(function (l) { return '<tr><td style="color:#666">' + esc_(l[0]) + '</td><td><b>' + esc_(l[1]) + '</b>' +
      (l[0] === 'טלפון' && wa ? ' · <a href="' + esc_(wa) + '">וואטסאפ</a>' : '') + '</td></tr>'; }).join('') +
    '</table><p><a href="' + url + '">פתיחת ההזמנה בגיליון</a>' +
    (folderUrl ? ' · <a href="' + esc_(folderUrl) + '">📷 תיקיית התמונות מהסדנה</a>' : '') + '</p></div>';
  const opts = { htmlBody: html, name: CONFIG.BUSINESS_NAME };
  if (clean_(p.email)) opts.replyTo = clean_(p.email);
  MailApp.sendEmail(owner_(), (warnings && warnings.length ? '⚠️ ' : '') + 'הזמנה חדשה ' + id + ' — ' + withQty_(clean_(p.product), orderQty_(p.quantity)), 'הזמנה חדשה ' + id, opts);
}

/* ======================= סטטוס "שולם" → דף עבודה ======================= */
function onStatusEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() === SHEETS.PRODUCTS) { clearProductsCache_(); return; }
  if (sh.getName() === SHEETS.REVIEWS) {      // "לפרסם" שונה → שיתוף התמונה בהתאם
    const pc = REVIEW_HEADERS.indexOf('לפרסם') + 1, c1 = e.range.getColumn(), r1 = e.range.getRow();
    const c2 = e.range.getLastColumn ? e.range.getLastColumn() : c1, r2 = e.range.getLastRow ? e.range.getLastRow() : r1;
    if (c1 <= pc && c2 >= pc) for (let r = Math.max(2, r1); r <= r2; r++) { try { reviewSharing_(sh, r); } catch (err) { console.error(err); } }
    return;
  }
  if (sh.getName() !== SHEETS.ORDERS) return;
  if (multiRowEdit_(sh, e.range)) return;
  if (e.range.getRow() < 2) return;
  if (e.range.getColumn() === COL['הערות פנימיות']) { try { dateNewNote_(e.range, e.oldValue, e.value); } catch (err) { console.error(err); } return; }
  if (e.range.getColumn() === COL['תאריך אספקה']) { try { fixDueCell_(e.range); queueDueEmail_(sh, e.range.getRow()); } catch (err) { console.error(err); } }
  if (e.range.getColumn() === COL['תאריך אספקה'] || e.range.getColumn() === COL['אופן קבלה'] || e.range.getColumn() === COL['הוחזר']) { try { refreshOrderRow_(sh, e.range.getRow()); } catch (err) { console.error(err); } return; }
  if (e.range.getColumn() !== COL['סטטוס']) return;
  const row = e.range.getRow(), value = String(e.value || ''), old = e.oldValue === undefined || e.oldValue === null ? '' : String(e.oldValue);
  // סטטוס שחזר לשלב קודם (למשל נמסר → בייצור, כנראה לחיצה בטעות): בלי מיילים ללקוח, והצעה לבטל את השינוי
  if (statusWentBack(old, value)) { try { refreshOrderRow_(sh, row); } catch (err) { console.error(err); } backwardsWarning_(sh, row, old, value); return; }
  try {
    stampStatusDate_(sh, row, value, e.oldValue);
    if (value === CONFIG.PAID_STATUS) {
      try { countCouponUse_(row); } catch (err) { console.error(err); }
      // תאריך שהוקלד לפני התשלום → נשלח ללקוח עכשיו (כעבור ~5 דקות). תאריך משוער שנכתב לבד → לא נשלח.
      const hadDue = String(sh.getRange(row, COL['תאריך אספקה']).getValue() || '').trim() !== '';
      fillDueDate_(sh, row);
      if (hadDue) queueDueEmail_(sh, row);
    }
    refreshOrderRow_(sh, row);
  } catch (err) { console.error(err); }
  if (value === CONFIG.APPROVED_STATUS || value === CONFIG.PAID_STATUS) { try { releaseStockPiece_(row); } catch (err) { console.error(err); } }
  if (String(e.value) === CONFIG.READY_STATUS) { readyEmail_(row, false); return; }
  if (String(e.value) === CONFIG.APPROVED_STATUS) { approveOrder_(row); return; }
  if (String(e.value) === CONFIG.CANCELLED_STATUS) { releaseCoupon_(row); try { cancelEmail_(row, false); } catch (err) { console.error(err); } return; }
  if (value === 'נמסר') { try { queueThanks_(sh, row); } catch (err) { console.error(err); } }
  if (String(e.value) === CONFIG.PRODUCTION_STATUS) {
    let byWa = false;
    try { byWa = waProduction_(readOrder_(row)); } catch (err) { console.error(err); }
    if (!byWa) productionUpdate_(row, false);   // ערוץ "וואטסאפ" שנשלח = בלי מייל התמונות
    return;
  }
  if (String(e.value) !== CONFIG.PAID_STATUS) return;
  if (hasWorkplan_(sh, row)) return;       // כבר נוצר
  createWorkOrder_(row);
}

/** עריכה של כמה שורות בבת אחת (גרירה, הדבקה, מחיקה) שכוללת סטטוס / תאריך אספקה / אופן קבלה:
 *  לכל שורה: תאריך השלב (רק אם התא ריק, כי הסטטוס הקודם לא ידוע) + דחיפות. מיילים ללקוח לא נשלחים מעריכה מרובה.
 *  מחזיר true אם טיפל (כמה שורות או כמה עמודות), false = עריכה של תא אחד (הטיפול הרגיל). */
function multiRowEdit_(sh, range) {
  const r1 = range.getRow(), c1 = range.getColumn();
  const nr = range.getNumRows ? range.getNumRows() : 1, nc = range.getNumColumns ? range.getNumColumns() : 1;
  if (nr <= 1 && nc <= 1) return false;
  const inRange = function (h) { return COL[h] >= c1 && COL[h] < c1 + nc; };
  const statusIn = inRange('סטטוס');
  if (!statusIn && !inRange('תאריך אספקה') && !inRange('אופן קבלה') && !inRange('הוחזר')) return true;
  let pending = false;
  for (let row = Math.max(2, r1); row < r1 + nr; row++) {
    try {
      if (statusIn) {
        const st = String(sh.getRange(row, COL['סטטוס']).getValue() || '').trim(), h = STATUS_DATE_COL[st];
        if (h && !sh.getRange(row, COL[h]).getValue()) sh.getRange(row, COL[h]).setValue(new Date());
        // כמו בשינוי של שורה אחת (בלי מיילים ללקוח): "בוטל" מחזיר את הקופון, "שולם" בלי דף עבודה → דף עבודה ברקע.
        if (st === CONFIG.CANCELLED_STATUS) releaseCoupon_(row);
        if (st === CONFIG.PAID_STATUS) { fillDueDate_(sh, row); countCouponUse_(row); }
        if (st === 'נמסר') queueThanks_(sh, row);
        if (st === CONFIG.APPROVED_STATUS || st === CONFIG.PAID_STATUS) releaseStockPiece_(row);
        if (st === CONFIG.PAID_STATUS && String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim() && !hasWorkplan_(sh, row)) {
          sh.getRange(row, COL['דף עבודה']).setValue(WORKPLAN_PENDING); pending = true;
        }
      }
      refreshOrderRow_(sh, row);
    } catch (err) { console.error(err); }
  }
  if (pending) { try { scheduleWorkplans_(); } catch (err) { console.error(err); } }
  return true;
}

function workOrderForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getActiveRange().getRow();
  if (sh.getName() !== SHEETS.ORDERS || row < 2) return safeAlert_('בחרו שורה של הזמנה בגיליון "' + SHEETS.ORDERS + '".');
  const link = createWorkOrder_(row);
  safeAlert_('דף העבודה נוצר:\n' + link);
}

function previewCutsForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getActiveRange().getRow();
  if (sh.getName() !== SHEETS.ORDERS || row < 2) return safeAlert_('בחרו שורה של הזמנה.');
  const o = readOrder_(row), product = getProduct_(o.productId) || {};
  const tpl = templateFor_(o.productId, product.plan);
  const wp = workplanData(tpl.rows, o.L * 10, o.W * 10, o.H * 10, o.wood || product.wood, o.finish, o.layers), r = wp.cuts;
  if (!r.parts.length && !r.hardware.length) return safeAlert_('אין תבנית חיתוך למזהה המוצר "' + o.productId + '".');
  safeAlert_((tpl.source === 'default' ? '(תבנית מוכנה מראש)\n' : '') +
    r.parts.map(function (p) { return p.qty + ' × ' + p.name + ': ' + p.length + ' × ' + p.width + ' × ' + p.thickness + ' מ"מ'; }).join('\n') +
    (wp.buy.boards.length ? '\n\nקרשים לקנייה:\n' + wp.buy.boards.map(function (g) { return g.count + ' × ' + g.thickness + '×' + g.width + ' ' + g.material; }).join('\n') : '') +
    (wp.buy.panels.length ? '\nפלטות: ' + wp.buy.panelArea + ' מ"ר' : '') +
    (wp.finish ? '\nגימור: ' + wp.finish.total + ' ליטר (' + wp.finish.buy + ')' : '') +
    (r.errors.length ? '\n\nשגיאות:\n' + r.errors.join('\n') : ''));
}

/* ======================= סיכום הזמנות ======================= */
// סטטוסים שנחשבים "שולם" (הכנסה) ו"פתוח" (עוד לא שולם). "בוטל" לא נספר בסכומים.
const PAID_STATUSES = ['שולם', 'בייצור', 'מוכן למשלוח', 'נמסר', 'נסגר'];
const OPEN_STATUSES = ['חדש', 'בבירור', 'אושר', 'ממתין לתשלום'];

/** חישוב הסיכום מתוך שורות ההזמנות (בלי גישה לגיליון — נבדק בטסטים). */
function summarizeOrders(rows) {
  const g = function (r, h) { return r[COL[h] - 1]; };
  const n = function (v) { const x = parseFloat(String(v === undefined || v === null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
  const out = { count: 0, cancelled: 0, paidCount: 0, openCount: 0, paid: 0, open: 0, discounts: 0, shipping: 0, noDate: 0, refunds: 0, refundSum: 0, byStatus: {}, byProduct: {}, byMonth: {} };
  rows.forEach(function (r) {
    if (!String(g(r, 'מספר הזמנה') || '').trim() && !String(g(r, 'שם') || '').trim()) return; // שורה ריקה
    out.count++;
    const status = String(g(r, 'סטטוס') || 'חדש').trim() || 'חדש';
    out.byStatus[status] = (out.byStatus[status] || 0) + 1;
    if (status === CONFIG.CANCELLED_STATUS) { out.cancelled++; const rf = refundDue(r); if (rf !== null) { out.refunds++; out.refundSum += rf; } return; }
    if (NEEDS_DUE_STATUSES.indexOf(status) !== -1 && !toDate_(g(r, 'תאריך אספקה')) && !String(g(r, 'תאריך אספקה') || '').trim()) out.noDate++;
    const price = n(g(r, 'מחיר (₪)')), ship = n(g(r, 'דמי משלוח (₪)')), asm = n(g(r, 'מחיר הרכבה (₪)')) + n(g(r, 'תוספת גימור (₪)'));
    const total = String(g(r, 'סה"כ לתשלום (₪)')).trim() !== '' ? n(g(r, 'סה"כ לתשלום (₪)')) : price + ship + asm;
    const disc = Math.max(0, Math.round((price + ship + asm - total) * 100) / 100);
    const product = String(g(r, 'מוצר') || g(r, 'מזהה מוצר') || 'ללא שם').trim();
    const p = out.byProduct[product] || (out.byProduct[product] = { count: 0, units: 0, total: 0 });
    p.count++; p.units += orderQtyOf_(r); p.total += total;
    const d = g(r, 'תאריך');
    const dt = d instanceof Date ? d : new Date(String(d || ''));
    const month = isNaN(dt) ? 'ללא תאריך' : dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2);
    const m = out.byMonth[month] || (out.byMonth[month] = { count: 0, total: 0 });
    m.count++; m.total += total;
    out.shipping += ship; out.discounts += disc;
    if (PAID_STATUSES.indexOf(status) !== -1) { out.paidCount++; out.paid += total; }
    else { out.openCount++; out.open += total; }
  });
  return out;
}

/** תפריט שורש ← "סיכום כל ההזמנות": ממלא את הלשונית "סיכום הזמנות" ומציג תקציר. */
function showOrdersSummary() {
  const ss = SpreadsheetApp.getActive(), orders = ss.getSheetByName(SHEETS.ORDERS);
  if (!orders || orders.getLastRow() < 2) return safeAlert_('אין עדיין הזמנות בגיליון "' + SHEETS.ORDERS + '".');
  const s = summarizeOrders(orders.getRange(2, 1, orders.getLastRow() - 1, ORDER_HEADERS.length).getValues());
  const money = function (x) { return '₪' + Math.round(x).toLocaleString('he-IL'); };
  const rows = [['סיכום הזמנות', ''], ['עודכן', fmtDate_(new Date())], ['', ''],
    ['סה"כ הזמנות', s.count], ['שולמו (שולם ומעבר לו)', s.paidCount], ['פתוחות (עוד לא שולמו)', s.openCount], ['בוטלו', s.cancelled],
    ['📅 שולמו בלי תאריך אספקה (לקבוע)', s.noDate], ['💸 בוטלו אחרי תשלום, להחזיר', s.refunds ? s.refunds + ' · ' + money(s.refundSum) : 0], ['', ''],
    ['הכנסות משולמות', money(s.paid)], ['סכום בהזמנות פתוחות', money(s.open)], ['סה"כ הנחות קופונים', money(s.discounts)], ['סה"כ דמי משלוח', money(s.shipping)], ['', ''],
    ['לפי סטטוס', 'הזמנות']];
  STATUSES.concat(Object.keys(s.byStatus).filter(function (k) { return STATUSES.indexOf(k) === -1; }))
    .forEach(function (k) { if (s.byStatus[k]) rows.push([k, s.byStatus[k]]); });
  rows.push(['', ''], ['לפי מוצר (בלי בוטלו)', 'הזמנות · יחידות · סכום']);
  Object.keys(s.byProduct).sort(function (a, b) { return s.byProduct[b].total - s.byProduct[a].total; })
    .forEach(function (k) { rows.push([k, s.byProduct[k].count + ' · ' + s.byProduct[k].units + ' יח׳ · ' + money(s.byProduct[k].total)]); });
  rows.push(['', ''], ['לפי חודש (בלי בוטלו)', 'הזמנות · סכום']);
  Object.keys(s.byMonth).sort().forEach(function (k) { rows.push([k, s.byMonth[k].count + ' · ' + money(s.byMonth[k].total)]); });
  let sh = ss.getSheetByName(SHEETS.SUMMARY);
  if (!sh) sh = ss.insertSheet(SHEETS.SUMMARY);
  sh.clear(); sh.setRightToLeft(true);
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1).setFontWeight('bold');
  [4, 11, 16].forEach(function (r) { sh.getRange(r, 1, 1, 2).setFontWeight('bold'); });
  sh.setColumnWidth(1, 240); sh.setColumnWidth(2, 200);
  ss.setActiveSheet(sh);
  safeAlert_('סה"כ ' + s.count + ' הזמנות (' + s.cancelled + ' בוטלו).\nהכנסות משולמות: ' + money(s.paid) + ' (' + s.paidCount + ' הזמנות)\nפתוחות: ' + money(s.open) + ' (' + s.openCount + ' הזמנות)' +
    (s.noDate ? '\n📅 לקבוע תאריך אספקה: ' + s.noDate : '') + (s.refunds ? '\n💸 להחזיר: ' + money(s.refundSum) + ' (' + s.refunds + ')' : '') + '\n\nהפירוט המלא בלשונית "' + SHEETS.SUMMARY + '".');
}

/* ======================= ייצוא הזמנות ל-PDF עם מסננים ======================= */
// קבוצות סטטוס במסנן: "פתוחות" (עוד לא שולמו), "שולמו" (שולם ומעבר לו), "בעבודה" (שולם / בייצור / מוכן למשלוח, עוד לא נמסר).
const STATUS_GROUPS = { 'פתוחות': OPEN_STATUSES, 'שולמו': PAID_STATUSES, 'בעבודה': ['שולם', 'בייצור', 'מוכן למשלוח'] };

/** ערך עמודה מנוקה (טקסט) בשורת הזמנה. */
function orderCell_(r, h) { const v = r[COL[h] - 1]; return String(v === undefined || v === null ? '' : v).trim(); }

/**
 * שורות הזמנה לפי מסננים (נבדק בטסטים). f = {
 *   from, to: YYYY-MM-DD (כולל שני הימים; ריק = בלי גבול; שורות בלי תאריך נכללות רק כשאין גבול תאריכים),
 *   includeCancelled, status: '' | 'פתוחות' | 'שולמו' | 'בעבודה' | שם סטטוס, product: '' | שם מוצר,
 *   delivery: '' | 'משלוח' | 'איסוף עצמי', zone: '' | אזור משלוח, finish: '' | גימור, coupon: '' | 'עם' | 'בלי' | קוד }
 * ממוין לפי תאריך.
 */
function filterOrders(rows, f) {
  f = f || {};
  const day = function (str, end) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3], end ? 23 : 0, end ? 59 : 0, end ? 59 : 0, end ? 999 : 0) : null; };
  const a = day(f.from, false), b = day(f.to, true);
  if (a && b && a > b) throw new Error('תאריך ההתחלה מאוחר מתאריך הסיום.');
  const status = String(f.status || '').trim(), group = STATUS_GROUPS[status];
  const eq = function (x, y) { return x.toLowerCase() === String(y || '').trim().toLowerCase(); };
  const time = function (r) { const d = r[COL['תאריך'] - 1]; const dt = d instanceof Date ? d : new Date(String(d || '')); return isNaN(dt) ? null : dt; };
  return rows.filter(function (r) {
    if (!orderCell_(r, 'מספר הזמנה')) return false;
    const st = orderCell_(r, 'סטטוס') || 'חדש';
    if (st === CONFIG.CANCELLED_STATUS && !f.includeCancelled && status !== CONFIG.CANCELLED_STATUS) return false;
    if (status && (group ? group.indexOf(st) === -1 : st !== status)) return false;
    if (f.product && !eq(orderCell_(r, 'מוצר') || orderCell_(r, 'מזהה מוצר'), f.product)) return false;
    if (f.delivery && (orderCell_(r, 'אופן קבלה') || 'משלוח') !== f.delivery) return false;
    if (f.zone && !eq(orderCell_(r, 'אזור משלוח'), f.zone)) return false;
    if (f.finish && !eq(orderCell_(r, 'גימור'), f.finish)) return false;
    const cp = orderCell_(r, 'קופון');
    if (f.coupon === 'עם' && !cp) return false;
    if (f.coupon === 'בלי' && cp) return false;
    if (f.coupon && f.coupon !== 'עם' && f.coupon !== 'בלי' && !eq(cp, f.coupon)) return false;
    if (a || b) { const dt = time(r); if (!dt || (a && dt < a) || (b && dt > b)) return false; }
    return true;
  }).sort(function (x, y) { return (time(x) || 0) - (time(y) || 0); });
}

/** תאימות לאחור: טווח תאריכים בלבד (שני התאריכים חובה). */
function filterOrdersByDate(rows, from, to, includeCancelled) {
  if (!from || !to) throw new Error('יש לבחור תאריך התחלה ותאריך סיום.');
  return filterOrders(rows, { from: from, to: to, includeCancelled: includeCancelled });
}

/** הערכים שקיימים בהזמנות (לרשימות הבחירה בחלון הייצוא). */
function orderFilterChoices_(rows) {
  const uniq = function (h) { const seen = {}; rows.forEach(function (r) { if (orderCell_(r, 'מספר הזמנה')) { const v = orderCell_(r, h); if (v) seen[v] = 1; } }); return Object.keys(seen).sort(); };
  const products = uniq('מוצר');
  try { // גם מוצרים מהלשונית "מוצרים" שעוד אין להם הזמנות
    const ps = SpreadsheetApp.getActive().getSheetByName(SHEETS.PRODUCTS);
    if (ps && ps.getLastRow() > 1) {
      const head = ps.getRange(1, 1, 1, ps.getLastColumn()).getValues()[0], c = head.indexOf('שם');
      if (c !== -1) ps.getRange(2, c + 1, ps.getLastRow() - 1, 1).getValues().forEach(function (v) { const x = String(v[0] || '').trim(); if (x && products.indexOf(x) === -1) products.push(x); });
    }
  } catch (e) { /* בלי לשונית מוצרים */ }
  return { products: products, zones: uniq('אזור משלוח'), finishes: uniq('גימור'), coupons: uniq('קופון') };
}

/** ספירת הזמנות לכל מוצר: { מוצר: { count, open, work, delivered, total } } (בלי בוטלו). */
function countOrdersByProduct(rows) {
  const out = {};
  rows.forEach(function (r) {
    if (!orderCell_(r, 'מספר הזמנה')) return;
    const st = orderCell_(r, 'סטטוס') || 'חדש';
    if (st === CONFIG.CANCELLED_STATUS) return;
    const k = orderCell_(r, 'מוצר') || orderCell_(r, 'מזהה מוצר') || 'ללא שם';
    const p = out[k] || (out[k] = { count: 0, units: 0, open: 0, work: 0, delivered: 0, openUnits: 0, workUnits: 0, deliveredUnits: 0, total: 0 });
    const q = orderQtyOf_(r);
    p.count++; p.units += q;
    if (OPEN_STATUSES.indexOf(st) !== -1) { p.open++; p.openUnits += q; }
    else if (STATUS_GROUPS['בעבודה'].indexOf(st) !== -1) { p.work++; p.workUnits += q; }
    else { p.delivered++; p.deliveredUnits += q; }
    p.total += orderTotal_(r);
  });
  return out;
}

/** כמות היחידות בשורת הזמנה (ריק / לא מספר = 1). */
function orderQtyOf_(r) { const q = Math.floor(Number(String(r[COL['כמות'] - 1] === undefined || r[COL['כמות'] - 1] === null ? '' : r[COL['כמות'] - 1]).replace(/[^\d.]/g, ''))); return q >= 1 ? q : 1; }
/** סה"כ של שורת הזמנה: העמודה "סה"כ לתשלום", ואם ריקה: מחיר + משלוח + הרכבה + גימור. */
function orderTotal_(r) {
  const n = function (v) { const x = parseFloat(String(v === undefined || v === null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
  const g = function (h) { return r[COL[h] - 1]; };
  return String(g('סה"כ לתשלום (₪)')).trim() !== '' ? n(g('סה"כ לתשלום (₪)'))
    : n(g('מחיר (₪)')) + n(g('דמי משלוח (₪)')) + n(g('מחיר הרכבה (₪)')) + n(g('תוספת גימור (₪)'));
}

/** שורה בטבלת ההזמנות בדוח ה-PDF: גם גימור (+ שכבות), אופן קבלה (+ אזור) והרכבה. */
const EXPORT_ORDER_HEADERS = ['מספר', 'תאריך', 'לקוח', 'מוצר', 'גימור', 'אופן קבלה', 'הרכבה', 'סטטוס', 'סה"כ'];
function exportOrderRow_(r, money) {
  const g = function (h) { return orderCell_(r, h); }, total = orderTotal_(r);
  const pickup = g('אופן קבלה') === 'איסוף עצמי';
  const finish = g('גימור') ? g('גימור') + (Number(g('שכבות גימור')) === 2 ? ' · 2 שכבות' : '') : '—';
  const delivery = pickup ? 'איסוף עצמי' : 'משלוח' + (g('אזור משלוח') ? ' · ' + g('אזור משלוח') : '');
  const assembly = g('הרכבה') === 'כן' ? 'כן' + (Number(num_(g('מחיר הרכבה (₪)'))) ? ' · ' + money(Number(num_(g('מחיר הרכבה (₪)')))) : '') : pickup ? '—' : 'לא';
  return [g('מספר הזמנה'), fmtDate_(r[COL['תאריך'] - 1]), g('שם'), withQty_(g('מוצר'), r[COL['כמות'] - 1]), finish, delivery, assembly, g('סטטוס') || 'חדש', total ? money(total) : 'לא נקבע'];
}

/** תיאור המסננים שנבחרו, לשורת הכותרת בדוח. */
function describeFilters_(f) {
  const fmt = function (str) { const p = String(str).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  const parts = [];
  if (f.from && f.to) parts.push(fmt(f.from) + ' – ' + fmt(f.to));
  else if (f.from) parts.push('מ-' + fmt(f.from));
  else if (f.to) parts.push('עד ' + fmt(f.to));
  else parts.push('כל התאריכים');
  if (f.status) parts.push('סטטוס: ' + f.status);
  if (f.product) parts.push('מוצר: ' + f.product);
  if (f.delivery) parts.push(f.delivery);
  if (f.zone) parts.push('אזור: ' + f.zone);
  if (f.finish) parts.push('גימור: ' + f.finish);
  if (f.coupon) parts.push(f.coupon === 'עם' ? 'עם קופון' : f.coupon === 'בלי' ? 'בלי קופון' : 'קופון: ' + f.coupon);
  if (f.includeCancelled) parts.push('כולל הזמנות שבוטלו');
  return parts.join(' · ');
}

/** תפריט שורש ← "ייצוא הזמנות ל-PDF (עם מסננים)": חלון עם תאריכים ומסננים. */
function showExportDialog() {
  const tz = Session.getScriptTimeZone(), now = new Date();
  const first = Utilities.formatDate(new Date(now.getFullYear(), now.getMonth(), 1), tz, 'yyyy-MM-dd');
  const today = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  const orders = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const all = orders && orders.getLastRow() > 1 ? orders.getRange(2, 1, orders.getLastRow() - 1, ORDER_HEADERS.length).getValues() : [];
  const ch = orderFilterChoices_(all);
  const esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  const sel = function (id, label, allText, opts) {
    return '<label for="' + id + '">' + label + '</label><select id="' + id + '"><option value="">' + allText + '</option>' +
      opts.map(function (o) { const v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '">' + esc(t) + '</option>'; }).join('') + '</select>';
  };
  const statusOpts = [['פתוחות', 'פתוחות (עוד לא שולמו)'], ['בעבודה', 'בעבודה (שולם, עוד לא נמסר)'], ['שולמו', 'שולמו (כולל נמסרו)']].concat(STATUSES);
  const html = '<!doctype html><html dir="rtl" lang="he"><head><base target="_top"><style>' +
    'body{font-family:Arial,sans-serif;font-size:14px;color:#14181D;margin:4px}label{display:block;margin:10px 0 4px;font-weight:bold}' +
    'input[type=date],select{font-size:14px;padding:6px;width:100%;box-sizing:border-box}.two{display:flex;gap:8px}.two>div{flex:1}.row{margin-top:12px}' +
    'button{margin-top:16px;padding:10px 16px;font-size:14px;font-weight:bold;background:#1E6B3A;color:#fff;border:0;border-radius:8px;cursor:pointer}' +
    'button[disabled]{background:#888;cursor:wait}#msg{margin-top:14px;line-height:1.5}#msg a{color:#0B57D0;font-weight:bold}.err{color:#9B1C12}.hint{color:#555;font-size:12px}</style></head><body>' +
    '<div class="two"><div><label for="from">מתאריך</label><input type="date" id="from" value="' + first + '"></div>' +
    '<div><label for="to">עד תאריך (כולל)</label><input type="date" id="to" value="' + today + '"></div></div>' +
    '<div class="hint">תאריך ריק = בלי הגבלה</div>' +
    sel('product', 'מוצר', 'כל המוצרים', ch.products) +
    sel('status', 'סטטוס', 'כל הסטטוסים (בלי בוטלו)', statusOpts) +
    '<div class="two"><div>' + sel('delivery', 'אופן קבלה', 'הכל', ['משלוח', 'איסוף עצמי']) + '</div>' +
    '<div>' + sel('zone', 'אזור משלוח', 'כל האזורים', ch.zones) + '</div></div>' +
    '<div class="two"><div>' + sel('finish', 'גימור', 'כל הגימורים', ch.finishes) + '</div>' +
    '<div>' + sel('coupon', 'קופון', 'הכל', [['עם', 'עם קופון'], ['בלי', 'בלי קופון']].concat(ch.coupons)) + '</div></div>' +
    '<div class="row"><label style="display:inline;font-weight:normal"><input type="checkbox" id="cx"> לכלול הזמנות שבוטלו</label></div>' +
    '<button id="go" type="button">יצירת PDF</button><div id="msg" role="status"></div>' +
    '<script>var b=document.getElementById("go"),m=document.getElementById("msg"),v=function(i){return document.getElementById(i).value;};' +
    'b.onclick=function(){b.disabled=true;m.className="";m.textContent="יוצר את הקובץ…";' +
    'google.script.run.withSuccessHandler(function(r){b.disabled=false;' +
    'if(!r.count){m.textContent="אין הזמנות שמתאימות למסננים.";return;}' +
    'm.textContent="נוצר דוח עם "+r.count+" הזמנות. ";var a=document.createElement("a");a.href=r.url;a.target="_blank";a.textContent="פתיחת ה-PDF";m.appendChild(a);' +
    'var sm=document.createElement("small");sm.textContent=" (נשמר גם ב-Drive, בתיקייה "+r.folder+")";m.appendChild(document.createElement("br"));m.appendChild(sm);})' +
    '.withFailureHandler(function(e){b.disabled=false;m.className="err";m.textContent=e.message||String(e);})' +
    '.exportOrdersPdf({from:v("from"),to:v("to"),product:v("product"),status:v("status"),delivery:v("delivery"),zone:v("zone"),finish:v("finish"),coupon:v("coupon"),includeCancelled:document.getElementById("cx").checked});};</script></body></html>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(420).setHeight(560), 'ייצוא הזמנות ל-PDF');
}

/** יוצר PDF של ההזמנות לפי המסננים ומחזיר { count, url, folder }. */
function exportOrdersPdf(opts) {
  opts = opts || {};
  const ss = SpreadsheetApp.getActive(), orders = ss.getSheetByName(SHEETS.ORDERS);
  const all = orders && orders.getLastRow() > 1 ? orders.getRange(2, 1, orders.getLastRow() - 1, ORDER_HEADERS.length).getValues() : [];
  const rows = filterOrders(all, opts);
  const folder = reportsFolder_();
  if (!rows.length) return { count: 0, url: '', folder: '' };
  const desc = describeFilters_(opts);
  const name = 'דוח הזמנות ' + (opts.from || 'התחלה') + ' עד ' + (opts.to || 'היום') + (desc.indexOf(' · ') !== -1 ? ' (מסונן)' : '');
  const pdf = ordersPdf_(rows, 'דוח הזמנות', desc, folder, name);
  return { count: rows.length, url: pdf.getUrl(), folder: CONFIG.FOLDER_NAME + ' / ' + DRIVE_DIRS.REPORTS + ' / ' + folder.getName() };
}

/** PDF של רשימת הזמנות (סיכום, לפי מוצר, טבלת הזמנות), לרוחב. נשמר ב-folder בשם name.pdf; מחזיר את קובץ ה-PDF. */
function ordersPdf_(rows, title, desc, folder, name) {
  const s = summarizeOrders(rows);
  const money = function (x) { return '₪' + Math.round(x).toLocaleString('he-IL'); };
  const doc = DocumentApp.create(title + ' ' + desc);
  const body = doc.getBody();
  body.clear();
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(36).setMarginRight(36);
  if (body.setPageWidth) body.setPageWidth(842).setPageHeight(595);   // A4 לרוחב: 9 עמודות בטבלת ההזמנות
  const para = function (text, heading) { const p = body.appendParagraph(text); if (heading) p.setHeading(heading); return rtl_(p); };
  para(CONFIG.BUSINESS_NAME + ' — ' + title, DocumentApp.ParagraphHeading.TITLE);
  para(desc + ' · הופק ' + fmtDate_(new Date()));
  para('סיכום', DocumentApp.ParagraphHeading.HEADING2);
  table_(body, [
    ['הזמנות', String(s.count) + (s.cancelled ? ' (' + s.cancelled + ' בוטלו)' : '')],
    ['שולמו', s.paidCount + ' · ' + money(s.paid)],
    ['פתוחות (עוד לא שולמו)', s.openCount + ' · ' + money(s.open)],
    ['הנחות קופונים', money(s.discounts)],
    ['דמי משלוח', money(s.shipping)]
  ], false);
  const byP = countOrdersByProduct(rows), keys = Object.keys(byP).sort(function (x, y) { return byP[y].count - byP[x].count || (x < y ? -1 : 1); });
  if (keys.length) {
    para('לפי מוצר', DocumentApp.ParagraphHeading.HEADING2);
    table_(body, [['מוצר', 'הזמנות', 'פתוחות', 'בעבודה', 'נמסרו / נסגרו', 'סכום']].concat(keys.map(function (k) {
      const p = byP[k]; return [k, p.count, p.open, p.work, p.delivered, money(p.total)];
    })), true);
  }
  para('הזמנות', DocumentApp.ParagraphHeading.HEADING2);
  table_(body, [EXPORT_ORDER_HEADERS].concat(rows.map(function (r) { return exportOrderRow_(r, money); })), true);
  doc.saveAndClose();
  const file = DriveApp.getFileById(doc.getId());
  const pdf = folder.createFile(file.getAs(MimeType.PDF)).setName(name + '.pdf');
  file.setTrashed(true);   // רק ה-PDF נשמר
  return pdf;
}

/* ======================= ארכיון הזמנות שהסתיימו ======================= */
// תפריט שורש ← "ארכיון: הזמנות שהסתיימו". הזמנות בסטטוס נמסר / נסגר / בוטל (אפשר: רק מלפני תאריך) נשמרות
// בתיקייה "ארכיון הזמנות" (בתוך תיקיית שורש בדרייב) כ-PDF + כגיליון עם כל העמודות, ורק אז נמחקות מהלשונית "הזמנות".
// הזמנות פתוחות ובעבודה לא זזות. מספרי ההזמנה ממשיכים לרוץ (לא חוזרים על עצמם).
const ARCHIVE_STATUSES = ['נמסר', 'נסגר', 'בוטל'];
const ARCHIVE_FOLDER = 'ארכיון הזמנות';

/** אילו שורות (אינדקסים במערך) עוברות לארכיון. before = 'yyyy-MM-dd' (לא כולל), ריק = בלי הגבלת תאריך. */
function archivableRows(rows, before) {
  const lim = before ? new Date(String(before) + 'T00:00:00') : null;
  if (before && isNaN(lim)) throw new Error('תאריך לא תקין');
  const out = [];
  rows.forEach(function (r, i) {
    if (!String(r[COL['מספר הזמנה'] - 1] || '').trim()) return;
    if (ARCHIVE_STATUSES.indexOf(String(r[COL['סטטוס'] - 1]).trim()) === -1) return;
    if (lim) { const d = r[COL['תאריך'] - 1]; if (!(d instanceof Date) || d >= lim) return; }
    out.push(i);
  });
  return out;
}

function archiveFolder_() { return subFolder_(getFolder_(), ARCHIVE_FOLDER); }
// בתוך "ארכיון הזמנות": "קבצי ארכיון" (PDF + גיליון של כל העברה), "דפי עבודה", "תמונות מהסדנה"
const ARCHIVE_FILES_DIR = 'קבצי ארכיון';
function archiveFilesFolder_(archive) { return subFolder_(archive || archiveFolder_(), ARCHIVE_FILES_DIR); }
/** קבצי ארכיון ישנים (PDF / גיליון 'ארכיון הזמנות …') שנשארו ישר בתיקייה "ארכיון הזמנות" עוברים ל"קבצי ארכיון". מחזיר כמה. */
function tidyArchiveFolder_(archive) {
  archive = archive || archiveFolder_();
  const it = archive.getFiles(), list = [];
  while (it.hasNext()) { const f = it.next(); if (driveTarget(f.getName()) === 'archive') list.push(f); }
  if (!list.length) return 0;
  const dest = archiveFilesFolder_(archive);
  let n = 0;
  list.forEach(function (f) { try { f.moveTo(dest); n++; } catch (e) { console.error(e); } });
  return n;
}

function showArchiveDialog() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const all = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues() : [];
  const n = archivableRows(all, '').length;
  const html = '<!doctype html><html dir="rtl" lang="he"><head><base target="_top"><style>' +
    'body{font-family:Arial,sans-serif;font-size:14px;color:#14181D;margin:4px;line-height:1.5}label{display:block;margin:12px 0 4px;font-weight:bold}' +
    'input[type=date]{font-size:14px;padding:6px;width:100%;box-sizing:border-box}.hint{color:#555;font-size:12px}' +
    'button{margin-top:16px;padding:10px 16px;font-size:14px;font-weight:bold;background:#1E6B3A;color:#fff;border:0;border-radius:8px;cursor:pointer}' +
    'button[disabled]{background:#888;cursor:wait}#msg{margin-top:14px}#msg a{color:#0B57D0;font-weight:bold}.err{color:#9B1C12}</style></head><body>' +
    '<p>הזמנות שהסתיימו (' + ARCHIVE_STATUSES.join(' / ') + ') נשמרות בתיקייה "' + ARCHIVE_FOLDER + '/' + ARCHIVE_FILES_DIR + '" בדרייב, כ-PDF וכגיליון עם כל הפרטים, ואז יורדות מהלשונית "' + SHEETS.ORDERS + '". הזמנות פתוחות ובעבודה נשארות.</p>' +
    '<p>גם דף העבודה ותיקיית "תמונות מהסדנה" של כל הזמנה עוברים לשם (לתיקיות "' + DRIVE_DIRS.WORK + '" ו"תמונות מהסדנה" בתוך הארכיון).</p>' +
    '<p><b>יש עכשיו ' + n + ' הזמנות שהסתיימו.</b></p>' +
    '<label for="before">רק הזמנות מלפני תאריך (לא חובה)</label><input type="date" id="before">' +
    '<div class="hint">ריק = כל ההזמנות שהסתיימו. אחרי הארכיון, דף "מה מצב ההזמנה שלי?" באתר לא ימצא אותן.</div>' +
    (n ? '' : '<div class="hint">אפשר ללחוץ גם עכשיו: דפי עבודה ותיקיות תמונות שנשארו מהזמנות שכבר בארכיון יעברו לשם.</div>') +
    '<button id="go" type="button">העברה לארכיון</button><div id="msg" role="status"></div>' +
    '<script>var b=document.getElementById("go"),m=document.getElementById("msg");' +
    'b.onclick=function(){b.disabled=true;m.className="";m.textContent="שומר בארכיון…";' +
    'google.script.run.withSuccessHandler(function(r){' +
    'if(!r.count){b.disabled=false;m.textContent=(r.files?r.files+" דפי עבודה ותיקיות תמונות של הזמנות שכבר בארכיון הועברו לארכיון. ":"")+"אין הזמנות שהסתיימו"+(document.getElementById("before").value?" לפני התאריך הזה":"")+"."+(r.failed&&r.failed.length?" לא הועברו: "+r.failed.join(", ")+".":"");return;}' +
    'm.textContent=r.count+" הזמנות עברו לארכיון"+(r.files?" (עם "+r.files+" קבצים ותיקיות מהדרייב)":"")+". "+(r.failed&&r.failed.length?"לא הועברו: "+r.failed.join(", ")+". ":"");var a=document.createElement("a");a.href=r.pdf;a.target="_blank";a.textContent="PDF";m.appendChild(a);' +
    'm.appendChild(document.createTextNode(" · "));var c=document.createElement("a");c.href=r.sheet;c.target="_blank";c.textContent="גיליון";m.appendChild(c);})' +
    '.withFailureHandler(function(e){b.disabled=false;m.className="err";m.textContent=e.message||String(e);})' +
    '.archiveOrders({before:document.getElementById("before").value});};</script></body></html>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(420).setHeight(460), 'ארכיון הזמנות');
}

/** שומר את ההזמנות שהסתיימו בארכיון (PDF + גיליון) ומוחק אותן מהלשונית. מחזיר { count, pdf, sheet, folder }. */
function archiveOrders(opts) {
  opts = opts || {};
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const read = function () { return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues() : []; };
  const all = read(), idx = archivableRows(all, opts.before);
  const folder = archiveFolder_();
  try { tidyArchiveFolder_(folder); } catch (e) { console.error(e); }
  if (!idx.length) {   // אין הזמנות חדשות: רק דפי עבודה ותיקיות תמונות שנשארו מהזמנות שכבר בארכיון
    let left = { moved: 0, failed: [] };
    if (sh) try { left = archiveLeftoverFiles_(folder, all); } catch (e) { console.error(e); left.failed.push(String(e && e.message || e)); }
    return { count: 0, pdf: '', sheet: '', folder: folder.getName(), files: left.moved, failed: left.failed };
  }
  const rows = idx.map(function (i) { return all[i]; });
  const tz = Session.getScriptTimeZone(), stamp = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH-mm');
  const name = 'ארכיון הזמנות ' + stamp;
  // 1. גיליון עם כל העמודות (אפשר לחפש בו ולהעתיק בחזרה)
  const copy = SpreadsheetApp.create(name), tab = copy.getSheets()[0];
  tab.setName(SHEETS.ORDERS);
  if (tab.setRightToLeft) tab.setRightToLeft(true);   // גיליון הארכיון מימין לשמאל, כמו "הזמנות"
  tab.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS]).setFontWeight('bold');
  tab.getRange(2, 1, rows.length, ORDER_HEADERS.length).setValues(rows);
  tab.setFrozenRows(1);
  const filesDir = archiveFilesFolder_(folder);
  DriveApp.getFileById(copy.getId()).moveTo(filesDir);
  // 2. PDF לקריאה ולהדפסה
  const desc = rows.length + ' הזמנות שהסתיימו' + (opts.before ? ' · מלפני ' + String(opts.before).split('-').reverse().join('/') : '');
  const pdf = ordersPdf_(rows, 'ארכיון הזמנות', desc, filesDir, name);
  // 2א. הקבצים של כל הזמנה בדרייב עוברים גם הם לארכיון: דף העבודה (PDF) ותיקיית "תמונות מהסדנה" של ההזמנה
  let files = { moved: 0, failed: [] };
  try { files = archiveOrderFiles_(rows, folder); } catch (e) { console.error(e); files.failed.push(String(e && e.message || e)); }
  try { rememberArchivedPhones_(rows); } catch (e) { console.error(e); }   // "לקוח חוזר" ימשיך לזהות אותם
  // 3. רק אחרי ששניהם נשמרו: מחיקה מהלשונית לפי מספר הזמנה (נעילה קצרה, שהזמנה חדשה לא תיכנס באמצע)
  const ids = rows.map(function (r) { return String(r[COL['מספר הזמנה'] - 1]).trim(); });
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    nextOrderId_(sh, true);                       // זוכר את המספר האחרון לפני המחיקה
    const now = read();
    for (let i = now.length - 1; i >= 0; i--) {
      const r = now[i];
      if (ids.indexOf(String(r[COL['מספר הזמנה'] - 1]).trim()) !== -1 && ARCHIVE_STATUSES.indexOf(String(r[COL['סטטוס'] - 1]).trim()) !== -1) sh.deleteRow(i + 2);
    }
  } finally { lock.releaseLock(); }
  // 4. דפי עבודה ותיקיות תמונות של הזמנות שכבר לא בלשונית (גם כאלה שנשארו מארכיון קודם, או בלי קישור בשורה)
  try { const left = archiveLeftoverFiles_(folder, read()); files.moved += left.moved; files.failed = files.failed.concat(left.failed); }
  catch (e) { console.error(e); files.failed.push(String(e && e.message || e)); }
  return { count: rows.length, pdf: pdf.getUrl(), sheet: copy.getUrl(), folder: folder.getName(), files: files.moved, failed: files.failed };
}

/** מזהה קובץ / תיקייה מקישור דרייב (file/d/ID, open?id=ID, folders/ID) */
function driveId_(url) {
  const m = String(url || '').match(/(?:\/d\/|[?&]id=|\/folders\/)([\w-]{10,})/);
  return m ? m[1] : '';
}
/** מעביר לתיקיית הארכיון את הקבצים של ההזמנות: דף עבודה → "ארכיון הזמנות/דפי עבודה", תיקיית תמונות → "ארכיון הזמנות/תמונות מהסדנה".
 *  הקישורים בגיליון הארכיון ממשיכים לעבוד (דרייב שומר את אותו קובץ). קובץ שלא נמצא / נכשל לא עוצר את הארכיון. */
function archiveOrderFiles_(rows, archive) {
  let moved = 0; const failed = [];
  let workDir = null, photoDir = null;
  const work = function () { return workDir || (workDir = subFolder_(archive, DRIVE_DIRS.WORK)); };
  const photos = function () { return photoDir || (photoDir = subFolder_(archive, 'תמונות מהסדנה')); };
  rows.forEach(function (r) {
    const id = orderCell_(r, 'מספר הזמנה');
    // דף עבודה: לפי הקישור בעמודה
    const wid = driveId_(orderCell_(r, 'דף עבודה'));
    if (wid) {
      try { DriveApp.getFileById(wid).moveTo(work()); moved++; }
      catch (e) { console.error(e); failed.push(id + ' דף עבודה'); }
    }
    // תיקיית התמונות של ההזמנה: לפי מספר ההזמנה בתיקייה "תמונות מהסדנה"
    try {
      const f = orderPhotoFolder_({ id: id }, false);
      if (f) { f.moveTo(photos()); moved++; }
    } catch (e) { console.error(e); failed.push(id + ' תמונות'); }
  });
  return { moved: moved, failed: failed };
}

/** מספר ההזמנה מתוך שם של דף עבודה ('SH-2026-0001_workplan.pdf', 'דף עבודה SH-2026-0001 …') או של תיקיית תמונות ('SH-2026-0001 · ספסל · אבי'). '' = לא שייך להזמנה. */
function orderIdOfFile(name) {
  name = String(name || '').trim();
  const m = name.match(/^([A-Z]{1,4}-\d{4}-\d{1,6})(?:_workplan(?:\.pdf)?$|\s|$)/) || name.match(/^דף עבודה\s+([A-Z]{1,4}-\d{4}-\d{1,6})(?:\s|\.|$)/);
  return m ? m[1] : '';
}
/** דפי עבודה (בכל תיקיות החודשים + קבצים ישנים בתיקייה הראשית) ותיקיות "תמונות מהסדנה" של הזמנות שכבר לא בלשונית "הזמנות"
 *  עוברים לארכיון. הזמנה שעדיין בלשונית (גם בוטל/נמסר שעוד לא הועברו) לא זזה. מחזיר { moved, failed }. */
function archiveLeftoverFiles_(archive, tabRows) {
  const keep = {};
  (tabRows || []).forEach(function (r) { const id = String(r[COL['מספר הזמנה'] - 1] || '').trim(); if (id) keep[id] = 1; });
  let moved = 0; const failed = [];
  let workDir = null, photoDir = null;
  const move = function (item, dest, what) {
    const id = orderIdOfFile(item.getName());
    if (!id || keep[id]) return;
    try { item.moveTo(dest()); moved++; } catch (e) { console.error(e); failed.push(id + ' ' + what); }
  };
  const work = function () { return workDir || (workDir = subFolder_(archive, DRIVE_DIRS.WORK)); };
  const photos = function () { return photoDir || (photoDir = subFolder_(archive, 'תמונות מהסדנה')); };
  const filesOf = function (folder) { const a = [], it = folder.getFiles(); while (it.hasNext()) a.push(it.next()); return a; };
  const foldersOf = function (folder) { const a = [], it = folder.getFolders(); while (it.hasNext()) a.push(it.next()); return a; };
  const main = getFolder_();
  filesOf(main).forEach(function (f) { if (driveTarget(f.getName()) === 'work') move(f, work, 'דף עבודה'); });
  const wit = main.getFoldersByName(DRIVE_DIRS.WORK);
  if (wit.hasNext()) {
    const wroot = wit.next();
    filesOf(wroot).forEach(function (f) { move(f, work, 'דף עבודה'); });
    foldersOf(wroot).forEach(function (month) { filesOf(month).forEach(function (f) { move(f, work, 'דף עבודה'); }); });
  }
  const proot = photosRoot_();
  if (proot) foldersOf(proot).forEach(function (f) { move(f, photos, 'תמונות'); });
  return { moved: moved, failed: failed };
}

/* ======================= ספירת הזמנות לכל מוצר (לשונית) ======================= */
/** תפריט שורש ← "כמה הזמנות לכל מוצר": ממלא את הלשונית "הזמנות לפי מוצר" (בלי בוטלו). */
function showOrdersByProduct() {
  const ss = SpreadsheetApp.getActive(), orders = ss.getSheetByName(SHEETS.ORDERS);
  if (!orders || orders.getLastRow() < 2) return safeAlert_('אין עדיין הזמנות בגיליון "' + SHEETS.ORDERS + '".');
  const byP = countOrdersByProduct(orders.getRange(2, 1, orders.getLastRow() - 1, ORDER_HEADERS.length).getValues());
  const keys = Object.keys(byP).sort(function (x, y) { return byP[y].count - byP[x].count || (x < y ? -1 : 1); });
  const money = function (x) { return '₪' + Math.round(x).toLocaleString('he-IL'); };
  // "יחידות" = סכום הכמויות (הזמנה של 3 ספסלים = הזמנה אחת, 3 יחידות). בעמודות השלבים: הזמנות (יחידות).
  const u = function (n, q) { return q !== n ? n + ' (' + q + ' יח׳)' : n; };
  const rows = [['מוצר', 'הזמנות', 'יחידות', 'פתוחות (עוד לא שולמו)', 'בעבודה (שולם, עוד לא נמסר)', 'נמסרו / נסגרו', 'סכום']]
    .concat(keys.map(function (k) { const p = byP[k]; return [k, p.count, p.units, u(p.open, p.openUnits), u(p.work, p.workUnits), u(p.delivered, p.deliveredUnits), money(p.total)]; }));
  rows.push(['', '', '', '', '', '', ''], ['עודכן ' + fmtDate_(new Date()) + '. הזמנות שבוטלו לא נספרות. לרענון: תפריט שורש ← כמה הזמנות לכל מוצר.', '', '', '', '', '', '']);
  let sh = ss.getSheetByName(SHEETS.BY_PRODUCT);
  if (!sh) sh = ss.insertSheet(SHEETS.BY_PRODUCT);
  sh.clear(); sh.setRightToLeft(true);
  sh.getRange(1, 1, rows.length, 7).setValues(rows);
  sh.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#EEEEEE');
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 220); for (let c = 2; c <= 7; c++) sh.setColumnWidth(c, 150);
  ss.setActiveSheet(sh);
  const open = keys.reduce(function (t, k) { return t + byP[k].open; }, 0), work = keys.reduce(function (t, k) { return t + byP[k].work; }, 0);
  const workUnits = keys.reduce(function (t, k) { return t + byP[k].workUnits; }, 0);
  safeAlert_(keys.length + ' מוצרים. ' + open + ' הזמנות פתוחות, ' + work + ' בעבודה (' + workUnits + ' יחידות).\nהפירוט בלשונית "' + SHEETS.BY_PRODUCT + '".');
}

function readOrder_(row) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const v = sh.getRange(row, 1, 1, ORDER_HEADERS.length).getValues()[0];
  const g = function (h) { return v[COL[h] - 1]; };
  return { row: row, id: g('מספר הזמנה'), date: g('תאריך'), name: g('שם'), phone: String(g('טלפון')).replace(/^'/, ''), email: g('אימייל'), city: g('עיר'),
    product: g('מוצר'), productId: String(g('מזהה מוצר')), L: Number(g('אורך (ס"מ)')) || 0, W: Number(g('עומק (ס"מ)')) || 0, H: Number(g('גובה (ס"מ)')) || 0,
    wood: g('עץ'), finish: g('גימור'), notes: g('הערות לקוח'), price: g('מחיר (₪)'), due: g('תאריך אספקה'), internal: g('הערות פנימיות'),
    language: g('שפה'), coupon: g('קופון'), discount: g('הנחה'), zone: g('אזור משלוח'), shipping: g('דמי משלוח (₪)'), total: g('סה"כ לתשלום (₪)'),
    payLink: g('קישור לתשלום'), confirmed: g('מייל אישור נשלח'), released: g('קופון שוחרר'),
    delivery: g('אופן קבלה'), assembly: g('הרכבה') === 'כן', assemblyPrice: g('מחיר הרכבה (₪)'),
    layers: g('שכבות גימור'), finishExtra: g('תוספת גימור (₪)'), photos: g('תמונות מהסדנה'), productionSent: g('מייל ייצור נשלח'), stock: g('מלאי או ייצור'),
    reminderSent: g('תזכורת תשלום נשלחה'), readySent: g('מייל מוכן נשלח'), pickupReminderSent: g('תזכורת איסוף נשלחה'), cancelSent: g('מייל ביטול נשלח'),
    qty: Math.max(1, Math.floor(Number(g('כמות'))) || 1), waConsent: String(g('עדכונים בוואטסאפ') || '').trim() === 'כן', waLog: String(g('הודעות וואטסאפ') || '') };
}

/* ======================= דף עבודה לכל הזמנה חדשה ======================= */
// הזמנה חדשה נשמרת עם "בהכנה…" בעמודה "דף עבודה". טריגר חד־פעמי (כדקה אחרי) יוצר את ה-PDF
// <מספר הזמנה>_workplan.pdf, שם את הקישור בשורה ושולח אותו במייל לבעל העסק. ב"שולם" לא נוצר שוב (אלא אם עוד לא נוצר).
const WORKPLAN_PENDING = 'בהכנה…';
function workplanName_(id) { return String(id || '').trim() + '_workplan'; }
function hasWorkplan_(sh, row) { const v = String(sh.getRange(row, COL['דף עבודה']).getValue() || '').trim(); return !!v && v !== WORKPLAN_PENDING; }
function scheduleWorkplans_() {
  const waiting = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'makePendingWorkplans'; });
  // כמה שניות אחרי ההזמנה (הלקוח לא מחכה). גוגל מריץ טריגר זמן בדרך כלל תוך פחות מדקה.
  if (!waiting) ScriptApp.newTrigger('makePendingWorkplans').timeBased().after(5 * 1000).create();
}
/** רץ מהטריגר: יוצר דף עבודה לכל הזמנה שמסומנת "בהכנה…" (לא להזמנות שבוטלו). */
function makePendingWorkplans() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'makePendingWorkplans') ScriptApp.deleteTrigger(t); });
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  let made = 0;
  vals.forEach(function (r, i) {
    if (String(r[COL['דף עבודה'] - 1]).trim() !== WORKPLAN_PENDING) return;
    if (String(r[COL['סטטוס'] - 1]).trim() === CONFIG.CANCELLED_STATUS) { sh.getRange(i + 2, COL['דף עבודה']).setValue(''); return; }
    try { createWorkOrder_(i + 2); made++; } catch (e) { console.error(e); }   // נכשל: נשאר "בהכנה…" ו"שולם" ייצור אותו
  });
  try { ensureOrderPhotoFolders_(); } catch (e) { console.error(e); }
  return made;
}

function createWorkOrder_(row) {
  const o = readOrder_(row);
  const product = getProduct_(o.productId) || {};
  const tpl = templateFor_(o.productId, product.plan);
  const wood = o.wood || product.wood || '';
  const finishName = o.finish || product.finish || '';
  // כמות > 1: כל החלקים, הפרזול, העץ לקנייה והגימור מוכפלים
  const tplRows = o.qty > 1 ? tpl.rows.map(function (r) { return Object.assign({}, r, { qty: (Number(r.qty) || 1) * o.qty }); }) : tpl.rows;
  const wp = workplanData(tplRows, o.L * 10, o.W * 10, o.H * 10, wood, finishName, o.layers);
  const cuts = wp.cuts;
  const folder = workFolder_(o.date);
  const doc = DocumentApp.create(workplanName_(o.id));
  const body = doc.getBody();
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(40).setMarginRight(40);
  const rtl = rtl_;
  const para = function (text, heading) { const p = body.appendParagraph(text); if (heading) p.setHeading(heading); return rtl(p); };
  const coatsTxt = Number(o.layers) === 2 ? ' · 2 שכבות' : (Number(o.layers) === 1 ? ' · שכבה אחת' : '');

  body.clear();
  para(CONFIG.BUSINESS_NAME + ' — דף עבודה', DocumentApp.ParagraphHeading.TITLE);
  para('הזמנה ' + o.id + ' · ' + withQty_(o.product, o.qty), DocumentApp.ParagraphHeading.HEADING2);
  table_(body, [
    ['כמות', o.qty > 1 ? o.qty + ' יחידות' : 'יחידה אחת'],
    ['לקוח', o.name + ' · ' + o.phone + (o.city ? ' · ' + o.city : '')],
    ['תאריך הזמנה', fmtDate_(o.date)],
    ['תאריך אספקה', toDate_(o.due) ? dueText_(toDate_(o.due)) : (o.due ? fmtDate_(o.due) : 'לקבוע')],
    ['מידות סופיות', o.L + ' × ' + o.W + ' × ' + o.H + ' ס"מ (אורך × עומק × גובה)'],
    ['אופן קבלה', o.delivery === 'איסוף עצמי' ? 'איסוף עצמי מהסדנה' : 'משלוח · ' + (o.zone || 'לתאם')],
    ['הרכבה', o.assembly ? 'כן, להרכיב אצל הלקוח' : 'לא · לשלוח כקיט עם הוראות הרכבה'],
    ['עץ', wood],
    ['גימור', finishName + coatsTxt]
  ], false);
  // QR לתיקיית "תמונות מהסדנה" של ההזמנה: סורקים בטלפון ומעלים תמונות
  try {
    const fu = photoFolderForRow_(SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS), row);
    if (fu) {
      para('📷 תמונות מהסדנה: סרקו את הקוד כדי לפתוח את תיקיית ההזמנה ולהעלות תמונות');
      const qr = UrlFetchApp.fetch(qrUrl_(fu), { muteHttpExceptions: true });
      if (qr.getResponseCode() === 200) { const img = body.appendParagraph('').appendInlineImage(qr.getBlob().setName('qr.png')); img.setWidth(120).setHeight(120); }
      else para(fu);
    }
  } catch (e) { console.error(e); }

  // גיליון התכנון של המוצר (עמודה "גיליון תכנון (קישור)" בלשונית מוצרים): Cut List + Buy List משם, במקום החישוב מהתבנית
  let planDone = false;
  if (product.planSheet) { try { planDone = renderPlanSheet_(body, para, product, o); } catch (e) { console.error(e); para('⚠ לא הצלחתי לקרוא את גיליון התכנון (' + (e && e.message || e) + '). למטה: החישוב מהתבנית.'); } }
  if (!planDone) {
  para('רשימת חיתוכים', DocumentApp.ParagraphHeading.HEADING2);
  if (cuts.parts.length) {
    table_(body, [['✓', 'חלק', 'כמות', 'אורך (מ"מ)', 'רוחב (מ"מ)', 'עובי (מ"מ)', 'הערה']].concat(
      cuts.parts.map(function (p) { return ['☐', p.name + (p.material && p.material !== 'עץ' ? ' (' + p.material + ')' : ''), p.qty, p.length, p.width, p.thickness, p.note]; })), true);
    if (tpl.source === 'default') para('תבנית מוכנה מראש: לבדוק מידות לפני חיתוך. לעריכה: שורש → "הוספת תבניות מוכנות ללשונית תבניות חיתוך", ואז לתקן בלשונית "' + SHEETS.CUTS + '".');
  } else {
    para('⚠ אין תבנית חיתוך למוצר "' + o.productId + '". יש להוסיף אותה בלשונית "' + SHEETS.CUTS + '".');
  }
  if (cuts.errors.length) { para('⚠ שגיאות בתבנית:'); cuts.errors.forEach(function (x) { rtl(body.appendListItem(x)); }); }

  // רשימת קניות: קרשים באורך סטנדרטי עם חלוקה לחיתוך, ופלטות
  if (wp.buy.boards.length || wp.buy.panels.length) {
    para('עץ לקנייה', DocumentApp.ParagraphHeading.HEADING2);
    if (wp.buy.boards.length) {
      table_(body, [['✓', 'חתך (עובי × רוחב מ"מ)', 'חומר', 'כמות לקנייה', 'חלוקה לחיתוך (מ"מ)']].concat(wp.buy.boards.map(function (g) {
        const lens = {}; g.boards.forEach(function (b) { lens[b.length] = (lens[b.length] || 0) + 1; });
        const count = Object.keys(lens).map(function (L) { return lens[L] + ' × ' + (L / 1000) + ' מ\''; }).join(' + ');
        return ['☐', g.thickness + ' × ' + g.width, g.material, count,
          g.boards.map(function (b, i) { return 'קרש ' + (i + 1) + ': ' + b.cuts.join(' + ') + ' (שארית ' + b.waste + ')'; }).join('\n')];
      })), true);
      para('קרשים של ' + wp.buy.stockLens.map(function (L) { return L / 1000; }).join(' או ') + ' מ\' (לכל חתך האורך שדורש הכי מעט עץ), כולל ' + SAW_KERF_MM + ' מ"מ לכל חיתוך.');
    }
    if (wp.buy.panels.length) {
      table_(body, [['✓', 'פלטה / לוח', 'חומר', 'כמות', 'מידות חיתוך (מ"מ)', 'עובי (מ"מ)']].concat(wp.buy.panels.map(function (p) {
        return ['☐', p.name, p.material, p.qty, p.length + ' × ' + p.width, p.thickness];
      })), true);
      para('סה"כ פלטות: ' + wp.buy.panelArea + ' מ"ר (כולל 10% פחת).');
    }
  }

  if (cuts.hardware.length || cuts.materials.length || wp.sanding.length) {
    para('פרזול וחומרים', DocumentApp.ParagraphHeading.HEADING2);
    cuts.hardware.concat(cuts.materials).forEach(function (h) { rtl(body.appendListItem('☐ ' + h.qty + ' × ' + h.name + (h.note ? ' (' + h.note + ')' : ''))); });
    if (wp.sanding.length) rtl(body.appendListItem('☐ נייר שיוף: ' + wp.sanding.map(function (s) { return s.discs + ' × גריט ' + s.grit; }).join(', ')));
  }

  if (wp.finish) {
    const f = wp.finish;
    para('גימור: כמויות', DocumentApp.ParagraphHeading.HEADING2);
    table_(body, [
      ['גימור', (finishName || f.kind) + (f.coats === 2 ? ' · 2 שכבות' : ' · שכבה אחת')],
      ['שטח לגימור', f.area + ' מ"ר (כל הפאות של כל החלקים)'],
      ['לשכבה', f.perCoat + ' ליטר (כיסוי משוער ' + f.coverage + ' מ"ר לליטר, +15%)'],
      ['סה"כ', f.total + ' ליטר'],
      ['לקנות', f.buy]
    ], false);
    para('הערכה בלבד: לבדוק את הכיסוי ואת זמן הייבוש בין שכבות על הפחית.');
  }
  }   // !planDone

  if (o.notes || product.notes || o.internal) {
    para('הערות', DocumentApp.ParagraphHeading.HEADING2);
    [o.notes && 'מהלקוח: ' + o.notes, product.notes && 'ייצור: ' + product.notes, o.internal && 'פנימי: ' + o.internal]
      .filter(Boolean).forEach(function (t) { rtl(body.appendListItem(t)); });
  }
  para('שלבי עבודה', DocumentApp.ParagraphHeading.HEADING2);
  [(wp.buy.boards.length || wp.buy.panels.length) && 'קנייה לפי "עץ לקנייה" ו"פרזול וחומרים"', 'חיתוך ומדידה חוזרת', 'שיוף לפני הרכבה' + (wp.sanding.length ? ' (' + wp.sanding.map(function (s) { return s.grit; }).join(' → ') + ')' : ''),
    'הרכבה ובדיקת ישרות', 'גימור: ' + finishName + (wp.finish ? ' · ' + wp.finish.coats + ' × ' + wp.finish.perCoat + ' ליטר' : ''), 'בקרת איכות וצילום למוצר', 'אריזה ותיאום משלוח']
    .filter(Boolean).forEach(function (s) { rtl(body.appendListItem('☐ ' + s)); });
  doc.saveAndClose();

  // רק PDF נשמר: המסמך הזמני (Google מייצר PDF דרך מסמך) נמחק לפח מיד אחרי ההמרה.
  // יצירה מחדש של אותה הזמנה מחליפה את ה-PDF הקודם (הישן עובר לפח), כך שאין כפילויות.
  const file = DriveApp.getFileById(doc.getId());
  const pdfName = workplanName_(o.id) + '.pdf';
  const it = folder.getFilesByName(pdfName), olds = [];
  while (it.hasNext() && olds.length < 20) olds.push(it.next());
  olds.forEach(function (f) { try { f.setTrashed(true); } catch (e) { console.error(e); } });
  const pdf = folder.createFile(file.getAs(MimeType.PDF)).setName(pdfName);
  try { file.setTrashed(true); } catch (e) { console.error(e); }
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  sh.getRange(row, COL['דף עבודה']).setValue(pdf.getUrl());
  MailApp.sendEmail(owner_(), 'דף עבודה ' + o.id + ' — ' + withQty_(o.product, o.qty), 'דף העבודה מצורף (PDF). לשינוי: לתקן את שורת ההזמנה ואז שורש → יצירת דף עבודה לשורה המסומנת.',
    { attachments: [pdf.getBlob()], name: CONFIG.BUSINESS_NAME });
  return pdf.getUrl();
}

/* ======================= גיליון התכנון של המוצר → דף העבודה ======================= */
/** פותח את הלשונית מהקישור (לפי gid; בלי gid: לשונית בשם המוצר) ומוסיף לדף העבודה את Cut List, Buy List ו-Boards Buy List. */
function renderPlanSheet_(body, para, product, o) {
  const url = product.planSheet;
  const ss = SpreadsheetApp.openByUrl(url);
  const gm = url.match(/[#&?]gid=(\d+)/);
  let tab = null;
  if (gm) tab = ss.getSheets().filter(function (t) { return String(t.getSheetId()) === gm[1]; })[0] || null;
  if (!tab) tab = ss.getSheetByName(String(product.name || '').trim()) || ss.getSheetByName(productShort_(o.product));
  if (!tab) throw new Error('לא נמצאה לשונית למוצר. הקישור צריך להיות ללשונית עצמה (עם #gid=)');
  const values = tab.getDataRange().getDisplayValues();
  const blocks = planBlocks(values, o.qty);
  if (!blocks.cut && !blocks.buy) throw new Error('לא נמצאו "Cut List" או "Buy List" בלשונית "' + tab.getName() + '"');
  para('הרשימות מגיליון התכנון, לשונית "' + tab.getName() + '". כמות: ' + (o.qty > 1 ? o.qty + ' יחידות' : 'יחידה אחת') + '.');
  const diff = ['L', 'W', 'H'].some(function (k) { return Number(product[k]) && Number(o[k]) && Number(product[k]) !== Number(o[k]); });
  if (diff) para('⚠ המידות בהזמנה (' + o.L + ' × ' + o.W + ' × ' + o.H + ') שונות מהמידות של המוצר (' + product.L + ' × ' + product.W + ' × ' + product.H + '). הרשימות למטה לפי גיליון התכנון: לבדוק לפני חיתוך.');
  [['רשימת חיתוכים', blocks.cut], ['קורות לקנייה', blocks.buy], ['לוחות לקנייה', blocks.boards], ['תוכנית חיתוך לקורות', blocks.opt]].forEach(function (b) {
    if (!b[1] || !b[1].rows.length) return;
    para(b[0], DocumentApp.ParagraphHeading.HEADING2);
    table_(body, [b[1].header.map(planHeaderHe)].concat(b[1].rows.map(function (r) { return r.map(function (v, i) { return i === 0 && /^total$/i.test(v) ? 'סה״כ' : v; }); })), true, true);   // משמאל לימין, כמו בגיליון התכנון
    if (b[1].note) para(b[1].note);
  });
  return true;
}
/** כותרות העמודות מגיליון התכנון → עברית (לא מוכרת = כמו שהיא). */
const PLAN_HEADERS_HE = {
  'item': 'פריט', 'type': 'סוג', 'description': 'תיאור', 'material': 'חומר', 'amount': 'כמות',
  'cut length [mm]': 'אורך חיתוך (מ"מ)', 'width [mm]': 'רוחב (מ"מ)', 'thickness [mm]': 'עובי (מ"מ)',
  'cost per item': 'עלות לפריט', 'total length needed [mm]': 'אורך נדרש (מ"מ)', 'beams to buy': 'קורות לקנייה',
  'beam cost': 'מחיר קורה', 'total cost': 'עלות כוללת', 'total area needed [m^2]': 'שטח נדרש (מ"ר)',
  'boards to buy': 'לוחות לקנייה', 'board cost': 'מחיר לוח',
  'beam #': 'קורה', 'profile / description': 'פרופיל', 'stock length [mm]': 'אורך הקורה (מ"מ)', 'cut layout [mm]': 'חיתוכים (מ"מ)',
  'cuts': 'מס׳ חיתוכים', 'used [mm]': 'בשימוש (מ"מ)', 'kerf [mm]': 'עובי מסור (מ"מ)', 'offcut [mm]': 'שארית (מ"מ)', 'efficiency': 'ניצול'
};
function planHeaderHe(h) { return PLAN_HEADERS_HE[String(h || '').trim().toLowerCase()] || h; }
/** (לוגיקה טהורה, נבדקת) מוצא בטבלת הערכים את הבלוקים "Cut List", "Buy List", "Boards Buy List":
 *  שורת הכותרות מתחת לשם, עמודות עד העמודה הריקה הראשונה, שורות עד שורה ריקה. שורות ריקות / "0 · N/A" / כמות 0 לא נכנסות.
 *  qty > 1: עמודה נוספת עם הכמות לכל היחידות. */
function planBlocks(values, qty) {
  qty = Number(qty) || 1;
  const cellAt = function (r, c) { return String(values[r] && values[r][c] !== undefined && values[r][c] !== null ? values[r][c] : '').replace(/\s*\n\s*/g, ' ').trim(); };
  const find = function (title) {
    for (let r = 0; r < values.length; r++) for (let c = 0; c < (values[r] || []).length; c++) if (cellAt(r, c).toLowerCase() === title.toLowerCase()) return { r: r, c: c };
    return null;
  };
  const num = function (v) { const n = Number(String(v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; };
  const block = function (title, kind) {
    const at = find(title); if (!at) return null;
    const hr = at.r + 1, cols = [];
    for (let c = at.c; c < (values[hr] || []).length && cellAt(hr, c) !== ''; c++) cols.push(c);
    if (!cols.length) return null;
    let header = cols.map(function (c) { return cellAt(hr, c); });
    const keep = header.map(function (h) { return !/^area factor/i.test(h); });
    const amountIdx = header.findIndex(function (h) { return kind === 'cut' ? /^amount$/i.test(h) : /to buy/i.test(h); });
    const rows = [];
    for (let r = hr + 1; r < values.length; r++) {
      const row = cols.map(function (c) { return cellAt(r, c); });
      if (row.every(function (x) { return x === ''; })) { if (kind === 'opt') continue; break; }   // תוכנית החיתוך: שורות ריקות לפני ה-Total
      const rest = row.slice(1).filter(function (x) { return x !== '' && x !== 'N/A'; });
      if (!rest.length) continue;                                               // "0 · N/A" placeholder
      const isTotal = /^total$/i.test(row[0]);
      if (amountIdx > -1 && !num(row[amountIdx])) continue;                     // nothing to cut / buy
      if (kind === 'cut' && !num(row[1])) continue;
      if (kind === 'opt' && isTotal && !rows.length) break;                     // אין קורות בתוכנית
      if (kind !== 'opt' && qty > 1 && amountIdx > -1) row.push(String(num(row[amountIdx]) * qty));
      else if (kind !== 'opt' && qty > 1) row.push('');
      rows.push(row.filter(function (x, i) { return i >= keep.length || keep[i]; }));
      if (isTotal) break;
    }
    header = header.filter(function (x, i) { return keep[i]; });
    // עמודה ריקה בכל השורות (למשל "Cutting Diagram (Visual)" או תיאור ריק) לא נכנסת
    const used = header.map(function (h, i) { return rows.some(function (r) { return String(r[i] || '') !== ''; }); });
    if (rows.length) { header = header.filter(function (h, i) { return used[i]; }); for (let k = 0; k < rows.length; k++) rows[k] = rows[k].filter(function (v, i) { return i >= used.length || used[i]; }); }
    let note = '';
    if (kind === 'opt') return { header: header, rows: rows, note: qty > 1 ? 'התוכנית ליחידה אחת: לחזור עליה ' + qty + ' פעמים.' : '' };
    if (qty > 1) {
      header.push(kind === 'cut' ? 'סה״כ ל-' + qty + ' יחידות' : 'ל-' + qty + ' יחידות (לכל היותר)');
      note = kind === 'cut' ? '' : 'הכמות ל-' + qty + ' יחידות היא לכל היותר: מהשאריות של יחידה אחת אפשר לפעמים לחתוך גם לבאה.';
    }
    return { header: header, rows: rows, note: note };
  };
  return { cut: block('Cut List', 'cut'), buy: block('Buy List', 'buy'), boards: block('Boards Buy List', 'buy'), opt: block('1D Cutting Optimization Work Plan', 'opt') };
}

/* ======================= חישוב החיתוכים (לוגיקה טהורה, נבדקת) ======================= */
/** מחשב ביטוי כמו "L-90" או "(W-10)/3". מותר רק: מספרים, L, W, H, + - * / וסוגריים. */
function evalFormula(expr, L, W, H) {
  const s = String(expr === undefined || expr === null ? '' : expr).trim().replace(/\s+/g, '');
  if (s === '') return null;
  if (!/^[0-9LWH+\-*/().]+$/.test(s)) throw new Error('נוסחה לא חוקית: ' + expr);
  let i = 0;
  function peek() { return s[i]; }
  function num() {
    const m = /^[0-9]+(\.[0-9]+)?/.exec(s.slice(i));
    if (m) { i += m[0].length; return parseFloat(m[0]); }
    const c = s[i];
    if (c === 'L') { i++; return L; } if (c === 'W') { i++; return W; } if (c === 'H') { i++; return H; }
    if (c === '(') { i++; const v = add(); if (s[i] !== ')') throw new Error('סוגריים לא סגורים: ' + expr); i++; return v; }
    if (c === '-') { i++; return -num(); }
    throw new Error('נוסחה לא חוקית: ' + expr);
  }
  function mul() { let v = num(); while (peek() === '*' || peek() === '/') { const op = s[i++]; const r = num(); v = op === '*' ? v * r : v / r; } return v; }
  function add() { let v = mul(); while (peek() === '+' || peek() === '-') { const op = s[i++]; const r = mul(); v = op === '+' ? v + r : v - r; } return v; }
  const out = add();
  if (i !== s.length || !isFinite(out)) throw new Error('נוסחה לא חוקית: ' + expr);
  return out;
}

/** rows: [{type, name, qty, lengthF, widthF, thickness, material, note}], L/W/H במ"מ */
function computeCuts(rows, L, W, H) {
  const parts = [], hardware = [], materials = [], errors = [], totals = {};
  rows.forEach(function (r) {
    const type = String(r.type || '').trim();
    if (type === 'פרזול') { hardware.push({ name: r.name, qty: r.qty, note: r.note }); return; }
    if (type === 'חומר') { materials.push({ name: r.name, qty: r.qty, note: r.note }); return; }
    try {
      const len = evalFormula(r.lengthF, L, W, H), wid = evalFormula(r.widthF, L, W, H);
      if (len === null || len <= 0 || (wid !== null && wid <= 0)) throw new Error('מידה לא תקינה עבור "' + r.name + '" (' + len + ' × ' + wid + ')');
      const part = { name: r.name, qty: Number(r.qty) || 1, length: Math.round(len), width: wid === null ? '' : Math.round(wid), thickness: r.thickness, material: r.material || 'עץ', note: r.note || '' };
      parts.push(part);
      const key = (r.material || 'עץ') + ' ' + part.thickness + '×' + part.width;
      totals[key] = (totals[key] || 0) + part.length * part.qty;
    } catch (e) { errors.push(e.message); }
  });
  Object.keys(totals).forEach(function (k) { totals[k] = Math.round(totals[k] * 1.1 / 100) / 10; });  // מ"מ → מטר, +10%
  return { parts: parts, hardware: hardware, materials: materials, errors: errors, totals: totals };
}

/* ======================= תבניות מוכנות לכל מוצר (דף עבודה "מוכן לעבודה") ======================= */
// לכל מוצר: חלקים (מידות לפי L/W/H במ"מ), פרזול וחומרים. משמש כשאין למוצר שורות בלשונית "תבניות חיתוך".
// [סוג, חלק, כמות, נוסחת אורך, נוסחת רוחב, עובי, חומר, הערה]. חומר "עץ" = העץ של ההזמנה. רוחב ≥ 200 מ"מ = פלטה (מודבקת / לוח).
// ⚠ תבניות התחלתיות: לבדוק מול בנייה אמיתית. לעריכה: שורש → "הוספת תבניות מוכנות ללשונית תבניות חיתוך", ואז לתקן שם.
const GLUE_IN = ['חומר', 'דבק עץ לפנים (D2)', 1, '', '', '', '', 'בקבוק 500 מ"ל'];
const GLUE_OUT = ['חומר', 'דבק עץ לחוץ (D3)', 1, '', '', '', '', 'בקבוק 500 מ"ל'];
const DEFAULT_CUTS = {
  'balcony-bench': [
    ['חלק', 'רגל', 4, 'H-22', '45', 45, 'עץ', 'חתך 45×45'],
    ['חלק', 'דופן צד', 2, 'W-90', '300', 18, 'עץ', 'בין הרגליים'],
    ['חלק', 'חזית / גב', 2, 'L-90', '300', 18, 'עץ', ''],
    ['חלק', 'סרגל לרצפה', 2, 'L-126', '20', 20, 'עץ', 'מודבק ומוברג לחזית ולגב מבפנים'],
    ['חלק', 'רצפה', 1, 'L-126', 'W-126', 18, 'עץ', 'עם 4 חורי ניקוז Ø8'],
    ['חלק', 'פס ציר', 1, 'L-90', '60', 22, 'עץ', 'מוברג לגב'],
    ['חלק', 'דק מכסה', 3, 'L', '(W-10)/3', 22, 'עץ', 'מרווח 5 מ"מ בין דקים'],
    ['פרזול', 'ציר מכסה עם בלם', 2, '', '', '', '', 'נירוסטה'],
    ['פרזול', 'ברגי נירוסטה 4×40', 60, '', '', '', '', ''],
    GLUE_OUT],
  'oak-bed': [
    ['חלק', 'רגל', 4, 'H', '70', 70, 'עץ', 'חתך 70×70'],
    ['חלק', 'קורת צד', 2, 'L-140', '150', 28, 'עץ', 'בין הרגליים, בברגי מיטה'],
    ['חלק', 'קורת ראש / רגליים', 2, 'W-140', '150', 28, 'עץ', ''],
    ['חלק', 'סרגל נשיאה לדקים', 2, 'L-140', '30', 30, 'עץ', 'בצד הפנימי של קורות הצד, 20 מ"מ מתחת לקצה העליון'],
    ['חלק', 'קורת אמצע', 1, 'L-140', '100', 40, 'עץ', 'באמצע הרוחב'],
    ['חלק', 'רגל תמיכה לאמצע', 2, 'H-150', '70', 70, 'עץ', 'מתחת לקורת האמצע'],
    ['חלק', 'דק', 14, 'W-170', '80', 18, 'עץ', 'מרווח כ-60 מ"מ בין דקים'],
    ['פרזול', 'בורג מיטה M8×150 + אום חבית', 8, '', '', '', '', ''],
    ['פרזול', 'ברגי עץ 4×30', 56, '', '', '', '', '2 בכל קצה דק'],
    ['פרזול', 'ברגי עץ 5×60', 16, '', '', '', '', 'לסרגלים ולקורת האמצע'],
    GLUE_IN],
  'oak-nightstand': [
    ['חלק', 'רגל', 4, 'H-22', '40', 40, 'עץ', ''],
    ['חלק', 'סינר צד', 2, 'W-80', '120', 20, 'עץ', ''],
    ['חלק', 'סינר גב', 1, 'L-80', '120', 20, 'עץ', ''],
    ['חלק', 'פס חזית', 2, 'L-80', '40', 20, 'עץ', 'מעל ומתחת למגירה'],
    ['חלק', 'משטח', 1, 'L', 'W', 22, 'עץ', 'קצוות מעוגלים R2'],
    ['חלק', 'מדף תחתון', 1, 'L-80', 'W-80', 18, 'עץ', 'נח על הסרגלים'],
    ['חלק', 'סרגל למדף', 2, 'W-80', '20', 20, 'עץ', ''],
    ['חלק', 'חזית מגירה', 1, 'L-84', '116', 20, 'עץ', 'מרווח 2 מ"מ מסביב'],
    ['חלק', 'דופן מגירה', 2, 'W-90', '100', 15, 'עץ', ''],
    ['חלק', 'גב מגירה', 1, 'L-136', '80', 15, 'עץ', ''],
    ['חלק', 'תחתית מגירה', 1, 'L-136', 'W-100', 6, 'דיקט', 'בחריץ בדפנות'],
    ['פרזול', 'זוג מסילות טריקה שקטה 250 מ"מ', 1, '', '', '', '', ''],
    ['פרזול', 'ידית', 1, '', '', '', '', ''],
    ['פרזול', 'אוזני חיבור למשטח (Z)', 6, '', '', '', '', ''],
    ['פרזול', 'ברגי עץ 4×40', 24, '', '', '', '', ''],
    GLUE_IN],
  'rail-table': [
    ['חלק', 'משטח', 1, 'L', 'W', 20, 'עץ', 'פינות מעוגלות R10'],
    ['חלק', 'סינר קדמי', 1, 'L-60', '60', 20, 'עץ', 'מסתיר את הצירים'],
    ['חלק', 'סרגל אחורי לווים', 1, 'L-100', '60', 20, 'עץ', ''],
    ['חלק', 'זרוע תמיכה', 2, 'W-60', '40', 30, 'עץ', 'מתקפלת'],
    ['פרזול', 'וו פלדה למעקה (נירוסטה / מגולוון)', 2, '', '', '', '', 'לפי עובי המעקה'],
    ['פרזול', 'תושבת מדף מתקפלת עם נעילה', 2, '', '', '', '', ''],
    ['פרזול', 'ציר נירוסטה', 2, '', '', '', '', ''],
    ['פרזול', 'ברגי נירוסטה 4×30', 30, '', '', '', '', ''],
    GLUE_OUT],
  'raised-planter': [
    ['חלק', 'רגל', 4, 'H', '45', 45, 'עץ', ''],
    ['חלק', 'לוח אורך', 6, 'L', '140', 20, 'עץ', '3 שורות בכל צד'],
    ['חלק', 'לוח רוחב', 6, 'W-40', '140', 20, 'עץ', 'בין לוחות האורך'],
    ['חלק', 'סרגל לתחתית', 2, 'L-130', '30', 30, 'עץ', 'בתחתית השורה הנמוכה'],
    ['חלק', 'דק תחתית', 5, 'W-80', '90', 20, 'עץ', 'מרווח 10 מ"מ לניקוז'],
    ['פרזול', 'ברגי נירוסטה 4×50', 72, '', '', '', '', ''],
    ['חומר', 'יריעה גינונית', 1, '', '', '', '', 'כ-1.5 מ"ר, מהודקת בסיכות'],
    ['חומר', 'סיכות נירוסטה לאקדח סיכות', 1, '', '', '', '', 'קופסה']],
  'privacy-screen': [
    ['חלק', 'עמוד מסגרת', 2, 'H', '40', 40, 'עץ', ''],
    ['חלק', 'קורת מסגרת', 2, 'L-80', '40', 40, 'עץ', 'למעלה ולמטה'],
    ['חלק', 'רפפה', 24, 'L-80', '45', 15, 'עץ', 'מרווח 25 מ"מ בין רפפות'],
    ['פרזול', 'ברגי נירוסטה 3.5×30', 96, '', '', '', '', ''],
    ['פרזול', 'ברגי נירוסטה 5×80', 8, '', '', '', '', 'למסגרת'],
    ['פרזול', 'זווית עיגון לקיר / רצפה', 4, '', '', '', '', ''],
    GLUE_OUT],
  'pergola': [
    ['חלק', 'עמוד', 4, 'H', '120', 120, 'עץ', ''],
    ['חלק', 'קורה ראשית', 2, 'L+300', '180', 60, 'עץ', 'בליטה 150 מ"מ בכל צד'],
    ['חלק', 'קורת גג', 7, 'W+300', '150', 45, 'עץ', 'מרווח שווה, כ-450 מ"מ'],
    ['חלק', 'זווית חיזוק', 4, '600', '90', 90, 'עץ', 'חיתוך 45° בשני הקצוות'],
    ['פרזול', 'בסיס עמוד מגולוון', 4, '', '', '', '', ''],
    ['פרזול', 'בורג קשירה M12×200 + אום ודסקית', 8, '', '', '', '', ''],
    ['פרזול', 'זווית חיבור לקורת גג', 14, '', '', '', '', ''],
    ['פרזול', 'ברגי עץ 6×100', 24, '', '', '', '', ''],
    ['פרזול', 'עוגן בטון M10', 16, '', '', '', '', '']],
  'step-stool': [
    ['חלק', 'רגל', 4, 'H-22', '40', 40, 'עץ', ''],
    ['חלק', 'סינר אורך', 2, 'L-80', '60', 20, 'עץ', 'למעלה'],
    ['חלק', 'סינר רוחב', 2, 'W-80', '60', 20, 'עץ', 'למעלה'],
    ['חלק', 'חיזוק אורך', 2, 'L-80', '40', 20, 'עץ', 'למטה'],
    ['חלק', 'חיזוק רוחב', 2, 'W-80', '40', 20, 'עץ', 'למטה'],
    ['חלק', 'מושב', 1, 'L', 'W', 22, 'עץ', 'קצוות מעוגלים R5'],
    ['פרזול', 'ברגי כיס 4×30', 32, '', '', '', '', ''],
    ['פרזול', 'ברגי עץ 4×40', 6, '', '', '', '', 'למושב, מלמטה'],
    GLUE_IN],
  'wall-shelf': [
    ['חלק', 'מדף', 1, 'L', 'W', 40, 'עץ', 'קדחים בגב לפי התושבת'],
    ['פרזול', 'תושבת נסתרת למדף צף', 1, '', '', '', '', 'באורך כ-10 ס"מ פחות מהמדף'],
    ['פרזול', 'דיבל + בורג 6×80', 6, '', '', '', '', 'לפי סוג הקיר']],
  'serving-board': [
    ['חלק', 'קרש', 1, 'L+20', 'W+20', 25, 'עץ', 'גולמי: לחתוך לצורה ולהקציע לעובי הסופי']],
  'coffee-table': [
    ['חלק', 'רגל', 4, 'H-25', '50', 50, 'עץ', ''],
    ['חלק', 'סינר אורך', 2, 'L-100', '90', 22, 'עץ', ''],
    ['חלק', 'סינר רוחב', 2, 'W-100', '90', 22, 'עץ', ''],
    ['חלק', 'שלב אורך למדף', 2, 'L-100', '50', 22, 'עץ', 'למטה'],
    ['חלק', 'שלב רוחב למדף', 2, 'W-100', '50', 22, 'עץ', 'למטה'],
    ['חלק', 'מדף תחתון', 1, 'L-100', 'W-100', 18, 'עץ', 'נח על השלבים'],
    ['חלק', 'משטח', 1, 'L', 'W', 25, 'עץ', 'פלטה מודבקת'],
    ['פרזול', 'אוזני חיבור למשטח (Z)', 8, '', '', '', '', ''],
    ['פרזול', 'ברגי כיס 4×40', 32, '', '', '', '', ''],
    GLUE_IN],
  'dining-table': [
    ['חלק', 'רגל', 4, 'H-30', '80', 80, 'עץ', ''],
    ['חלק', 'סינר אורך', 2, 'L-400', '110', 25, 'עץ', 'הרגליים 150 מ"מ פנימה מהקצה'],
    ['חלק', 'סינר רוחב', 2, 'W-260', '110', 25, 'עץ', 'הרגליים 90 מ"מ פנימה מהצד'],
    ['חלק', 'קורת אמצע', 1, 'W-260', '110', 25, 'עץ', 'באמצע האורך'],
    ['חלק', 'משטח', 1, 'L', 'W', 30, 'עץ', 'פלטה מודבקת מ-6–7 לוחות, סיבים לאורך'],
    ['פרזול', 'פינת חיזוק מתכת + בורג דו-תברוגי M10', 4, '', '', '', '', ''],
    ['פרזול', 'אוזני חיבור למשטח (Z)', 14, '', '', '', '', ''],
    ['פרזול', 'ברגי עץ 4×40', 30, '', '', '', '', ''],
    GLUE_IN]
};
const DEFAULT_CUTS_ALIAS = { 'pergola-kit': 'pergola', 'olive-board': 'serving-board', 'challah-board': 'serving-board', 'engraved-board': 'serving-board' };
function defaultTemplateRows_(productId, planId) {
  const key = [productId, planId].map(function (k) { k = String(k || '').trim(); return DEFAULT_CUTS[k] ? k : DEFAULT_CUTS_ALIAS[k]; }).filter(Boolean)[0];
  return key ? DEFAULT_CUTS[key] : null;
}
function rowsToTemplate_(rows) {
  return rows.map(function (r) { return { type: r[0], name: r[1], qty: r[2], lengthF: r[3], widthF: r[4], thickness: r[5], material: r[6], note: r[7] }; });
}
/** תבנית למוצר: מהלשונית "תבניות חיתוך" אם יש, אחרת תבנית מוכנה (לפי מזהה המוצר או תוכנית הבנייה). */
function templateFor_(productId, planId) {
  const fromSheet = loadTemplate_(productId);
  if (fromSheet.length) return { rows: fromSheet, source: 'sheet' };
  const d = defaultTemplateRows_(productId, planId);
  return d ? { rows: rowsToTemplate_(d), source: 'default' } : { rows: [], source: '' };
}

/* ======================= רשימת קניות, כמות גימור ושיוף (לוגיקה טהורה, נבדקת) ======================= */
const STOCK_LENGTHS_MM = [3000, 4000];   // אורכי קרש לקנייה: לכל חתך נבחר האורך שדורש הכי מעט עץ
const SAW_KERF_MM = 5;          // עובי מסור + יישור קצה
const PANEL_MIN_WIDTH_MM = 200; // מרוחב כזה: פלטה (מודבקת / לוח), לא קרש
/** חלוקת החלקים לקרשים לקנייה (First Fit Decreasing) + רשימת פלטות. parts: מ-computeCuts. */
function planBoards(parts, woodName, stockLens) {
  stockLens = (stockLens || STOCK_LENGTHS_MM).map(Number).filter(Boolean).sort(function (a, b) { return a - b; });
  const groups = {}, panels = [];
  parts.forEach(function (p) {
    const mat = !p.material || p.material === 'עץ' ? (woodName || 'עץ') : p.material;
    if (p.width === '' || Number(p.width) >= PANEL_MIN_WIDTH_MM || p.material === 'דיקט') {
      panels.push({ name: p.name, material: mat, qty: p.qty, length: p.length, width: p.width, thickness: p.thickness });
      return;
    }
    const key = mat + '|' + p.thickness + '|' + p.width;
    (groups[key] = groups[key] || { material: mat, thickness: p.thickness, width: p.width, pieces: [] });
    for (let i = 0; i < p.qty; i++) groups[key].pieces.push({ len: p.length, name: p.name });
  });
  const pack = function (pieces, stockLen) {
    const bins = [];
    pieces.slice().sort(function (a, b) { return b.len - a.len; }).forEach(function (pc) {
      const need = pc.len + SAW_KERF_MM;
      if (need > stockLen) {   // ארוך מהקרש: קורה מיוחדת, מעוגלת ל-30 ס"מ
        bins.push({ length: Math.ceil((pc.len + 50) / 300) * 300, used: need, cuts: [pc.len], special: true }); return;
      }
      let b = bins.filter(function (x) { return !x.special && x.length - x.used >= need; })[0];
      if (!b) { b = { length: stockLen, used: 0, cuts: [] }; bins.push(b); }
      b.used += need; b.cuts.push(pc.len);
    });
    return bins;
  };
  const boards = Object.keys(groups).map(function (k) {
    const g = groups[k];
    let bins = null, total = Infinity;
    stockLens.forEach(function (L) {   // האורך שדורש הכי מעט מטרים (בשוויון: הקצר)
      const b = pack(g.pieces, L), t = b.reduce(function (s, x) { return s + x.length; }, 0);
      if (t < total) { total = t; bins = b; }
    });
    return { material: g.material, thickness: g.thickness, width: g.width, count: bins.length,
      boards: bins.map(function (b) { return { length: b.length, cuts: b.cuts, waste: Math.max(0, b.length - b.used), special: !!b.special }; }) };
  });
  const panelArea = Math.round(panels.reduce(function (s, p) { return s + p.length * (Number(p.width) || 0) * p.qty; }, 0) * 1.1 / 10000) / 100;  // מ"ר +10%
  return { stockLens: stockLens, boards: boards, panels: panels, panelArea: panelArea };
}
/** שטח כל החלקים (כל הפאות) במ"ר. */
function surfaceArea(parts) {
  const mm2 = parts.reduce(function (s, p) {
    const l = Number(p.length) || 0, w = Number(p.width) || 0, t = Number(p.thickness) || 0;
    return s + 2 * (l * w + l * t + w * t) * (Number(p.qty) || 1);
  }, 0);
  return Math.round(mm2 / 10000) / 100;
}
// כיסוי משוער (מ"ר לליטר לשכבה) לפי שם הגימור. סדר הבדיקה חשוב.
const FINISH_COVERAGE = [
  [/אטום|solid|paint/i, 8, 'צבע אטום'], [/חצי שקוף|semi|stain|גוון/i, 12, 'צבע / שמן בגוון'], [/לכה|lacquer|varnish/i, 10, 'לכה'],
  [/שעווה|wax/i, 24, 'שמן־שעווה'], [/שמן|oil/i, 15, 'שמן'], [/.*/, 10, 'גימור']
];
/** כמות גימור: שטח × שכבות ÷ כיסוי, +15% פחת. ומה לקנות (פחית סטנדרטית). */
function finishAmount(area, finishName, coats) {
  coats = Number(coats) === 2 ? 2 : 1;
  const m = FINISH_COVERAGE.filter(function (x) { return x[0].test(String(finishName || '')); })[0];
  const perCoat = Math.ceil(area / m[1] * 1.15 * 20) / 20;          // ליטר, מעוגל ל-0.05
  const total = Math.round(perCoat * coats * 100) / 100;
  const cans = [0.25, 0.5, 0.75, 1, 2.5, 5];
  const can = cans.filter(function (c) { return c >= total; })[0];
  const buy = can ? (can < 1 ? (can * 1000) + ' מ"ל' : can + ' ליטר') : Math.ceil(total / 2.5) + ' × 2.5 ליטר';
  return { area: area, coverage: m[1], kind: m[2], coats: coats, perCoat: perCoat, total: total, buy: buy };
}
/** נייר שיוף: דסקיות לכל גריט לפי השטח (לפחות 2). קרש הגשה: גם 240. */
function sandingList(area, isBoard) {
  const n = Math.max(2, Math.ceil(area * 2));
  return (isBoard ? [80, 120, 180, 240] : [80, 120, 180]).map(function (g) { return { grit: g, discs: n }; });
}
/** הכול יחד לדף העבודה: חיתוכים, קרשים לקנייה, פלטות, גימור, שיוף. */
function workplanData(templateRows, L, W, H, wood, finishName, coats) {
  const cuts = computeCuts(templateRows, L, W, H);
  const area = surfaceArea(cuts.parts);
  const isBoard = cuts.parts.length === 1 && /קרש/.test(cuts.parts[0].name);
  return { cuts: cuts, buy: planBoards(cuts.parts, wood), area: area,
    finish: cuts.parts.length ? finishAmount(area, finishName, coats) : null, sanding: cuts.parts.length ? sandingList(area, isBoard) : [] };
}
/** תפריט: מוסיף ללשונית "תבניות חיתוך" תבנית מוכנה לכל מוצר שאין לו (לא משנה תבניות קיימות). */
function addDefaultTemplates() {
  const ss = SpreadsheetApp.getActive(), cuts = ss.getSheetByName(SHEETS.CUTS), prods = ss.getSheetByName(SHEETS.PRODUCTS);
  if (!cuts || !prods || prods.getLastRow() < 2) { notify_('אין מוצרים או לשונית "' + SHEETS.CUTS + '". הריצו קודם setup.'); return 0; }
  const have = cuts.getLastRow() > 1 ? cuts.getRange(2, 1, cuts.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); }) : [];
  const out = [], added = [];
  prods.getRange(2, 1, prods.getLastRow() - 1, PRODUCT_HEADERS.length).getValues().forEach(function (r) {
    const id = String(r[PCOL['מזהה מוצר']] || '').trim();
    if (!id || have.indexOf(id) > -1 || added.indexOf(id) > -1) return;
    const d = defaultTemplateRows_(id, r[PCOL['תוכנית בנייה']]);
    if (!d) return;
    added.push(id);
    d.forEach(function (x) { out.push([id].concat(x)); });
  });
  if (out.length) cuts.getRange(cuts.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
  notify_(added.length ? 'נוספו תבניות ל-' + added.length + ' מוצרים: ' + added.join(', ') + '. אפשר לערוך אותן בלשונית "' + SHEETS.CUTS + '".' : 'לכל המוצרים כבר יש תבנית (או שאין תבנית מוכנה למזהה).');
  return added.length;
}

/* ======================= קופונים, סכומים ואישור ======================= */
/** c: {code, active, type, value, from, until, max, used, min, appliesTo}. ctx: {productId, room, subtotal, now} */
function validateCoupon(c, ctx) {
  const now = ctx.now || new Date();
  // "פעיל": כן / V (תיבת סימון) / TRUE / yes
  const act = String(c.active === true ? 'כן' : c.active).trim().toLowerCase();
  if (['כן', 'true', 'yes', 'v', '✓', '1'].indexOf(act) === -1) return { ok: false, reason: 'inactive' };
  // תאריך מהגיליון: אובייקט תאריך, או טקסט בפורמט 31/12/2027 (יום/חודש/שנה)
  const day = function (d) {
    if (!d) return null;
    const m = typeof d === 'string' && d.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
    const x = m ? new Date(Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[2]) - 1, Number(m[1])) : new Date(d);
    return isNaN(x) ? null : new Date(x.getFullYear(), x.getMonth(), x.getDate());
  };
  const today = day(now), from = day(c.from), until = day(c.until);
  if (from && today < from) return { ok: false, reason: 'notyet' };
  if (until && today > until) return { ok: false, reason: 'expired' };
  if (c.max !== '' && c.max !== null && c.max !== undefined && Number(c.used || 0) >= Number(c.max)) return { ok: false, reason: 'used' };
  // "חל על": מזהי מוצרים ו/או קטגוריות, מופרדים בפסיק. קטגוריה בעברית ('מרפסת וגינה') או באנגלית ('outdoor')
  const norm = function (x) { x = String(x || '').trim(); return (ROOMS[x] || x).toLowerCase(); };
  const scope = String(c.appliesTo || '').split(/[,،;]/).map(norm).filter(String);
  if (scope.length && scope.indexOf(norm(ctx.productId)) === -1 && scope.indexOf(norm(ctx.room)) === -1) {
    const slugs = Object.keys(ROOMS).map(function (k) { return ROOMS[k]; });
    return { ok: false, reason: 'notapplicable', scope: scope.filter(function (x) { return slugs.indexOf(x) > -1; }).join(',') };
  }
  if (c.min && ctx.subtotal && Number(ctx.subtotal) < Number(c.min)) return { ok: false, reason: 'min', min: Number(c.min) };
  const ty = String(c.type || '').trim();
  const type = ty === 'אחוז' ? 'percent' : ty === 'סכום' ? 'amount' : ty === 'משלוח חינם' ? 'shipping' : '';
  if (!type) return { ok: false, reason: 'inactive' };
  const value = Number(c.value) || 0;
  const label = type === 'percent' ? value + '%' : type === 'amount' ? '₪' + value : 'משלוח חינם';
  return { ok: true, type: type, value: value, label: label };
}
/** מחיר, תווית הנחה ("10%", "₪200", "משלוח חינם") ודמי משלוח → סכומים */
/** כמות מהטופס: מספר שלם 1..CONFIG.MAX_QUANTITY (כל דבר אחר = 1, יותר מהמקסימום = המקסימום). */
function orderQty_(v) {
  // "2.0" / "2,0" → 2 and "1.5" → 1 (not 20 / 15); spaces and other text ignored; 0, negative or nothing → 1
  const m = String(v === undefined || v === null ? '' : v).replace(/\s/g, '').replace(',', '.').match(/^\+?(\d+(\.\d*)?)/);
  const n = m ? Math.floor(Number(m[1])) || 1 : 1;
  return Math.max(1, Math.min(Number(CONFIG.MAX_QUANTITY) || 10, n));
}
/** שם המוצר עם כמות, למיילים ולדוחות: "ספסל × 2" (כמות 1 = רק השם). */
function withQty_(name, qty) { qty = Number(qty) || 1; return qty > 1 ? name + ' × ' + qty : name; }
function computeTotal(price, discountLabel, shipping, assembly, finish) {
  price = Number(price) || 0; shipping = Number(shipping) || 0; assembly = Number(assembly) || 0; finish = Number(finish) || 0;
  let disc = 0; const d = String(discountLabel || '');
  if (/%$/.test(d)) disc = Math.round(price * parseFloat(d) / 100);
  else if (/^₪/.test(d)) disc = Math.min(price, parseFloat(d.slice(1)) || 0);
  else if (d === 'משלוח חינם') shipping = 0;
  // ההנחה חלה על מחיר המוצר בלבד (לא על הרכבה, גימור ומשלוח)
  return { price: price, discount: disc, shipping: shipping, assembly: assembly, finish: finish, total: price - disc + assembly + finish + shipping };
}
function findCoupon_(code) {
  code = String(code || '').trim().toUpperCase();
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.COUPONS);
  if (!code || !sh || sh.getLastRow() < 2) return null;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, COUPON_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[0]).trim().toUpperCase() === code) return { sheet: sh, row: i + 2,
      c: { code: r[0], active: r[1], type: r[2], value: r[3], from: r[4], until: r[5], max: r[6], used: r[7], min: r[8], appliesTo: r[9] } };
  }
  return null;
}
function releaseCoupon_(row) {
  const o = readOrder_(row);
  if (!o.coupon || o.released) return;
  const props = PropertiesService.getScriptProperties(), key = 'cpnUsed_' + o.id;
  // הזמנות חדשות: נספרו רק אם שולמו. הזמנות ישנות (לפני 28/12/2026) נספרו כבר בהזמנה.
  const counted = props.getProperty(key) || !couponPaidCounting_(o);
  if (counted) {
    const found = findCoupon_(o.coupon);
    if (found) found.sheet.getRange(found.row, 8).setValue(Math.max(0, (Number(found.c.used) || 0) - 1));
  }
  props.deleteProperty(key);
  SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS).getRange(row, COL['קופון שוחרר']).setValue(new Date());
}
/** קופון של הזמנה ששולמה → "נוצלו" +1 (פעם אחת). */
function countCouponUse_(row) {
  const o = readOrder_(row);
  if (!o.coupon || o.released || !couponPaidCounting_(o)) return false;
  const props = PropertiesService.getScriptProperties(), key = 'cpnUsed_' + o.id;
  if (props.getProperty(key)) return false;
  const found = findCoupon_(o.coupon);
  if (!found) return false;
  found.sheet.getRange(found.row, 8).setValue((Number(found.c.used) || 0) + 1);
  props.setProperty(key, String(Date.now()));
  return true;
}
/** הזמנה שנוצרה אחרי המעבר לספירה בתשלום (COUPON_COUNT_FROM). */
function couponPaidCounting_(o) {
  const d = o.date instanceof Date ? o.date : toDate_(o.date);
  return !d || d.getTime() >= COUPON_COUNT_FROM.getTime();
}
/** מייל ללקוח מיד עם קבלת ההזמנה: כל הפרטים + מה קורה עכשיו. נשלח רק אם הלקוח מילא מייל. */
function sendReceipt_(row) {
  if (!CONFIG.SEND_ORDER_RECEIPT) return;
  const o = readOrder_(row);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(o.email || ''))) return;
  const he = String(o.language || 'he') !== 'en';
  const money = function (n) { return '₪' + Number(n).toLocaleString('he-IL'); };
  const hasPrice = Number(o.price) > 0, hasShip = o.shipping !== '' && o.shipping !== null && o.shipping !== undefined;
  const t = computeTotal(o.price, o.discount, o.shipping, o.assemblyPrice, o.finishExtra);
  const size = [o.L, o.W, o.H].filter(function (x) { return x > 0; }).join(' × ');
  const zone = String(o.zone || '').split(' · ')[0];
  const tbd = he ? 'יאושר מולך' : 'to be confirmed';
  const lines = (he ? [
    ['מספר הזמנה', o.id], ['מוצר', withQty_(o.product, o.qty)], o.stock ? ['סוג', o.stock === 'מהמלאי' ? 'מהמלאי (מוכן בסדנה)' : 'ייצור חדש'] : null, size ? ['מידות', size + ' ס"מ'] : null,
    ['מחיר' + (o.assembly ? ' (קיט)' : '') + (o.qty > 1 ? ' · ' + o.qty + ' יחידות' : ''), hasPrice ? money(t.price) : tbd], o.assembly ? ['הרכבה', t.assembly ? money(t.assembly) : 'כלולה'] : null, finishLine_(o, true, money), o.coupon ? ['קופון', o.coupon + (t.discount ? ' (−' + money(t.discount) + ')' : ' (' + o.discount + ')')] : null,
    [o.delivery === 'איסוף עצמי' ? 'איסוף עצמי' : 'משלוח', (zone && o.delivery !== 'איסוף עצמי' ? zone + ' · ' : '') + (hasShip ? (t.shipping ? money(t.shipping) : 'חינם') : tbd)],
    ['סה"כ משוער', hasPrice && hasShip ? money(t.total) : tbd],
    ['שם', o.name], ['טלפון', o.phone], o.city ? ['עיר', o.city] : null, o.notes ? ['הערות', o.notes] : null
  ] : [
    ['Order number', o.id], ['Item', withQty_(o.product, o.qty)], o.stock ? ['Type', o.stock === 'מהמלאי' ? 'From stock (ready in the workshop)' : 'Made new for you'] : null, size ? ['Size', size + ' cm'] : null,
    ['Price' + (o.assembly ? ' (kit)' : '') + (o.qty > 1 ? ' · ' + o.qty + ' items' : ''), hasPrice ? money(t.price) : tbd], o.assembly ? ['Assembly', t.assembly ? money(t.assembly) : 'included'] : null, finishLine_(o, false, money), o.coupon ? ['Coupon', o.coupon + (t.discount ? ' (−' + money(t.discount) + ')' : ' (' + o.discount + ')')] : null,
    [o.delivery === 'איסוף עצמי' ? 'Pickup' : 'Delivery', (zone && o.delivery !== 'איסוף עצמי' ? zone + ' · ' : '') + (hasShip ? (t.shipping ? money(t.shipping) : 'free') : tbd)],
    ['Estimated total', hasPrice && hasShip ? money(t.total) : tbd],
    ['Name', o.name], ['Phone', o.phone], o.city ? ['City', o.city] : null, o.notes ? ['Notes', o.notes] : null
  ]).filter(Boolean);
  const next = he
    ? 'מה עכשיו? נבדוק את ההזמנה ונחזור אליך תוך יום עבודה. אחרי האישור יישלח אליך מייל עם הסכום הסופי וקישור לתשלום. עדיין לא חויבת בשום תשלום.'
    : 'What happens next? We’ll review your order and get back to you within one working day. Once confirmed, you’ll get an email with the final amount and a payment link. You have not been charged.';
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 12px">' + esc_(he ? 'קיבלנו את ההזמנה שלך, תודה!' : 'We’ve received your order, thank you!') + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    lines.map(function (l) { return '<tr><td style="color:#555;vertical-align:top">' + esc_(l[0]) + '</td><td>' + esc_(l[1]) + '</td></tr>'; }).join('') +
    '</table><p style="margin:16px 0 0">' + esc_(next) + '</p>' +
    (CONFIG.SITE_URL ? '<p style="margin:12px 0 0"><a href="' + esc_(CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id)) + '">' + esc_(he ? 'מה מצב ההזמנה שלי? (מספר הזמנה + טלפון)' : 'Check your order status (order number + phone)') + '</a></p>' : '') +
    '<p style="color:#555;font-size:13px">' + esc_(he ? 'לשאלות או לשינויים אפשר פשוט להשיב למייל הזה.' : 'Questions or changes? Just reply to this email.') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'קיבלנו את ההזמנה ' : 'Order received ') + o.id + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
}

function approveOrder_(row) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  if (!(Number(o.price) > 0)) {
    MailApp.sendEmail(owner_(), 'חסר מחיר בהזמנה ' + o.id, 'סימנת "' + CONFIG.APPROVED_STATUS + '" אבל עמודת המחיר ריקה. מלא מחיר ושנה שוב את הסטטוס ל"' + CONFIG.APPROVED_STATUS + '".');
    return;
  }
  const t = computeTotal(o.price, o.discount, o.shipping, o.assemblyPrice, o.finishExtra);
  sh.getRange(row, COL['סה"כ לתשלום (₪)']).setValue(t.total);
  if (!CONFIG.SEND_CUSTOMER_CONFIRMATION || o.confirmed) return;
  const he = String(o.language || 'he') !== 'en';
  const money = function (n) { return '₪' + Number(n).toLocaleString('he-IL'); };
  if (waOnce_(o, 'approved', [o.name, o.id, productShort_(o.product), money(t.total), payText_(o)])) { sh.getRange(row, COL['מייל אישור נשלח']).setValue(new Date()); return; }
  if (!o.email) return;
  const lines = he ? [
    ['מוצר', withQty_(o.product, o.qty)], ['מידות', o.L + ' × ' + o.W + ' × ' + o.H + ' ס"מ'], ['מחיר' + (o.assembly ? ' (קיט)' : '') + (o.qty > 1 ? ' · ' + o.qty + ' יחידות' : ''), money(t.price)],
    o.assembly ? ['הרכבה', t.assembly ? money(t.assembly) : 'כלולה'] : null, finishLine_(o, true, money),
    t.discount ? ['הנחה (' + o.coupon + ')', '−' + money(t.discount)] : null,
    o.delivery === 'איסוף עצמי' ? ['איסוף עצמי מהסדנה', 'ללא עלות'] : ['משלוח (' + (o.zone || '') + ')', t.shipping ? money(t.shipping) : 'כלול'],
    ['סה"כ לתשלום', money(t.total)], o.due ? ['מועד אספקה משוער', fmtDate_(o.due)] : null
  ] : [
    ['Item', withQty_(o.product, o.qty)], ['Size', o.L + ' × ' + o.W + ' × ' + o.H + ' cm'], ['Price' + (o.assembly ? ' (kit)' : '') + (o.qty > 1 ? ' · ' + o.qty + ' items' : ''), money(t.price)],
    o.assembly ? ['Assembly', t.assembly ? money(t.assembly) : 'included'] : null, finishLine_(o, false, money),
    t.discount ? ['Discount (' + o.coupon + ')', '−' + money(t.discount)] : null,
    o.delivery === 'איסוף עצמי' ? ['Pickup from the workshop', 'free'] : ['Delivery (' + (o.zone || '') + ')', t.shipping ? money(t.shipping) : 'included'],
    ['Total', money(t.total)], o.due ? ['Estimated delivery', fmtDate_(o.due)] : null
  ];
  const pay = payBlock_(o, he, t.total, money);
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 6px">' + esc_(he ? 'ההזמנה שלך אושרה' : 'Your order is confirmed') + '</h2>' +
    '<p style="margin:0 0 14px;color:#555">' + esc_((he ? 'מספר הזמנה ' : 'Order ') + o.id) + '</p><table cellpadding="6" style="border-collapse:collapse">' +
    lines.filter(Boolean).map(function (l, i, a) { return '<tr' + (i === a.length - 1 || /סה"כ|Total/.test(l[0]) ? ' style="font-weight:bold"' : '') + '><td style="color:#555">' + esc_(l[0]) + '</td><td>' + esc_(l[1]) + '</td></tr>'; }).join('') +
    '</table>' + pay + '<p style="color:#555;font-size:13px">' + esc_(he ? 'לשאלות אפשר פשוט להשיב למייל הזה.' : 'Questions? Just reply to this email.') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'אישור הזמנה ' : 'Order confirmation ') + o.id + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  sh.getRange(row, COL['מייל אישור נשלח']).setValue(new Date());
}

/* ======================= "מה מצב ההזמנה שלי?" (עמוד status.html באתר) ======================= */
// שלבים שהלקוח רואה. "בבירור" ו"ממתין לתשלום" מוצגים כשלב הקרוב; "נסגר" = נמסר.
const PUBLIC_STEPS = ['חדש', 'אושר', 'שולם', 'בייצור', 'מוכן למשלוח', 'נמסר'];
const STEP_OF = { 'חדש': 'חדש', 'בבירור': 'חדש', 'אושר': 'אושר', 'ממתין לתשלום': 'אושר', 'שולם': 'שולם', 'בייצור': 'בייצור', 'מוכן למשלוח': 'מוכן למשלוח', 'נמסר': 'נמסר', 'נסגר': 'נמסר', 'בוטל': 'בוטל' };
function phoneKey_(v) { const d = String(v || '').replace(/\D/g, ''); return d.length >= 7 ? d.slice(-9) : ''; }
/** מספר הזמנה + טלפון → סטטוס בלבד (בלי שם, כתובת או מחירים). הטלפון חייב להתאים (9 הספרות האחרונות). */
function orderStatus(id, phone) {
  id = String(id || '').trim().toUpperCase().replace(/\s+/g, '');
  if (/^\d{4}-\d+$/.test(id)) id = 'SH-' + id;      // '2026-0007' → 'SH-2026-0007'
  const key = phoneKey_(phone);
  if (!id || !key) return { ok: false, reason: 'missing' };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh || sh.getLastRow() < 2) return { ok: false, reason: 'notfound' };
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[COL['מספר הזמנה'] - 1]).trim().toUpperCase() !== id) continue;
    if (phoneKey_(String(r[COL['טלפון'] - 1]).replace(/^'/, '')) !== key) return { ok: false, reason: 'notfound' };   // לא מגלים שההזמנה קיימת
    const st = String(r[COL['סטטוס'] - 1] || 'חדש').trim(), step = STEP_OF[st] || 'חדש';
    // תאריך שהוקלד כטקסט (20/12/2026) נקרא גם הוא, כמו בעמודת הדחיפות
    const iso = function (v) { const d = toDate_(v); return d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') : ''; };
    return { ok: true, id: id, status: step, steps: PUBLIC_STEPS, product: withQty_(String(r[COL['מוצר'] - 1] || '').replace(/^'/, ''), r[COL['כמות'] - 1]), date: iso(r[COL['תאריך'] - 1]),
      due: iso(r[COL['תאריך אספקה'] - 1]), dueHour: dueHour_(toDate_(r[COL['תאריך אספקה'] - 1])), pickup: String(r[COL['אופן קבלה'] - 1]) === 'איסוף עצמי' };
  }
  return { ok: false, reason: 'notfound' };
}

/* ======================= תיקיית תמונות לכל הזמנה ======================= */
// בתוך תיקיית "תמונות מהסדנה" (CONFIG.ORDER_PHOTOS_FOLDER_ID): תיקייה "<מספר הזמנה> · <מוצר> · <שם>" לכל הזמנה,
// והקישור אליה נכתב בעמודה "תמונות מהסדנה". מעלים לשם תמונות; ב"בייצור" הן נשלחות ללקוח.
const PHOTO_LIMITS = { COUNT: 6, FILE_MB: 10, TOTAL_MB: 20 };
let PHOTOS_ROOT_ERROR = '';
function photosRoot_() {
  if (!CONFIG.ORDER_PHOTOS_FOLDER_ID) { PHOTOS_ROOT_ERROR = 'ORDER_PHOTOS_FOLDER_ID ריק בראש הקוד'; return null; }
  try { return DriveApp.getFolderById(CONFIG.ORDER_PHOTOS_FOLDER_ID); }
  catch (e) { console.error(e); PHOTOS_ROOT_ERROR = String(e && e.message || e); return null; }
}
/** מהתפריט: פותח תיקיות לכל ההזמנות הפתוחות שאין להן, ומראה מה קרה (כולל שגיאה, אם יש). */
function photoFoldersNow() {
  const n = ensureOrderPhotoFolders_();
  if (!photosRoot_()) { safeAlert_('אין גישה לתיקייה "תמונות מהסדנה" בדרייב (ID: ' + CONFIG.ORDER_PHOTOS_FOLDER_ID + ').\n' + PHOTOS_ROOT_ERROR + '\nבדוק שהתיקייה קיימת ושייכת לחשבון שמריץ את הקוד.'); return n; }
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues() : [];
  const open = rows.filter(function (r) { return String(r[COL['מספר הזמנה'] - 1] || '').trim() && CLOSED_STATUSES.indexOf(String(r[COL['סטטוס'] - 1]).trim()) === -1; }).length;
  safeAlert_(n ? 'נפתחו ' + n + ' תיקיות. הקישור לכל אחת בעמודה "תמונות מהסדנה".'
    : (open ? 'לכל ' + open + ' ההזמנות הפתוחות כבר יש תיקייה.' : 'אין הזמנות פתוחות (נמסר / נסגר / בוטל לא מקבלות תיקייה).'));
  return n;
}
/** התיקייה של ההזמנה (מזוהה לפי מספר ההזמנה בתחילת השם, גם אם שיניתם את המשך השם). create = לפתוח אם אין. */
function orderPhotoFolder_(o, create) {
  const root = photosRoot_(); if (!root || !o.id) return null;
  const id = String(o.id).trim(), it = root.getFolders();
  while (it.hasNext()) { const f = it.next(); const n = String(f.getName()); if (n === id || n.indexOf(id + ' ') === 0) return f; }
  if (!create) return null;
  const name = [id, productShort_(o.product), String(o.name || '').trim()].filter(String).join(' · ');
  return root.createFolder(name);
}
/** הקישור לתיקיית התמונות של השורה: מהעמודה "תמונות מהסדנה", ואם אין, פותח תיקייה וכותב את הקישור. '' = אין תיקייה ראשית. */
function photoFolderForRow_(sh, row) {
  const cell = String(sh.getRange(row, COL['תמונות מהסדנה']).getValue() || '');
  const m = cell.match(/https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/[\w-]+/);
  if (m) return m[0];
  const f = orderPhotoFolder_(readOrder_(row), true);
  if (!f) return '';
  sh.getRange(row, COL['תמונות מהסדנה']).setValue(f.getUrl() + (cell.trim() ? '\n' + cell.trim() : ''));
  return f.getUrl();
}
/** תמונת QR (PNG) לקישור. נוצרת ב-quickchart.io; התיקייה פרטית, כך שהקישור לבדו לא פותח אותה לאחרים. */
function qrUrl_(text) { return 'https://quickchart.io/qr?size=300&margin=1&text=' + encodeURIComponent(text); }
/** וואטסאפ אליך על הזמנה חדשה (הגדרות → "וואטסאפ אליי על הזמנה חדשה (טלפון)"). */
function waOwnerNewOrder_(o, folderUrl) {
  const to = String(settingsMap_()['וואטסאפ אליי על הזמנה חדשה (טלפון)'] || '').trim();
  if (!to || !kapsoKey_()) return false;
  const link = folderUrl || SpreadsheetApp.getActive().getUrl();
  const r = waSendTemplate_(to, WA_TEMPLATES.new_order_owner.name, [o.id, withQty_(productShort_(o.product), o.qty), o.name + (o.phone ? ' · ' + o.phone : ''), link]);
  if (!r.ok) { try { addInternalNote_(SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS), o.row, 'וואטסאפ "הזמנה חדשה" אליך לא נשלח (' + r.error + ')'); } catch (e) { console.error(e); } }
  return r.ok;
}
/** לכל הזמנה פתוחה בלי קישור בעמודה "תמונות מהסדנה": פותח תיקייה וכותב את הקישור. מחזיר כמה נפתחו. */
function ensureOrderPhotoFolders_() {
  if (!photosRoot_()) return 0;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  let n = 0;
  vals.forEach(function (r, i) {
    const id = String(r[COL['מספר הזמנה'] - 1] || '').trim(), cell = String(r[COL['תמונות מהסדנה'] - 1] || '').trim();
    if (!id || /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(cell) || CLOSED_STATUSES.indexOf(String(r[COL['סטטוס'] - 1]).trim()) !== -1) return;
    try {
      const f = orderPhotoFolder_(readOrder_(i + 2), true);
      if (f) { sh.getRange(i + 2, COL['תמונות מהסדנה']).setValue(f.getUrl() + (cell ? '\n' + cell : '')); n++; }
    } catch (e) { console.error(e); }
  });
  return n;
}
/** תמונות מתיקיית ההזמנה (קבצי תמונה בלבד, החדשות בסוף לפי שם) → [{ name, blob }], עד המגבלות. */
function folderPhotos_(o) {
  const f = orderPhotoFolder_(o, false); if (!f) return [];
  const files = [], it = f.getFiles();
  while (it.hasNext()) { const x = it.next(); if (/^image\//.test(String(x.getMimeType()))) files.push(x); }
  files.sort(function (a, b) { return String(a.getName()).localeCompare(String(b.getName())); });
  const out = []; let total = 0;
  files.forEach(function (x) {
    const mb = (Number(x.getSize()) || 0) / 1048576;
    if (out.length >= PHOTO_LIMITS.COUNT || mb > PHOTO_LIMITS.FILE_MB || total + mb > PHOTO_LIMITS.TOTAL_MB) return;
    total += mb; out.push({ name: x.getName(), blob: x.getBlob(), id: x.getId ? x.getId() : '' });
  });
  return out;
}

/* ======================= "בייצור" → מייל ללקוח עם תמונות מהסדנה ======================= */
/** קישור לתמונה → כתובת שאפשר להציג במייל. קישורי דרייב (file/d/ID או open?id=ID) הופכים לתמונה מוקטנת; הקובץ צריך להיות משותף "כל מי שיש לו את הקישור". */
function photoUrls_(cell) {
  return String(cell || '').split(/[\s,]+/).filter(function (u) { return /^https?:\/\//.test(u) && !/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(u); }).map(function (u) {
    const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{10,})/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200' : u;
  }).slice(0, 6);
}
function productionUpdateForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== SHEETS.ORDERS) { safeAlert_('יש לעמוד על שורה בלשונית "' + SHEETS.ORDERS + '".'); return; }
  productionUpdate_(sh.getActiveRange().getRow(), true);
}
/** manual = נשלח מהתפריט (גם שוב, גם בלי שינוי סטטוס). אוטומטי = רק פעם אחת, ורק כשיש תמונות. */
function productionUpdate_(row, manual) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(o.email || ''))) { if (manual) safeAlert_('אין כתובת מייל תקינה בהזמנה ' + o.id + '.'); return; }
  if (!manual && o.productionSent) return;
  // תמונות: מתיקיית ההזמנה בדרייב (מצורפות למייל) + קישורים לתמונות בעמודה, עד 6 בסך הכול
  let files = [];
  try { files = folderPhotos_(o); } catch (e) { console.error(e); }
  const photos = photoUrls_(o.photos).slice(0, Math.max(0, PHOTO_LIMITS.COUNT - files.length));
  if (!files.length && !photos.length) { notify_('הזמנה ' + o.id + ': אין תמונות בתיקייה של ההזמנה (או בעמודה "תמונות מהסדנה"), לא נשלח מייל. אחרי שמעלים: שורש → שליחת תמונות מהסדנה ללקוח.'); return; }
  const inline = {}, imgs = [];
  files.forEach(function (f, i) { const cid = 'photo' + (i + 1); inline[cid] = f.blob; imgs.push({ src: 'cid:' + cid, href: '' }); });
  photos.forEach(function (u) { imgs.push({ src: u, href: u }); });
  const he = String(o.language || 'he') !== 'en';
  const statusLink = CONFIG.SITE_URL ? CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id) : '';
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(he ? 'התחלנו לבנות את ה' + o.product + ' שלך' : 'We’ve started building your ' + o.product) + '</h2>' +
    '<p style="margin:0 0 14px">' + esc_(he ? 'אלה תמונות של הרהיט שלך עצמו, בעבודה בסדנה. נעדכן כשהוא מוכן.' : 'These photos show your own piece, being made in the workshop. We’ll let you know when it’s ready.') + '</p>' +
    imgs.map(function (m, i) {
      const img = '<img src="' + esc_(m.src) + '" alt="' + esc_((he ? 'הרהיט שלך בסדנה, תמונה ' : 'Your piece in the workshop, photo ') + (i + 1)) + '" style="max-width:100%;width:560px;border-radius:10px;display:block">';
      return '<p style="margin:0 0 12px">' + (m.href ? '<a href="' + esc_(m.href) + '">' + img + '</a>' : img) + '</p>';
    }).join('') +
    '<p style="color:#555;font-size:13px">' + esc_((he ? 'מספר הזמנה ' : 'Order ') + o.id) +
    (statusLink ? ' · <a href="' + esc_(statusLink) + '">' + esc_(he ? 'מה מצב ההזמנה שלי?' : 'Check my order status') + '</a>' : '') + '</p>' +
    '<p style="color:#555;font-size:13px">' + esc_(he ? 'לשאלות אפשר פשוט להשיב למייל הזה.' : 'Questions? Just reply to this email.') + '</p></div>';
  const opts = { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() };
  if (files.length) opts.inlineImages = inline;
  MailApp.sendEmail(o.email, (he ? 'הרהיט שלך בעבודה: ' : 'Your piece in the workshop: ') + o.product + ' — ' + CONFIG.BUSINESS_NAME, '', opts);
  sh.getRange(row, COL['מייל ייצור נשלח']).setValue(new Date());
  notify_('נשלח מייל עם ' + imgs.length + ' תמונות ל' + o.name + ' (' + o.id + ').');
}

/* ======================= מעקב הזמנות: דחיפות, תאריכי שלבים, תזכורות, מייל בוקר ======================= */
const CLOSED_STATUSES = ['נמסר', 'נסגר', 'בוטל'];
const WAITING_PAY_STATUSES = ['אושר', 'ממתין לתשלום'];
// סטטוס → העמודה שבה נרשם התאריך. "ממתין לתשלום" / "נסגר" ממלאים רק אם ריק (אחרי "אושר" / "נמסר").
const STATUS_DATE_COL = { 'אושר': 'תאריך אושר', 'ממתין לתשלום': 'תאריך אושר', 'שולם': 'תאריך שולם', 'בייצור': 'תאריך בייצור',
  'מוכן למשלוח': 'תאריך מוכן למשלוח', 'נמסר': 'תאריך נמסר', 'נסגר': 'תאריך נמסר' };
const STATUS_DATE_IF_EMPTY = { 'ממתין לתשלום': true, 'נסגר': true };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// הזמנה ששולמה / בייצור בלי "תאריך אספקה": התא אדום ו"דחיפות" = "📅 לקבוע תאריך אספקה"
const NEEDS_DUE_STATUSES = ['שולם', 'בייצור'];
// "תאריך אספקה" עם היום בשבוע (בגיליון בעברית: "יום א׳ 20/12/2026")
// תאריך אספקה עם יום ושעה משוערת: "יום א׳ 20/12/2026 14:00". 00:00 = בלי שעה (לא נאמר ללקוח).
const DUE_FORMAT = 'ddd dd/MM/yyyy HH:mm';
const HE_DAYS = ['יום א׳', 'יום ב׳', 'יום ג׳', 'יום ד׳', 'יום ה׳', 'יום ו׳', 'שבת'];
/** 20/12/2026 → "יום א׳ 20/12/2026" (לפי אזור הזמן של הסקריפט) */
function dayDate_(d) {
  if (!(d instanceof Date)) return fmtDate_(d);
  let wd = d.getDay();
  try { const u = Number(Utilities.formatDate(d, Session.getScriptTimeZone(), 'u')); if (u >= 1 && u <= 7) wd = u % 7; } catch (e) { /* no time zone */ }
  return HE_DAYS[wd] + ' ' + fmtDate_(d);
}
/** שעה משוערת "14:00" אם יש בתאריך שעה (לא 00:00), אחרת ''. */
function dueHour_(d) {
  if (!(d instanceof Date) || (d.getHours() === 0 && d.getMinutes() === 0)) return '';
  return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}
/** "יום א׳ 20/12/2026 בשעה 14:00" (או בלי השעה). */
function dueText_(d, en) {
  const h = dueHour_(d);
  if (en) { let t; try { t = Utilities.formatDate(d, Session.getScriptTimeZone(), 'EEEE dd/MM/yyyy'); } catch (e) { t = fmtDate_(d); } return t + (h ? ' at ' + h : ''); }
  return dayDate_(d) + (h ? ' בשעה ' + h : '');
}
function money_(x) { return '₪' + Math.round(Number(x) || 0).toLocaleString('en-US'); }

/** תאריך מתא (Date או טקסט dd/MM/yyyy או yyyy-MM-dd) → Date, או null */
function toDate_(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  const s = String(v === null || v === undefined ? '' : v).trim();
  // גם עם שם יום לפני ("יום ג׳ 22/12/2026 14:00"), שנה בשתי ספרות, "בשעה", ושעה בלי דקות ("14")
  let m = s.match(/(?:^|[^\d])(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?![\d])(?:[^\d]{1,8}?(\d{1,2})(?::(\d{2}))?(?![\d\/.]))?/);
  if (m) { const y = m[3].length === 2 ? 2000 + +m[3] : +m[3], h = m[4] === undefined ? 0 : +m[4], mi = +(m[5] || 0);
    if (+m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 && h < 24 && mi < 60) return new Date(y, +m[2] - 1, +m[1], h, mi); }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  return null;
}
/** תאריך אספקה שהוקלד כטקסט (למשל "ג׳ 22/12/2026 14:00") → תאריך אמיתי בתא. */
function fixDueCell_(range) {
  const v = range.getValue();
  if (v instanceof Date || String(v || '').trim() === '') return false;
  const d = toDate_(v);
  if (!d) return false;
  range.setValue(d).setNumberFormat(DUE_FORMAT);
  return true;
}
/** כמה ימים (לפי לוח השנה) מ-a עד b. b מחר = 1, b אתמול = -1. */
function dayDiff_(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5); }
function daysWord_(n) { return n === 1 ? 'יום' : n === 2 ? 'יומיים' : n + ' ימים'; }
function productShort_(v) { return String(v || '').replace(/^'/, '').replace(/\s*\([^)]*\)\s*$/, '').trim(); }

// "תקוע בשלב": מאיזה תאריך נספר כל שלב. "חדש" / "בבירור" נספרים מתאריך ההזמנה (אין עמודת תאריך ל"בבירור").
const STEP_SINCE = { 'חדש': ['תאריך'], 'בבירור': ['תאריך'], 'אושר': ['תאריך אושר', 'מייל אישור נשלח'], 'ממתין לתשלום': ['תאריך אושר', 'מייל אישור נשלח'],
  'שולם': ['תאריך שולם'], 'בייצור': ['תאריך בייצור'], 'מוכן למשלוח': ['תאריך מוכן למשלוח', 'מייל מוכן נשלח'] };
const STUCK_DEFAULT = 'חדש 1, בבירור 3, שולם 3, בייצור 21';
/** 'חדש 1, בבירור 3' → { 'חדש': 1, 'בבירור': 3 }. שלב לא מוכר / בלי מספר = מתעלמים. */
function parseStuckLimits(v) {
  const out = {};
  String(v === null || v === undefined ? '' : v).split(/[,;\n،]+/).forEach(function (part) {
    const m = part.trim().match(/^(.+?)\s*[:=\-–]?\s*(\d+)\s*(?:ימים|יום)?$/);
    if (!m) return;
    const name = m[1].trim().replace(/^"|"$/g, '');
    if (STEP_SINCE[name]) out[name] = Number(m[2]);
  });
  return out;
}
/** הזמנה תקועה בשלב שלה יותר מהמגבלה → { status, days }, אחרת null */
function stuckOf(r, now, limits) {
  const status = orderCell_(r, 'סטטוס') || 'חדש';
  if (!limits || !(status in limits) || !STEP_SINCE[status]) return null;
  let since = null;
  STEP_SINCE[status].some(function (h) { since = toDate_(r[COL[h] - 1]); return !!since; });
  if (!since) return null;
  const d = dayDiff_(since, now);
  return d > limits[status] ? { status: status, days: d } : null;
}

/** דחיפות של שורת הזמנה → { level: 'red' | 'orange' | 'blue' | 'grey' | '', label }. limits = מגבלות "תקוע בשלב" (לא חובה). */
function urgencyOf(r, now, limits) {
  const status = orderCell_(r, 'סטטוס') || 'חדש';
  const refund = refundDue(r);
  if (refund !== null) return { level: 'red', refund: true, label: '💸 להחזיר ' + money_(refund) };
  if (CLOSED_STATUSES.indexOf(status) !== -1) return { level: '', label: '' };
  const stuck = stuckOf(r, now, limits);
  const stuckU = stuck ? { level: 'orange', stuck: true, label: '⏳ תקוע ' + daysWord_(stuck.days) + ' ב-' + stuck.status } : null;
  const pickup = orderCell_(r, 'אופן קבלה') === 'איסוף עצמי';
  if (status === CONFIG.READY_STATUS && pickup) return stuckU || { level: 'grey', label: '⚪ ממתין לאיסוף' + waitText_(r, now, ['תאריך מוכן למשלוח', 'מייל מוכן נשלח'], 'תזכורת איסוף נשלחה') };
  const due = toDate_(r[COL['תאריך אספקה'] - 1]);
  if (due) {
    const d = dayDiff_(now, due);
    if (d < 0) return { level: 'red', label: '🔴 באיחור ' + daysWord_(-d) };
    if (d === 0) return { level: 'red', label: '🔴 אספקה היום' };
    if (d === 1) return { level: 'red', label: '🔴 אספקה מחר' };
    if (d <= 3) return { level: 'red', label: '🔴 אספקה בעוד ' + daysWord_(d) };
  }
  if (workplanMissing(r, now)) return { level: 'orange', workplan: true, label: '⚠️ דף עבודה לא נוצר' };
  if (stuckU) return stuckU;
  if (due) { const d = dayDiff_(now, due); if (d <= 7) return { level: 'orange', label: '🟠 אספקה בעוד ' + daysWord_(d) }; }
  if (status === CONFIG.READY_STATUS) return { level: 'blue', deliver: true, label: '🚚 לתאם משלוח' };   // מוכן, משלוח, בלי תאריך קרוב
  if (!due && NEEDS_DUE_STATUSES.indexOf(status) !== -1) return { level: 'orange', noDate: true, label: '📅 לקבוע תאריך אספקה' };
  if (status === 'חדש') return { level: 'blue', label: '🔵 חדש' };
  if (WAITING_PAY_STATUSES.indexOf(status) !== -1) return { level: 'grey', label: '⚪ ממתין לתשלום' + waitText_(r, now, ['תאריך אושר', 'מייל אישור נשלח'], 'תזכורת תשלום נשלחה') };
  return { level: '', label: '' };
}
/** ' 6 ימים · תזכורת נשלחה' לתוויות ⚪: כמה ימים מהתאריך הראשון שקיים ב-sinceCols, ואם נשלחה תזכורת. היום / בלי תאריך = בלי ימים. */
function waitText_(r, now, sinceCols, reminderCol) {
  let since = null;
  sinceCols.some(function (h) { since = toDate_(r[COL[h] - 1]); return !!since; });
  const d = since ? dayDiff_(since, now) : 0;
  return (d >= 1 ? ' ' + (d === 1 ? 'יום אחד' : daysWord_(d)) : '') + (orderCell_(r, reminderCol) ? ' · תזכורת נשלחה' : '');
}
/** דף העבודה עדיין "בהכנה…" יותר מ-30 דקות אחרי ההזמנה / התשלום → כנראה נכשל (מכסה של גוגל, שגיאה). */
const WORKPLAN_LATE_MIN = 30;
function workplanMissing(r, now) {
  if (orderCell_(r, 'דף עבודה') !== WORKPLAN_PENDING) return false;
  const times = [r[COL['תאריך'] - 1], r[COL['תאריך שולם'] - 1]].map(function (v) { return v instanceof Date && !isNaN(v) ? v.getTime() : 0; });
  const since = Math.max.apply(null, times);
  return since > 0 && now.getTime() - since > WORKPLAN_LATE_MIN * 60 * 1000;
}
/** סדר השלבים: מעבר לשלב מוקדם יותר ברשימת הסטטוסים (או יציאה מ"בוטל") = חזרה אחורה. */
function statusWentBack(oldValue, value) {
  const a = STATUSES.indexOf(String(oldValue || '').trim()), b = STATUSES.indexOf(String(value || '').trim());
  return a !== -1 && b !== -1 && b < a;
}
/** חלון בגיליון: "SH-… חזרה מ-נמסר ל-בייצור. מיילים ללקוח לא נשלחו. לבטל?" כן = הסטטוס הקודם חוזר. בלי חלון (אין ממשק) = הודעה קטנה. */
function backwardsWarning_(sh, row, oldValue, value) {
  const id = String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim() || ('שורה ' + row);
  const msg = id + ' חזרה מ"' + oldValue + '" ל"' + value + '". מיילים ללקוח לא נשלחו.';
  let undo = false;
  try {
    const ui = SpreadsheetApp.getUi();
    undo = ui.alert('הסטטוס חזר שלב אחורה', msg + '\n\nלבטל את השינוי ולהחזיר ל"' + oldValue + '"?', ui.ButtonSet.YES_NO) === ui.Button.YES;
  } catch (e) { notify_(msg); return false; }
  if (!undo) return false;
  sh.getRange(row, COL['סטטוס']).setValue(oldValue);
  try { refreshOrderRow_(sh, row); } catch (e) { console.error(e); }
  notify_('השינוי בוטל: ' + id + ' חזרה ל"' + oldValue + '".');
  return true;
}
/** "זמן הכנה (שבועות)" מלשונית מוצרים → מספר שבועות (טווח "3–4" = 4, הגבוה). לא מספר = null. */
function makeWeeks(v) {
  const n = String(v === null || v === undefined ? '' : v).match(/\d+(?:\.\d+)?/g);
  if (!n) return null;
  const w = Math.max.apply(null, n.map(Number));
  return w > 0 && w <= 52 ? w : null;
}
/** "שולם" בלי תאריך אספקה: תאריך משוער = היום + זמן ההכנה של המוצר. הערה בהערות הפנימיות. אפשר לשנות בכל זמן. */
function fillDueDate_(sh, row) {
  const cell = sh.getRange(row, COL['תאריך אספקה']);
  if (String(cell.getValue() === null || cell.getValue() === undefined ? '' : cell.getValue()).trim()) return null;
  const product = getProduct_(String(sh.getRange(row, COL['מזהה מוצר']).getValue() || '').trim());
  if (!product || !product.weeks) return null;
  const paid = toDate_(sh.getRange(row, COL['תאריך שולם']).getValue()) || new Date();
  const due = new Date(paid.getFullYear(), paid.getMonth(), paid.getDate() + Math.round(product.weeks * 7));
  cell.setValue(due);
  addInternalNote_(sh, row, 'תאריך אספקה משוער לפי זמן הכנה ' + product.weeks + ' שבועות (אפשר לשנות)');
  return due;
}
function addInternalNote_(sh, row, text) {
  const c = sh.getRange(row, COL['הערות פנימיות']), v = String(c.getValue() || '').trim();
  c.setValue(noteDay_(new Date()) + ': ' + text + (v ? '\n' + v : ''));
}
/* ======================= תאריך לפני כל הערה פנימית ======================= */
// כותבים שורה חדשה בסוף "הערות פנימיות" → היא עוברת למעלה עם היום: "12/12: ביקש לדחות". תיקון של שורה קיימת = בלי שינוי.
const NOTE_DATE_RE = /^\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*:/;
function noteDay_(d) { try { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM'); } catch (e) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); } }
/** הטקסט החדש של התא אחרי עריכה, או null = לא לגעת. נבדק בטסטים. */
function datedNote(oldValue, value, now) {
  const o = String(oldValue === undefined || oldValue === null ? '' : oldValue).trim(), v = String(value === undefined || value === null ? '' : value).trim();
  if (!v || v === o) return null;
  let added;
  if (!o) added = v;
  else if (v.indexOf(o) === 0) added = v.slice(o.length).trim();
  else return null;                        // שינוי בתוך טקסט קיים (תיקון): לא נוגעים
  if (!added) return null;
  const lines = added.split(/\n+/).map(function (x) { return x.trim(); }).filter(String);
  const entry = NOTE_DATE_RE.test(lines[0]) ? lines.join(' · ') : noteDay_(now) + ': ' + lines.join(' · ');
  return entry + (o ? '\n' + o : '');
}
function dateNewNote_(range, oldValue, value) {
  const out = datedNote(oldValue, value, new Date());
  if (out !== null) range.setValue(out);
  return out;
}

/* ======================= מייל ללקוח כשנקבע / משתנה תאריך אספקה ======================= */
const DUE_EMAIL_STATUSES = ['שולם', 'בייצור', 'מוכן למשלוח'];
const DUE_EMAIL_WAIT_MIN = 5;   // ברירת מחדל; בהגדרות: "הודעת תאריך אספקה אחרי (דקות)"
/** כמה דקות לחכות אחרי השינוי האחרון בתאריך (0 = מיד). ריק / לא מספר = 5. */
function dueWaitMin(v) {
  const t = String(v === undefined || v === null ? '' : v).trim(), n = Number(t);
  return t !== '' && isFinite(n) && n >= 0 ? Math.min(Math.round(n), 1440) : DUE_EMAIL_WAIT_MIN;
}
function dueWait_() { try { return dueWaitMin(settingsMap_()['הודעת תאריך אספקה אחרי (דקות)']); } catch (e) { return DUE_EMAIL_WAIT_MIN; } }
/** עריכה ידנית של "תאריך אספקה": נרשם, וההודעה יוצאת כעבור X דקות מהשינוי האחרון (טעות שמתוקנת מהר לא נשלחת). 0 = מיד. */
function queueDueEmail_(sh, row) {
  const id = String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim();
  if (!id) return false;
  PropertiesService.getScriptProperties().setProperty('DUE_EDIT_' + id, String(Date.now()));
  const wait = dueWait_();
  if (wait === 0) { sendDueDateEmails(); return true; }
  // טריגר ישן שכבר רץ (או נתקע) נשאר ברשימה ומונע טריגר חדש → מוחקים תמיד ויוצרים חדש
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendDueDateEmails') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendDueDateEmails').timeBased().after(wait * 60 * 1000 + 30 * 1000).create();
  return true;
}
/** תפריט: למה הודעת תאריך האספקה לא נשלחה לשורה המסומנת, ואפשרות לשלוח עכשיו. */
function dueDateCheckForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== SHEETS.ORDERS) return safeAlert_('יש לעמוד על שורה בלשונית "' + SHEETS.ORDERS + '".');
  const row = sh.getActiveRange().getRow();
  if (row < 2) return safeAlert_('יש לעמוד על שורה של הזמנה.');
  const lines = dueDateCheck_(row);
  const ui = SpreadsheetApp.getUi();
  const ok = lines.every(function (l) { return l.indexOf('✗') !== 0; });
  const txt = lines.join('\n') + (ok ? '\n\nהכול תקין. לשלוח ללקוח עכשיו?' : '\n\nתקנו את השורות עם ✗ ונסו שוב.');
  if (!ok) return safeAlert_(txt);
  if (ui.alert('בדיקת תאריך אספקה', txt, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const id = String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim();
  try { PropertiesService.getScriptProperties().deleteProperty('DUE_EDIT_' + id); } catch (e) {}
  const sent = dueDateEmail_(row, true);
  const log = String(SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS).getRange(row, COL['הודעות וואטסאפ']).getValue() || '').split('\n')[0];
  safeAlert_(sent ? 'נשלח ✓' + (log ? '\n' + log : '') : 'לא נשלח ✗' + (log ? '\n' + log : ''));
}
/** רשימת הבדיקות (כל שורה מתחילה ב-✓ או ✗). נבדק בטסטים. */
function dueDateCheck_(row) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const r = sh.getRange(row, 1, 1, ORDER_HEADERS.length).getValues()[0];
  const out = [], v = function (good, okText, badText) { out.push(good ? '✓ ' + okText : '✗ ' + badText); };
  const st = orderCell_(r, 'סטטוס'), due = toDate_(r[COL['תאריך אספקה'] - 1]);
  const told = toDate_(r[COL['תאריך אספקה שנשלח ללקוח'] - 1]);
  const ch = channel_('delivery_date'), set = orderSettings_();
  v(set.dueEmail, 'הגדרות: "מייל תאריך אספקה ללקוח" = כן', 'הגדרות: "מייל תאריך אספקה ללקוח" = לא (זה מכבה גם את הוואטסאפ)');
  const rawDue = String(r[COL['תאריך אספקה'] - 1] === null || r[COL['תאריך אספקה'] - 1] === undefined ? '' : r[COL['תאריך אספקה'] - 1]).trim();
  if (due && !(r[COL['תאריך אספקה'] - 1] instanceof Date)) { try { fixDueCell_(sh.getRange(row, COL['תאריך אספקה'])); } catch (e) {} }
  v(!!due, 'יש תאריך אספקה: ' + (due ? dueText_(due) : ''), rawDue ? 'בתא "תאריך אספקה" כתוב "' + rawDue + '", וזה לא מזוהה כתאריך. כתבו למשל 22/12/2026 14:00' : 'אין תאריך אספקה בשורה');
  v(DUE_EMAIL_STATUSES.indexOf(st) !== -1, 'סטטוס: ' + st, 'סטטוס "' + st + '": נשלח רק בסטטוס ' + DUE_EMAIL_STATUSES.join(' / '));
  v(!(told && due && dayDiff_(told, due) === 0 && dueHour_(told) === dueHour_(due)), told ? 'תאריך אחר כבר נשלח (' + fmtDate_(told) + '), יישלח עדכון' : 'עוד לא נשלח תאריך ללקוח',
    'התאריך הזה כבר נשלח ללקוח (עמודה "תאריך אספקה שנשלח ללקוח"). שנו את התאריך או השעה, או מחקו את התא הזה');
  const mailOk = EMAIL_RE.test(orderCell_(r, 'אימייל').replace(/^'/, ''));
  if (ch !== 'מייל') {
    // בלי וואטסאפ תקין נשלח מייל במקומו → ⚠ (לא חוסם) כשיש מייל
    const n0 = out.length;
    v(set.whatsapp, 'הגדרות: "הודעות וואטסאפ ללקוח" = כן', 'הגדרות: "הודעות וואטסאפ ללקוח" = לא');
    v(orderCell_(r, 'עדכונים בוואטסאפ') === 'כן', 'הלקוח סימן עדכונים בוואטסאפ', 'עמודה "עדכונים בוואטסאפ" לא "כן"');
    v(String(orderCell_(r, 'שפה') || 'he') !== 'en', 'שפה: עברית', 'שפה: אנגלית (וואטסאפ רק בעברית)');
    v(waPhone_(orderCell_(r, 'טלפון')).length >= 11, 'טלפון תקין', 'טלפון חסר או לא תקין');
    v(!!kapsoKey_(), 'יש מפתח Kapso', 'חסר KAPSO_API_KEY ב-Script Properties');
    if (mailOk) for (let i = n0; i < out.length; i++) if (out[i].indexOf('✗') === 0) out[i] = '⚠' + out[i].slice(1) + ' → יישלח מייל במקום וואטסאפ';
  }
  if (ch !== 'וואטסאפ' || !waRowReady_(r, 'delivery_date')) v(mailOk, 'יש מייל תקין', 'אין מייל תקין ללקוח');
  out.push('ערוץ: ' + ch);
  return out;
}
/** האם לשלוח עכשיו? null = לא, 'new' = תאריך ראשון, 'changed' = התאריך השתנה. נבדק בטסטים. */
function dueEmailKind(r) {
  if (DUE_EMAIL_STATUSES.indexOf(orderCell_(r, 'סטטוס')) === -1) return null;
  if (!EMAIL_RE.test(orderCell_(r, 'אימייל').replace(/^'/, '')) && !waRowReady_(r, 'delivery_date')) return null;
  const due = toDate_(r[COL['תאריך אספקה'] - 1]);
  if (!due) return null;
  const told = toDate_(r[COL['תאריך אספקה שנשלח ללקוח'] - 1]);
  if (told && dayDiff_(told, due) === 0 && dueHour_(told) === dueHour_(due)) return null;   // אותו יום ואותה שעה = כבר נאמר
  return told ? 'changed' : 'new';
}
/** רץ מהטריגר: שולח לכל הזמנה שהתאריך שלה נערך לפני 5 דקות לפחות. עריכה טרייה יותר → טריגר נוסף. */
function sendDueDateEmails() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendDueDateEmails') ScriptApp.deleteTrigger(t); });
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), now = Date.now();
  const keys = Object.keys(all).filter(function (k) { return k.indexOf('DUE_EDIT_') === 0; });
  if (!keys.length) return 0;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const on = orderSettings_().dueEmail;
  const ids = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (x) { return String(x[0]).trim(); }) : [];
  let sent = 0, later = null;
  const waitMs = dueWait_() * 60 * 1000;
  keys.forEach(function (k) {
    const left = Number(all[k]) + waitMs - now;
    if (left > 0) { later = later === null ? left : Math.min(later, left); return; }
    props.deleteProperty(k);
    const i = ids.indexOf(k.slice('DUE_EDIT_'.length));
    if (!on || i === -1) return;
    try { if (dueDateEmail_(i + 2, false)) sent++; } catch (e) { console.error(e); }
  });
  if (later !== null) ScriptApp.newTrigger('sendDueDateEmails').timeBased().after(Math.max(60000, later + 30000)).create();
  return sent;
}
function dueDateEmail_(row, manual) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const r = sh.getRange(row, 1, 1, ORDER_HEADERS.length).getValues()[0];
  const kind = dueEmailKind(r);
  if (!kind) return false;
  const o = readOrder_(row), due = toDate_(r[COL['תאריך אספקה'] - 1]);
  const he = String(o.language || 'he') !== 'en', pr = productShort_(o.product);
  const pickup = String(o.delivery || '') === 'איסוף עצמי';
  let when;
  try { when = dueText_(due, !he); } catch (e) { when = fmtDate_(due); }
  const title = he ? (kind === 'changed' ? 'עדכון: ' : '') + (pickup ? 'ההזמנה תהיה מוכנה לאיסוף ב' : 'ההזמנה תימסר ב') + when
    : (kind === 'changed' ? 'Update: ' : '') + (pickup ? 'your order will be ready for pickup on ' : 'your order will be delivered on ') + when;
  const body = he ? 'שלום ' + o.name + ', ' + (kind === 'changed' ? 'התאריך עודכן: ' : '') + (pickup
      ? 'הזמנה ' + o.id + ' תהיה מוכנה לאיסוף בתאריך ' + when + '.'
      : 'הזמנה ' + o.id + ' מוכנה. השליח צפוי למסור אותה בתאריך ' + when + '.')
    : 'Hi ' + o.name + ', ' + (kind === 'changed' ? 'the date has changed: ' : '') + (pickup
      ? 'order ' + o.id + ' will be ready for pickup on ' + when + '.'
      : 'order ' + o.id + ' is ready. The courier expects to deliver it on ' + when + '.');
  const statusLink = CONFIG.SITE_URL ? CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id) : '';
  let viaWa = false;
  try { viaWa = waDue_(o, pickup, [o.name, o.id, dueText_(due)]); } catch (e) { console.error(e); }
  if (viaWa) { sh.getRange(row, COL['תאריך אספקה שנשלח ללקוח']).setValue(due); return true; }
  if (!EMAIL_RE.test(String(o.email || ''))) return false;
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(title) + '</h2><p style="margin:0 0 12px">' + esc_(body) + '</p>' +
    (statusLink ? '<p style="margin:0 0 12px"><a href="' + esc_(statusLink) + '">' + esc_(he ? 'מה מצב ההזמנה שלי?' : 'Check your order status') + '</a></p>' : '') +
    '<p style="color:#555;font-size:13px">' + esc_(he ? 'אם התאריך לא מתאים, פשוט להשיב למייל הזה.' : 'If the date doesn’t suit you, just reply to this email.') + '</p></div>';
  MailApp.sendEmail(o.email, title + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  sh.getRange(row, COL['תאריך אספקה שנשלח ללקוח']).setValue(due);
  notify_('נשלח ללקוח מייל עם תאריך האספקה (' + o.id + ', ' + fmtDate_(due) + ').');
  return true;
}

/* ======================= וואטסאפ ללקוח (Kapso) ======================= */
// עדכוני ההזמנה בוואטסאפ במקום מייל, ללקוח שסימן "עדכונים בוואטסאפ" והזמין בעברית, כשהגדרות → "הודעות וואטסאפ ללקוח" = כן.
// כל הודעה היא תבנית שאושרה ב-Meta (נוצרת ב-Kapso: WhatsApp → Templates). נכשל → מייל כרגיל + שורה ✗ ב"הודעות וואטסאפ".
// המפתח של Kapso נשמר רק ב-Apps Script: ⚙️ Project Settings → Script Properties → KAPSO_API_KEY.
const KAPSO_API = 'https://api.kapso.ai/meta/whatsapp/v24.0/';
// old = שם התבנית הקודמת (לפני הנוסח של 16/12). עד שתבנית _v2 מאושרת נשלחת הישנה, עם הערכים הישנים (oldVars).
const WA_TEMPLATES = {   // שם התבנית ב-Kapso + מה כל {{n}} (לפי הסדר)
  received:         { name: 'shoresh_order_received_v2', old: 'shoresh_order_received',    label: 'התקבלה',       vars: ['שם', 'מספר הזמנה'] },
  approved:         { name: 'shoresh_order_approved_v2', old: 'shoresh_order_approved',    label: 'אושרה',        vars: ['שם', 'מספר הזמנה', 'מוצר', 'סה"כ', 'אופן התשלום'] },
  payment_reminder: { name: 'shoresh_payment_reminder_v2', old: 'shoresh_payment_reminder',  label: 'תזכורת תשלום', vars: ['שם', 'מספר הזמנה', 'סה"כ', 'אופן התשלום'] },
  production:       { name: 'shoresh_in_production_v2', old: 'shoresh_in_production',     label: 'בייצור',       vars: ['שם', 'מספר הזמנה'] },
  production_photo: { name: 'shoresh_in_production_photo_v3', label: 'בייצור + תמונה', vars: ['שם', 'מוצר', 'מספר הזמנה', 'משפט תמונות'], header: 'image' },
  delivery_date:    { name: 'shoresh_delivery_date',     label: 'תאריך אספקה',  vars: ['שם', 'מספר הזמנה', 'תאריך'] },
  due_pickup:       { name: 'shoresh_due_pickup',        label: 'תאריך איסוף',  vars: ['שם', 'מספר הזמנה', 'תאריך ושעה'] },
  due_delivery:     { name: 'shoresh_due_delivery',      label: 'תאריך משלוח',  vars: ['שם', 'מספר הזמנה', 'תאריך ושעה'] },
  ready_pickup:     { name: 'shoresh_ready_pickup_v2', old: 'shoresh_ready_pickup',      label: 'מוכן לאיסוף',  vars: ['שם', 'מספר הזמנה', 'מוצר', 'כתובת', 'ימים ושעות איסוף'] },
  ready_delivery:   { name: 'shoresh_ready_delivery_v2', old: 'shoresh_ready_delivery',    label: 'מוכן למשלוח',  vars: ['שם', 'מספר הזמנה', 'מוצר', 'מועד המשלוח'] },
  pickup_reminder:  { name: 'shoresh_pickup_reminder_v2', old: 'shoresh_pickup_reminder',   label: 'תזכורת איסוף', vars: ['שם', 'מספר הזמנה', 'מוצר', 'כתובת'] },
  cancelled:        { name: 'shoresh_order_cancelled_v2', old: 'shoresh_order_cancelled',   label: 'בוטלה',        vars: ['שם', 'מספר הזמנה', 'החזר'] },
  new_order_owner:  { name: 'shoresh_new_order_owner',   label: 'הזמנה חדשה (אליך)', vars: ['מספר הזמנה', 'מוצר', 'לקוח', 'קישור לתיקייה'] },
  thanks:           { name: 'shoresh_thank_you_v2', old: 'shoresh_thank_you',         label: 'תודה',         vars: ['שם', 'רשתות', 'משפט ביקורת'] }
};
/** ערוץ לכל שלב (הגדרות → "ערוץ: …"). ready_pickup / ready_delivery = "מוכן". */
const WA_CHANNELS = ['וואטסאפ', 'מייל', 'שניהם'];
const WA_CHANNEL_ROWS = { received: 'ערוץ: התקבלה', approved: 'ערוץ: אושרה', payment_reminder: 'ערוץ: תזכורת תשלום', production: 'ערוץ: בייצור',
  delivery_date: 'ערוץ: תאריך אספקה', ready: 'ערוץ: מוכן', pickup_reminder: 'ערוץ: תזכורת איסוף', cancelled: 'ערוץ: ביטול', thanks: 'ערוץ: תודה' };
const WA_CHANNEL_DEFAULT = { received: 'שניהם', production: 'שניהם' };
function channelOf(kind, map) {
  const k = kind === 'ready_pickup' || kind === 'ready_delivery' ? 'ready' : kind === 'production_photo' ? 'production' : kind === 'due_pickup' || kind === 'due_delivery' ? 'delivery_date' : kind;
  const v = String((map || {})[WA_CHANNEL_ROWS[k]] === undefined ? '' : map[WA_CHANNEL_ROWS[k]]).trim();
  return WA_CHANNELS.indexOf(v) !== -1 ? v : (WA_CHANNEL_DEFAULT[k] || 'וואטסאפ');
}
function channel_(kind) { try { return channelOf(kind, settingsMap_()); } catch (e) { return channelOf(kind, {}); } }
function kapsoKey_() { try { return String(PropertiesService.getScriptProperties().getProperty('KAPSO_API_KEY') || '').trim(); } catch (e) { return ''; } }
/** האם ההזמנה מקבלת וואטסאפ: הגדרה = כן, הלקוח הסכים, עברית, טלפון תקין, ויש מפתח. */
function waAllowed(on, consent, lang, phone, hasKey) {
  return !!on && !!consent && String(lang || 'he') !== 'en' && waPhone_(phone).length >= 11 && !!hasKey;
}
function waReady_(o, kind) { return (!kind || channel_(kind) !== 'מייל') && waAllowed(orderSettings_().whatsapp, o.waConsent, o.language, o.phone, !!kapsoKey_()); }
function waRowReady_(r, kind) { return (!kind || channel_(kind) !== 'מייל') && waAllowed(orderSettings_().whatsapp, orderCell_(r, 'עדכונים בוואטסאפ') === 'כן', orderCell_(r, 'שפה'), orderCell_(r, 'טלפון'), !!kapsoKey_()); }
/** פרמטר לתבנית: בלי שורות חדשות / טאבים / רווחים כפולים (חוקי Meta), לא ריק. */
function waParam(v) { const t = String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/ {4,}/g, '   ').trim(); return (t || '-').slice(0, 900); }
function waPayload(to, templateName, vars, lang, imageId) {
  const body = { type: 'body', parameters: vars.map(function (v) { return { type: 'text', text: waParam(v) }; }) };
  const components = imageId ? [{ type: 'header', parameters: [{ type: 'image', image: { id: imageId } }] }, body] : [body];
  return { messaging_product: 'whatsapp', recipient_type: 'individual', to: to, type: 'template',
    template: { name: templateName, language: { code: lang || 'he' }, components: components } };
}
/** קוד השפה של התבניות ב-Kapso. נבדק לבד: "he" קודם; אם WhatsApp עונה שהתבנית לא קיימת בשפה הזו (132001),
 *  מנסים את הבאות ברשימה, וזו שעבדה נשמרת (Script Properties → WA_TEMPLATE_LANG) לפעמים הבאות. */
const WA_LANGS = ['he', 'iw', 'he_IL', 'en_US', 'en', 'en_GB'];
function waLangOrder() {
  let saved = '';
  try { saved = String(PropertiesService.getScriptProperties().getProperty('WA_TEMPLATE_LANG') || '').trim(); } catch (e) { saved = ''; }
  return saved ? [saved].concat(WA_LANGS.filter(function (l) { return l !== saved; })) : WA_LANGS.slice();
}
/** שליחת תבנית דרך Kapso → { ok, id, error } */
function waSendTemplate_(phone, templateName, vars, imageId) {
  const key = kapsoKey_();
  if (!key) return { ok: false, error: 'חסר KAPSO_API_KEY ב-Script Properties' };
  const to = waPhone_(phone);
  if (to.length < 11) return { ok: false, error: 'מספר טלפון לא תקין' };
  if (CONFIG.KAPSO_BUSINESS_PHONE && to === CONFIG.KAPSO_BUSINESS_PHONE) return { ok: false, error: 'זה מספר הוואטסאפ של העסק עצמו; אי אפשר לשלוח אליו. לבדיקה: מספר אחר' };
  const langs = waLangOrder();
  let r = null;
  for (let i = 0; i < langs.length; i++) {
    r = waPost_(key, to, templateName, vars, langs[i], imageId);
    if (r.ok) {
      if (i > 0) { try { PropertiesService.getScriptProperties().setProperty('WA_TEMPLATE_LANG', langs[i]); } catch (e) { console.error(e); } }
      return r;
    }
    if (r.code !== 132001) return r;          // שגיאה אחרת: לא מנסים שפות נוספות
  }
  r.error += ' (נוסו השפות: ' + langs.join(', ') + ')';
  return r;
}
function waPost_(key, to, templateName, vars, lang, imageId) {
  let res;
  try {
    res = UrlFetchApp.fetch(KAPSO_API + kapsoPhoneId_() + '/messages', { method: 'post', contentType: 'application/json',
      headers: { 'X-API-Key': key }, payload: JSON.stringify(waPayload(to, templateName, vars, lang, imageId)), muteHttpExceptions: true });
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  const code = res.getResponseCode();
  let j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) { j = {}; }
  if (code >= 200 && code < 300 && j.messages && j.messages.length) return { ok: true, id: j.messages[0].id };
  // ההסבר המלא מ-WhatsApp: הודעה + פרטים (error_data.details) + קוד, למשל "(#100) Invalid parameter · Parameter name is missing… · קוד 100/2494073"
  const e = j.error || {};
  const err = j.error ? [e.message || e.error_user_msg || '', e.message && e.error_user_msg && e.error_user_msg !== e.message ? e.error_user_msg : '',
    e.error_data && e.error_data.details ? e.error_data.details : '', e.code ? 'קוד ' + e.code + (e.error_subcode ? '/' + e.error_subcode : '') : '']
    .filter(String).join(' · ') || JSON.stringify(j.error) : 'HTTP ' + code + ' ' + String(res.getContentText() || '').slice(0, 150);
  return { ok: false, error: String(err).slice(0, 400), code: Number(e.code) || 0 };
}
/** רישום בעמודה "הודעות וואטסאפ": "12/12 10:30 אושרה ✓", החדש למעלה. כישלון גם בהערות הפנימיות. */
function waLog_(o, kind, r, emailToo) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS), c = sh.getRange(o.row, COL['הודעות וואטסאפ']);
  let when;
  try { when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM HH:mm'); } catch (e) { when = noteDay_(new Date()); }
  const line = when + ' ' + WA_TEMPLATES[kind].label + (r.ok ? ' ✓' + (r.oldTemplate ? ' (נוסח ישן)' : '') : ' ✗ ' + r.error);
  const v = String(c.getValue() || '').trim();
  c.setValue(line + (v ? '\n' + v : ''));
  o.waLog = c.getValue();
  if (!r.ok) { try { addInternalNote_(sh, o.row, 'וואטסאפ "' + WA_TEMPLATES[kind].label + '" לא נשלח (' + r.error + ')' + (emailToo ? '' : ', נשלח מייל במקום')); } catch (e) { console.error(e); } }
}
/** שולח את התבנית לפי הערוץ של השלב. מחזיר true רק כשלא צריך מייל: ערוץ "וואטסאפ" והוואטסאפ נשלח.
 *  "מייל" = לא שולח וואטסאפ. "שניהם" = שולח וואטסאפ (אם אפשר) ומחזיר false, כדי שגם המייל יישלח. */
function waSendFor_(o, kind, vars, oldVars) {
  const ch = channel_(kind);
  if (ch === 'מייל' || !waReady_(o)) return false;
  const r = waSendKind_(o.phone, kind, vars, oldVars);
  try { waLog_(o, kind, r, ch === 'שניהם'); } catch (e) { console.error(e); }
  if (r.ok) notify_('נשלחה הודעת וואטסאפ "' + WA_TEMPLATES[kind].label + '" ל' + o.name + ' (' + o.id + ').');
  return r.ok && ch === 'וואטסאפ';
}
/** תאריך אספקה בוואטסאפ: תבנית לאיסוף / למשלוח. אם התבנית החדשה עוד לא קיימת (132001) → התבנית הישנה shoresh_delivery_date.
 *  true = לא צריך מייל (ערוץ "וואטסאפ" ונשלח). */
function waDue_(o, pickup, vars) {
  const ch = channel_('delivery_date');
  if (ch === 'מייל' || !waReady_(o)) return false;
  let kind = pickup ? 'due_pickup' : 'due_delivery';
  let r = waSendTemplate_(o.phone, WA_TEMPLATES[kind].name, vars);
  if (!r.ok && r.code === 132001) { kind = 'delivery_date'; r = waSendTemplate_(o.phone, WA_TEMPLATES[kind].name, vars); }
  try { waLog_(o, kind, r, ch === 'שניהם'); } catch (e) { console.error(e); }
  if (r.ok) notify_('נשלחה הודעת וואטסאפ "' + WA_TEMPLATES[kind].label + '" ל' + o.name + ' (' + o.id + ').');
  return r.ok && ch === 'וואטסאפ';
}
/** כמו waSendFor_, אבל רק פעם אחת לכל סוג הודעה (לפי "הודעות וואטסאפ"). */
function waOnce_(o, kind, vars, oldVars) {
  const label = WA_TEMPLATES[kind].label;
  if (String(o.waLog || '').split('\n').some(function (l) { return l.indexOf(' ' + label + ' ✓') !== -1; })) return false;
  return waSendFor_(o, kind, vars, oldVars);
}
/** שולח את התבנית החדשה (_v2); אם היא עוד לא מאושרת / לא קיימת (שגיאת תבנית 132xxx) → התבנית הישנה עם הערכים הישנים. */
function waSendKind_(phone, kind, vars, oldVars) {
  const t = WA_TEMPLATES[kind];
  const r = waSendTemplate_(phone, t.name, vars);
  if (r.ok || !t.old || !(r.code >= 132000 && r.code < 133000)) return r;
  const r2 = waSendTemplate_(phone, t.old, oldVars || vars);
  if (r2.ok) r2.oldTemplate = true; else r2.error = t.name + ': ' + r.error + ' | ' + t.old + ': ' + r2.error;
  return r2;
}
/** "בייצור" בוואטסאפ: עם תמונה אחת מתיקיית ההזמנה (תבנית עם תמונה) + "עוד תמונות מחכות לך במייל" כשיש עוד;
 *  בלי תמונה מתאימה (או אם השליחה עם התמונה נכשלה) → התבנית הרגילה בלי תמונה. פעם אחת להזמנה.
 *  true = לא צריך את מייל התמונות (ערוץ "וואטסאפ", נשלח, ואין עוד תמונות שהובטחו במייל). */
const WA_IMAGE_MAX_MB = 5;
/** כתובת הסדנה וימי + שעות האיסוף: מהגדרות ("כתובת הסדנה", "ימים ושעות איסוף"). */
const PICKUP_ADDRESS_DEFAULT = 'קיבוץ מעוז חיים';
function pickupAddress_() {
  let v = '';
  try { v = String(settingsMap_()['כתובת הסדנה'] || '').trim(); } catch (e) {}
  return v || String(CONFIG.PICKUP_ADDRESS || '').trim() || PICKUP_ADDRESS_DEFAULT;
}
function pickupHours_() { try { return String(settingsMap_()['ימים ושעות איסוף'] || '').trim(); } catch (e) { return ''; } }
function waProduction_(o) {
  const log = String(o.waLog || '');
  if (/ בייצור( \+ תמונה)? ✓/.test(log)) return false;
  const ch = channel_('production');
  if (ch === 'מייל' || !waReady_(o)) return false;
  let files = [];
  try { files = folderPhotos_(o); } catch (e) { console.error(e); }
  const pick = files.filter(function (f) { const t = String(f.blob.getContentType()); return /^image\/(jpe?g|png)$/.test(t) && f.blob.getBytes().length <= WA_IMAGE_MAX_MB * 1048576; })[0];
  const pr = productShort_(o.product);
  if (pick) {
    // {{4}} תמיד "עוד תמונות מחכות לך במייל." כשיש ללקוח מייל (והמייל עם התמונות יוצא גם הוא). בלי מייל: "נשלח עוד עדכונים בהמשך." (owner, 24/12)
    const more = EMAIL_RE.test(String(o.email || '').replace(/^'/, ''));
    const up = waUploadImage_(uprightPhoto_(pick));
    if (up.ok) {
      const r = waSendTemplate_(o.phone, WA_TEMPLATES.production_photo.name, [o.name, pr, o.id, more ? 'עוד תמונות מחכות לך במייל.' : 'נשלח עוד עדכונים בהמשך.'], up.id);
      try { waLog_(o, 'production_photo', r, true); } catch (e) { console.error(e); }
      if (r.ok) { notify_('נשלחה הודעת וואטסאפ "בייצור" עם תמונה ל' + o.name + ' (' + o.id + ').'); return ch === 'וואטסאפ' && !more; }
    } else { try { waLog_(o, 'production_photo', up, true); } catch (e) { console.error(e); } }
  }
  return waSendFor_(o, 'production', [o.name, o.id], [o.name, pr, o.id]);
}
/** תמונה מהטלפון נשמרת לפעמים "על הצד" עם הוראת סיבוב (EXIF), ווואטסאפ מתעלם ממנה.
 *  התמונה המוקטנת של דרייב כבר מסובבת נכון → שולחים אותה (עד 1600 פיקסלים). לא הצליח = הקובץ המקורי. */
function uprightPhoto_(photo) {
  if (!photo || !photo.id) return photo && photo.blob;
  try {
    const auth = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
    const meta = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + photo.id + '?fields=thumbnailLink', auth);
    const link = meta.getResponseCode() === 200 ? JSON.parse(meta.getContentText()).thumbnailLink : '';
    if (link) {
      const img = UrlFetchApp.fetch(link.replace(/=s\d+$/, '') + '=s1600', auth);
      const b = img.getBlob(), type = String(b.getContentType());
      if (img.getResponseCode() === 200 && /^image\/(jpe?g|png)$/.test(type) && b.getBytes().length > 1000)
        return b.setName(String(photo.name || 'photo').replace(/\.\w+$/, '') + (type === 'image/png' ? '.png' : '.jpg'));
    }
  } catch (e) { console.error(e); }
  return photo.blob;
}
/** Phone number ID של המספר ב-Kapso: Script Property "KAPSO_PHONE_NUMBER_ID" אם יש, אחרת CONFIG. */
function kapsoPhoneId_() {
  try { const v = String(PropertiesService.getScriptProperties().getProperty('KAPSO_PHONE_NUMBER_ID') || '').trim(); if (/^\d{6,}$/.test(v)) return v; } catch (e) { console.error(e); }
  return CONFIG.KAPSO_PHONE_NUMBER_ID;
}
/** העלאת תמונה ל-WhatsApp דרך Kapso → { ok, id } (תמונה עד 5MB, jpeg / png). */
function waUploadImage_(blob) {
  const key = kapsoKey_();
  if (!key) return { ok: false, error: 'חסר KAPSO_API_KEY ב-Script Properties' };
  let res;
  try {
    res = UrlFetchApp.fetch(KAPSO_API + kapsoPhoneId_() + '/media', { method: 'post', headers: { 'X-API-Key': key },
      payload: { messaging_product: 'whatsapp', type: String(blob.getContentType()), file: blob }, muteHttpExceptions: true });
  } catch (e) { return { ok: false, error: 'העלאת התמונה: ' + String(e && e.message || e) }; }
  let j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) { j = {}; }
  if (res.getResponseCode() < 300 && j.id) return { ok: true, id: String(j.id) };
  return { ok: false, error: 'העלאת התמונה: ' + (j.error ? (j.error.message || JSON.stringify(j.error)) : 'HTTP ' + res.getResponseCode()) };
}
/** אופן התשלום כטקסט לתבנית: הקישור / הטקסט מהעמודה, או מההגדרות, או הודעה כללית. */
function payText_(o) {
  let v = String(o.payLink || '').trim();
  if (!v) { try { v = String(settingsMap_()['אמצעי תשלום ברירת מחדל'] || '').trim(); } catch (e) { v = ''; } }
  return v || 'נשלח אליך קישור לתשלום בהודעה נפרדת';
}
/** תפריט שורש → "בדיקת וואטסאפ": שולח את התבנית "התקבלה" עם נתוני דוגמה למספר שתכתבו, ומציג מה קרה. */
function whatsappTestNow() {
  const ui = SpreadsheetApp.getUi();
  if (!kapsoKey_()) return safeAlert_('חסר המפתח של Kapso.\n\nב-Apps Script: ⚙️ Project Settings → Script Properties → Add script property\nשם: KAPSO_API_KEY, ערך: המפתח מ-Kapso → Save.');
  const a = ui.prompt('בדיקת וואטסאפ', 'לאיזה מספר לשלוח הודעת ניסיון? (טלפון אחר עם וואטסאפ, לא המספר של העסק)', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  const phone = String(a.getResponseText() || '').trim();
  const r = waSendTemplate_(phone, WA_TEMPLATES.received.name, ['בדיקה', 'SH-TEST', 'ספסל לדוגמה']);
  let lang = 'he';
  try { lang = PropertiesService.getScriptProperties().getProperty('WA_TEMPLATE_LANG') || 'he'; } catch (e) { lang = 'he'; }
  safeAlert_(r.ok ? 'נשלח ✓ (תבנית ' + WA_TEMPLATES.received.name + ', שפה ' + lang + ', ל-' + waPhone_(phone) + '). בדקו בטלפון.'
    : 'לא נשלח ✗\n' + r.error + '\n\nבדקו: המפתח נכון, התבנית ' + WA_TEMPLATES.received.name + ' אושרה ב-Kapso, ומספר הטלפון תקין.');
  return r;
}

/* ======================= "תודה שקנית אצלנו" אחרי מסירה ======================= */
// "נמסר" → כעבור X דקות (הגדרות → "הודעת תודה אחרי (דקות)") הלקוח מקבל תודה + בקשה לביקורת בגוגל + הרשתות. פעם אחת.
function thanksDelayMin(v) {
  const t = String(v === undefined || v === null ? '' : v).trim();
  if (t === '') return 60;
  if (t === 'לא') return null;
  const n = Number(t);
  return isFinite(n) && n >= 0 ? Math.round(n) : 60;
}
/** הקישורים מההגדרות: { review, social: 'אינסטגרם: … · פייסבוק: …' } */
function thanksLinks(map) {
  const m = map || {}, get = function (k) { const v = String(m[k] === undefined || m[k] === null ? '' : m[k]).trim(); return /^https?:\/\//i.test(v) ? v : ''; };
  const social = [['אינסטגרם', 'Instagram', 'קישור אינסטגרם'], ['פייסבוק', 'Facebook', 'קישור פייסבוק'], ['יוטיוב', 'YouTube', 'קישור יוטיוב'], ['טיקטוק', 'TikTok', 'קישור טיקטוק']]
    .map(function (x) { return { he: x[0], en: x[1], url: get(x[2]) }; }).filter(function (x) { return x.url; });
  return { review: get('קישור לביקורת בגוגל'), social: social };
}
function queueThanks_(sh, row) {
  const id = String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim();
  if (!id || String(sh.getRange(row, COL['הודעת תודה נשלחה']).getValue() || '').trim()) return false;
  const delay = thanksDelayMin(settingsMap_()['הודעת תודה אחרי (דקות)']);
  if (delay === null) return false;
  const props = PropertiesService.getScriptProperties();
  props.setProperty('THANKS_' + id, String(Date.now() + delay * 60000));
  if (delay === 0) { sendThanksDue(); return true; }
  ScriptApp.newTrigger('sendThanksDue').timeBased().after(delay * 60000 + 30000).create();
  return true;
}
/** רץ מהטריגר (וגם כל בוקר): שולח לכל הזמנה שהגיע זמנה, אם היא עדיין "נמסר" / "נסגר" ולא קיבלה תודה. */
function sendThanksDue() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendThanksDue') ScriptApp.deleteTrigger(t); });
  const props = PropertiesService.getScriptProperties(), all = props.getProperties(), now = Date.now();
  const keys = Object.keys(all).filter(function (k) { return k.indexOf('THANKS_') === 0; });
  if (!keys.length) return 0;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const ids = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (x) { return String(x[0]).trim(); }) : [];
  let sent = 0, next = null;
  keys.forEach(function (k) {
    const at = Number(all[k]);
    if (at > now) { next = next === null ? at : Math.min(next, at); return; }
    props.deleteProperty(k);
    const i = ids.indexOf(k.slice('THANKS_'.length));
    if (i === -1) return;
    try { if (thanksMessage_(i + 2)) sent++; } catch (e) { console.error(e); }
  });
  if (next !== null) ScriptApp.newTrigger('sendThanksDue').timeBased().after(Math.max(60000, next - now + 30000)).create();
  return sent;
}
function thanksMessage_(row) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  if (['נמסר', 'נסגר'].indexOf(String(sh.getRange(row, COL['סטטוס']).getValue()).trim()) === -1) return false;   // חזר אחורה / בוטל
  if (String(sh.getRange(row, COL['הודעת תודה נשלחה']).getValue() || '').trim()) return false;
  const he = String(o.language || 'he') !== 'en', pr = productShort_(o.product), L = thanksLinks(settingsMap_());
  const reviewHe = L.review ? 'נשמח מאוד אם תכתבו לנו ביקורת קצרה בגוגל: ' + L.review : 'נשמח לשמוע מה דעתך.';
  // וואטסאפ: "...או לתייג אותנו {{2}}. {{3}} נשמח מאוד לראות אותך שוב!"
  const socialWa = L.social.length ? L.social.map(function (x) { return 'ב' + x.he + ': ' + x.url; }).join(' או ') : 'ברשתות החברתיות';
  const reviewWa = L.review ? 'תוכלו גם להשאיר לנו ביקורת קצרה בגוגל: ' + L.review : 'נשמח לשמוע מה דעתכם.';
  const socialHe = L.social.length ? L.social.map(function (x) { return x.he + ': ' + x.url; }).join(' · ') : 'מחכים לתמונה שלכם!';
  let done = waSendFor_(o, 'thanks', [o.name, socialWa, reviewWa], [o.name, pr, reviewHe, socialHe]);
  if (!done && EMAIL_RE.test(String(o.email || ''))) {
    const a = function (url, text) { return '<a href="' + esc_(url) + '" style="color:#7A4A1E">' + esc_(text) + '</a>'; };
    const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D;line-height:1.6">' +
      '<h2 style="margin:0 0 8px">' + esc_(he ? 'תודה שקנית אצלנו!' : 'Thank you for buying from us!') + '</h2>' +
      '<p style="margin:0 0 12px">' + esc_(he ? 'שלום ' + o.name + ', מקווים שתיהנו מ' + pr + ' לאורך שנים.' : 'Hi ' + o.name + ', we hope you enjoy your ' + pr + ' for many years.') + '</p>' +
      (L.review ? '<p style="margin:0 0 12px;font-weight:bold">' + esc_(he ? 'נשמח מאוד לביקורת קצרה בגוגל: ' : 'A short Google review would mean a lot to us: ') + a(L.review, he ? 'לכתיבת ביקורת' : 'Write a review') + '</p>'
        : '<p style="margin:0 0 12px">' + esc_(he ? 'נשמח לשמוע מה דעתך, פשוט להשיב למייל הזה.' : 'We’d love to hear what you think: just reply to this email.') + '</p>') +
      '<p style="margin:0 0 12px">' + esc_(he ? 'נשמח לראות איך זה נראה אצלכם: אפשר לשלוח תמונה בתשובה' : 'We’d love to see it in your home: reply with a photo') + (L.social.length ? esc_(he ? ' או לתייג אותנו: ' : ' or tag us: ') + L.social.map(function (x) { return a(x.url, he ? x.he : x.en); }).join(' · ') : '') + '.</p></div>';
    MailApp.sendEmail(o.email, (he ? 'תודה שקנית אצלנו, ' + o.name : 'Thank you, ' + o.name) + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
    done = true;
  }
  if (!done && channel_('thanks') === 'שניהם') done = String(readOrder_(row).waLog || '').indexOf(' תודה ✓') !== -1;
  if (done) { sh.getRange(row, COL['הודעת תודה נשלחה']).setValue(new Date()); notify_('נשלחה ללקוח הודעת תודה (' + o.id + ').'); }
  return done;
}

/* ======================= לשלב הבא (שורה מסומנת) ======================= */
const NEXT_STEPS = ['חדש', 'בבירור', 'אושר', 'ממתין לתשלום', 'שולם', 'בייצור', 'מוכן למשלוח', 'נמסר', 'נסגר'];
function nextStatus(status) {
  const i = NEXT_STEPS.indexOf(String(status || '').trim() || 'חדש');
  return i === -1 || i === NEXT_STEPS.length - 1 ? null : NEXT_STEPS[i + 1];
}
/** תפריט שורש → "לשלב הבא": אותו דבר כמו לבחור את השלב הבא ברשימה (תאריך, צבע, מייל ללקוח), ואומר מה עשה. */
function nextStepForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getActiveRange().getRow();
  if (sh.getName() !== SHEETS.ORDERS || row < 2) return safeAlert_('בחרו שורה של הזמנה בגיליון "' + SHEETS.ORDERS + '".');
  return nextStep_(sh, row);
}
function nextStep_(sh, row) {
  const id = String(sh.getRange(row, COL['מספר הזמנה']).getValue() || '').trim();
  if (!id) { safeAlert_('בשורה הזו אין מספר הזמנה.'); return null; }
  const cell = sh.getRange(row, COL['סטטוס']), old = String(cell.getValue() || '').trim() || 'חדש', next = nextStatus(old);
  if (!next) { safeAlert_(id + ': הסטטוס "' + old + '" הוא סוף הדרך. לביטול: לבחור "בוטל" ברשימה.'); return null; }
  const mailCols = ['מייל אישור נשלח', 'מייל ייצור נשלח', 'מייל מוכן נשלח'];
  const before = mailCols.map(function (h) { return String(sh.getRange(row, COL[h]).getValue() || ''); });
  cell.setValue(next);
  onStatusEdit({ range: cell, value: next, oldValue: old });
  const mailed = mailCols.filter(function (h, i) { return String(sh.getRange(row, COL[h]).getValue() || '') !== before[i]; });
  const what = { 'מייל אישור נשלח': 'נשלח ללקוח מייל אישור', 'מייל ייצור נשלח': 'נשלח מייל עם התמונות', 'מייל מוכן נשלח': 'נשלח מייל "מוכן"' };
  const msg = id + ': ' + old + ' → ' + next + (mailed.length ? ', ' + mailed.map(function (h) { return what[h]; }).join(', ') : ', בלי מייל ללקוח');
  safeAlert_(msg);
  return msg;
}
/** הזמנה "מהמלאי" שאושרה / שולמה: הרהיט נמכר → "מוכן במלאי" של המוצר הופך ל"לא" (יורד מ"מוכן עכשיו" באתר). בוטלה? מסמנים "כן" שוב ידנית. */
function releaseStockPiece_(row) {
  const o = readOrder_(row);
  if (o.stock !== 'מהמלאי' || !o.productId) return false;
  const ps = SpreadsheetApp.getActive().getSheetByName(SHEETS.PRODUCTS);
  if (!ps || ps.getLastRow() < 2) return false;
  const ids = ps.getRange(2, 1, ps.getLastRow() - 1, 1).getValues().map(function (x) { return String(x[0]).trim(); });
  const i = ids.indexOf(o.productId.trim());
  if (i === -1) return false;
  const cell = ps.getRange(i + 2, PCOL['מוכן במלאי'] + 1);
  if (String(cell.getValue()).trim() !== 'כן') return false;
  cell.setValue('לא');
  clearProductsCache_();
  addInternalNote_(SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS), row, 'הוסר מ"מוכן במלאי" (הרהיט נמכר). אם ההזמנה תבוטל: לסמן "כן" שוב בלשונית מוצרים');
  notify_(o.id + ': ' + productShort_(o.product) + ' ירד מ"מוכן עכשיו" באתר.');
  return true;
}
/** מייל ללקוח: ההזמנה בוטלה (+ שורת החזר אם כבר שולם). פעם אחת לכל הזמנה. */
function cancelEmail_(row, manual) {
  if (!CONFIG.SEND_CANCEL_EMAIL && !manual) return false;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  if (!o.id) return false;
  if (!manual && o.cancelSent) return false;
  const he = String(o.language || 'he') !== 'en', pr = productShort_(o.product);
  const paid = !!toDate_(sh.getRange(row, COL['תאריך שולם']).getValue());
  if (waSendFor_(o, 'cancelled', [o.name, o.id, paid ? 'ההחזר על התשלום יועבר אליך בימים הקרובים.' : 'לא בוצע חיוב.'])) { sh.getRange(row, COL['מייל ביטול נשלח']).setValue(new Date()); return true; }
  if (!EMAIL_RE.test(String(o.email || ''))) return false;
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(he ? 'הזמנה ' + o.id + ' בוטלה' : 'Order ' + o.id + ' was cancelled') + '</h2>' +
    '<p style="margin:0 0 12px">' + esc_(he ? 'שלום ' + o.name + ', ההזמנה של ' + pr + ' בוטלה.' : 'Hi ' + o.name + ', your order for ' + pr + ' was cancelled.') + '</p>' +
    (paid ? '<p style="margin:0 0 12px;font-weight:bold">' + esc_(he ? 'ההחזר על התשלום יועבר אליך בימים הקרובים.' : 'Your payment will be refunded in the coming days.') + '</p>' : '') +
    '<p style="color:#555;font-size:13px">' + esc_(he ? 'אם זו טעות, או שיש שאלה, פשוט להשיב למייל הזה.' : 'If this is a mistake, or you have a question, just reply to this email.') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'הזמנה ' + o.id + ' בוטלה' : 'Order ' + o.id + ' cancelled') + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  sh.getRange(row, COL['מייל ביטול נשלח']).setValue(new Date());
  notify_('נשלח ללקוח מייל ביטול (' + o.id + ').');
  return true;
}

/** הזמנה ששולמה ("תאריך שולם" מלא) ובוטלה, ו"הוחזר" עוד ריק → הסכום להחזיר. אחרת null. */
function refundDue(r) {
  if (orderCell_(r, 'סטטוס') !== CONFIG.CANCELLED_STATUS) return null;
  if (!toDate_(r[COL['תאריך שולם'] - 1]) && !orderCell_(r, 'תאריך שולם')) return null;
  if (orderCell_(r, 'הוחזר')) return null;
  return orderTotal_(r);
}
/** טלפון → מספר לוואטסאפ (972…). 05X → 9725X; +/00 בינלאומי נשאר. */
function waPhone_(v) {
  const s = String(v || '').replace(/^'/, '').trim();
  let d = s.replace(/\D/g, '');
  if (!d) return '';
  if (!/^\+/.test(s)) {
    if (/^00/.test(d)) d = d.slice(2);
    else if (/^0/.test(d)) return '972' + d.slice(1);
    else if (!/^972/.test(d)) return d.length >= 9 ? '972' + d : d;
  }
  // "+972 054-…" (accepted by the phone check) → 97254… : the 0 after 972 is dropped, like WhatsApp expects.
  return d.replace(/^9720/, '972');
}
function waUrl_(phone, name, id, product, lang) {
  const n = waPhone_(phone);
  if (n.length < 9) return '';
  const nm = String(name || '').replace(/^'/, '').trim(), pr = productShort_(product);
  const text = String(lang || 'he') === 'en'
    ? 'Hi ' + nm + ', about order ' + id + (pr ? ' (' + pr + ')' : '')
    : 'שלום ' + nm + ', לגבי הזמנה ' + id + (pr ? ' (' + pr + ')' : '');
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(text);
}
function waFormula_(phone, name, id, product, lang) {
  const u = waUrl_(phone, name, id, product, lang);
  return u ? '=HYPERLINK("' + u.replace(/"/g, '""') + '","💬 וואטסאפ")' : '';
}

/** הזמנות פתוחות מה-48 שעות האחרונות עם אותו טלפון ואותו מוצר → מספרי הזמנה */
function findDuplicateOrders(rows, phone, productKey, now) {
  const key = phoneKey_(phone), prod = String(productKey || '').trim();
  if (!key || !prod) return [];
  return rows.filter(function (r) {
    if (phoneKey_(orderCell_(r, 'טלפון').replace(/^'/, '')) !== key) return false;
    if ((orderCell_(r, 'מזהה מוצר') || orderCell_(r, 'מוצר')) !== prod) return false;
    if (CLOSED_STATUSES.indexOf(orderCell_(r, 'סטטוס')) !== -1) return false;
    const d = r[COL['תאריך'] - 1] instanceof Date ? r[COL['תאריך'] - 1] : null;
    return !!d && now - d >= 0 && now - d < 48 * 3600 * 1000;
  }).map(function (r) { return orderCell_(r, 'מספר הזמנה'); }).filter(String);
}

/** שינוי סטטוס → התאריך בעמודת השלב. אותו סטטוס שוב = לא משנה. */
function stampStatusDate_(sh, row, value, oldValue) {
  const h = STATUS_DATE_COL[value];
  if (!h || value === String(oldValue === undefined || oldValue === null ? '' : oldValue)) return;
  const cell = sh.getRange(row, COL[h]);
  if (STATUS_DATE_IF_EMPTY[value] && cell.getValue()) return;
  cell.setValue(new Date());
}

/** שורה אחת: דחיפות + קישור וואטסאפ (אם חסר) */
function refreshOrderRow_(sh, row) {
  const r = sh.getRange(row, 1, 1, ORDER_HEADERS.length).getValues()[0];
  if (!orderCell_(r, 'מספר הזמנה')) return;
  sh.getRange(row, COL['דחיפות']).setValue(urgencyOf(r, new Date(), orderSettings_().stuck).label);
  if (!orderCell_(r, 'וואטסאפ')) {
    const f = waFormula_(r[COL['טלפון'] - 1], r[COL['שם'] - 1], orderCell_(r, 'מספר הזמנה'), r[COL['מוצר'] - 1], orderCell_(r, 'שפה'));
    if (f) sh.getRange(row, COL['וואטסאפ']).setValue(f);
  }
}
/** כל השורות: דחיפות (בבת אחת) + קישורי וואטסאפ חסרים. מחזיר כמה שורות דחופות (אדום). */
function refreshOrders_(now) {
  now = now || new Date();
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh || sh.getLastRow() < 2) return 0;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  const limits = orderSettings_().stuck;
  let red = 0;
  const labels = rows.map(function (r) {
    if (!orderCell_(r, 'מספר הזמנה')) return [orderCell_(r, 'דחיפות')];
    const u = urgencyOf(r, now, limits); if (u.level === 'red') red++;
    return [u.label];
  });
  sh.getRange(2, COL['דחיפות'], labels.length, 1).setValues(labels);
  rows.forEach(function (r, i) {
    if (!orderCell_(r, 'מספר הזמנה') || orderCell_(r, 'וואטסאפ')) return;
    const f = waFormula_(r[COL['טלפון'] - 1], r[COL['שם'] - 1], orderCell_(r, 'מספר הזמנה'), r[COL['מוצר'] - 1], orderCell_(r, 'שפה'));
    if (f) sh.getRange(i + 2, COL['וואטסאפ']).setValue(f);
  });
  return red;
}
function refreshOrdersNow() { const red = refreshOrders_(); notify_('הדחיפות עודכנה. ' + (red ? red + ' הזמנות דחופות (אדום).' : 'אין הזמנות דחופות.')); }

/* ======================= תצוגות סינון בלשונית "הזמנות" ======================= */
// Data → Filter views (נתונים → תצוגות סינון): כל תצוגה מראה רק חלק מההזמנות, ממוינת. מי שעובד בגיליון במקביל לא מושפע.
// [שם, סטטוסים שמוצגים, מיון לפי עמודה (מהישן לחדש), רק שורות עם תאריך אספקה]
const ORDER_VIEWS = [
  ['חדשות', ['חדש', 'בבירור'], 'תאריך', false],
  ['ממתינות לתשלום', ['אושר', 'ממתין לתשלום'], 'תאריך אושר', false],
  ['בעבודה', ['שולם', 'בייצור', 'מוכן למשלוח'], 'תאריך אספקה', false],
  ['לאיסוף או משלוח', ['שולם', 'בייצור', 'מוכן למשלוח'], 'תאריך אספקה', true]
];
/** הבקשות ל-Sheets API שיוצרות את התצוגות (נבדק בטסטים). */
function orderFilterViewRequests(sheetId, existing) {
  const titles = ORDER_VIEWS.map(function (v) { return v[0]; });
  const del = (existing || []).filter(function (f) { return titles.indexOf(f.title) !== -1; })
    .map(function (f) { return { deleteFilterView: { filterId: f.filterViewId } }; });
  const add = ORDER_VIEWS.map(function (v) {
    const specs = [
      { columnIndex: COL['סטטוס'] - 1, filterCriteria: { hiddenValues: STATUSES.filter(function (s) { return v[1].indexOf(s) === -1; }) } },
      { columnIndex: COL['מספר הזמנה'] - 1, filterCriteria: { condition: { type: 'NOT_BLANK' } } }
    ];
    if (v[3]) specs.push({ columnIndex: COL['תאריך אספקה'] - 1, filterCriteria: { condition: { type: 'NOT_BLANK' } } });
    return { addFilterView: { filter: { title: v[0], range: { sheetId: sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: ORDER_HEADERS.length },
      sortSpecs: [{ dimensionIndex: COL[v[2]] - 1, sortOrder: 'ASCENDING' }], filterSpecs: specs } } };
  });
  return del.concat(add);
}
/** יוצר (או מעדכן) את תצוגות הסינון. מחזיר '' כשהצליח, אחרת הסבר. */
function orderFilterViews_() {
  if (typeof Sheets === 'undefined' || !Sheets.Spreadsheets) return 'כדי ליצור תצוגות סינון צריך להפעיל פעם אחת את השירות Google Sheets API:\nבעורך הקוד: Services (+) ← Google Sheets API ← Add. ואז שוב: שורש ← יצירת תצוגות סינון להזמנות.';
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(SHEETS.ORDERS);
  if (!sh) return 'אין לשונית "' + SHEETS.ORDERS + '".';
  const meta = Sheets.Spreadsheets.get(ss.getId(), { fields: 'sheets(properties(sheetId),filterViews(filterViewId,title))' });
  const mine = (meta.sheets || []).filter(function (x) { return x.properties && x.properties.sheetId === sh.getSheetId(); })[0] || {};
  Sheets.Spreadsheets.batchUpdate({ requests: orderFilterViewRequests(sh.getSheetId(), mine.filterViews || []) }, ss.getId());
  return '';
}
function orderFilterViewsNow() {
  let err = '';
  try { err = orderFilterViews_(); } catch (e) { err = String(e && e.message || e); }
  safeAlert_(err || 'נוצרו ' + ORDER_VIEWS.length + ' תצוגות סינון בלשונית "' + SHEETS.ORDERS + '": ' + ORDER_VIEWS.map(function (v) { return v[0]; }).join(', ') +
    '.\nלבחירה: נתונים ← תצוגות סינון (או סמל המשפך בסרגל הכלים). לחזרה לכל ההזמנות: X בפס האפור.');
}

/** תשלום במייל ללקוח: "קישור לתשלום" בהזמנה, ואם ריק: "אמצעי תשלום ברירת מחדל" מהגדרות.
 *  קישור → כפתור. טקסט (למשל "בביט למספר 055-4697875") → שורה עם הסכום. כלום → ההודעה הרגילה מ-CONFIG. */
function payBlock_(o, he, total, money) {
  let v = String(o.payLink || '').trim();
  if (!v) { try { v = String(settingsMap_()['אמצעי תשלום ברירת מחדל'] || '').trim(); } catch (e) { v = ''; } }
  if (/^https?:\/\/\S+$/i.test(v)) return '<p><a href="' + esc_(v) + '" style="display:inline-block;padding:12px 22px;background:#14181D;color:#fff;border-radius:999px;text-decoration:none;font-weight:bold">' + (he ? 'לתשלום מאובטח' : 'Secure payment') + '</a></p>';
  if (v) {
    const amt = Number(total) > 0 ? (he ? ', סכום ' : ', amount ') + money(total) : '';
    return '<p style="padding:12px 14px;background:#F4EFE6;border-radius:10px"><b>' + esc_(he ? 'לתשלום:' : 'How to pay:') + '</b> ' + esc_(v) + esc_(amt) + '</p>';
  }
  return '<p>' + esc_(he ? CONFIG.CUSTOMER_PAYMENT_NOTE : CONFIG.CUSTOMER_PAYMENT_NOTE_EN) + '</p>';
}

/** הגדרות מעקב מהלשונית "הגדרות" (לא נשלחות לאתר) */
function orderSettings_() {
  const map = settingsMap_();
  const raw = map['תזכורת תשלום אחרי (ימים)'];
  const dayNum = function (raw, def) { return raw === undefined || String(raw).trim() === '' ? def : Math.max(0, Math.floor(Number(String(raw).replace(/[^\d.]/g, '')) || 0)); };
  const stuckRaw = map['תקוע בשלב אחרי (ימים)'];
  return { reminderDays: dayNum(raw, 2), morning: String(map['מייל בוקר'] === undefined ? 'כן' : map['מייל בוקר']).trim() !== 'לא',
    stuck: parseStuckLimits(stuckRaw === undefined ? STUCK_DEFAULT : stuckRaw), pickupDays: dayNum(map['תזכורת איסוף אחרי (ימים)'], 4),
    dueEmail: String(map['מייל תאריך אספקה ללקוח'] === undefined ? 'כן' : map['מייל תאריך אספקה ללקוח']).trim() !== 'לא',
    whatsapp: String(map['הודעות וואטסאפ ללקוח'] === undefined ? 'לא' : map['הודעות וואטסאפ ללקוח']).trim() === 'כן' };
}

/** הזמנות שממתינות לתשלום לפחות days ימים מהאישור, בלי תזכורת קודמת, עם מייל → [{ index, id, days }] */
function paymentRemindersDue(rows, now, days) {
  if (!(days > 0)) return [];
  const out = [];
  rows.forEach(function (r, i) {
    if (WAITING_PAY_STATUSES.indexOf(orderCell_(r, 'סטטוס')) === -1 || orderCell_(r, 'תזכורת תשלום נשלחה')) return;
    if (!EMAIL_RE.test(orderCell_(r, 'אימייל').replace(/^'/, '')) && !waRowReady_(r, 'payment_reminder')) return;
    const since = toDate_(r[COL['תאריך אושר'] - 1]) || toDate_(r[COL['מייל אישור נשלח'] - 1]);
    if (!since) return;
    const d = dayDiff_(since, now);
    if (d >= days) out.push({ index: i, id: orderCell_(r, 'מספר הזמנה'), days: d });
  });
  return out;
}
/** מייל תזכורת תשלום ללקוח (סכום + קישור לתשלום). manual = מהתפריט: שולח גם אם כבר נשלחה. מחזיר true אם נשלח. */
function paymentReminder_(row, manual) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  const fail = function (m) { if (manual) safeAlert_(m); else console.log(m); return false; };
  if (!EMAIL_RE.test(String(o.email || '')) && !waReady_(o, 'payment_reminder')) return fail('אין כתובת מייל תקינה בהזמנה ' + o.id + '.');
  if (!manual && o.reminderSent) return false;
  const total = Number(o.total) > 0 ? Number(o.total) : (Number(o.price) > 0 ? computeTotal(o.price, o.discount, o.shipping, o.assemblyPrice, o.finishExtra).total : 0);
  if (!total) return fail('חסר מחיר בהזמנה ' + o.id + '. קודם מלאו מחיר ואשרו את ההזמנה.');
  const he = String(o.language || 'he') !== 'en';
  const money = function (n) { return '₪' + Number(n).toLocaleString('he-IL'); };
  const viaWa = waSendFor_(o, 'payment_reminder', [o.name, o.id, money(total), payText_(o)]);
  if (!viaWa && !EMAIL_RE.test(String(o.email || ''))) return fail('וואטסאפ לא נשלח ואין מייל תקין בהזמנה ' + o.id + '.');
  if (!viaWa) {
  const statusLink = CONFIG.SITE_URL ? CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id) : '';
  const pay = payBlock_(o, he, total, money);
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(he ? 'תזכורת: ההזמנה שלך ממתינה לתשלום' : 'Reminder: your order is waiting for payment') + '</h2>' +
    '<p style="margin:0 0 12px">' + esc_(he ? 'שלום ' + o.name + ', ההזמנה אושרה ואנחנו מוכנים להתחיל לעבוד עליה ברגע שהתשלום יתקבל.' : 'Hi ' + o.name + ', your order is confirmed and we’re ready to start as soon as the payment comes in.') + '</p>' +
    '<table cellpadding="6" style="border-collapse:collapse"><tr><td style="color:#555">' + esc_(he ? 'מספר הזמנה' : 'Order') + '</td><td>' + esc_(o.id) + '</td></tr>' +
    '<tr><td style="color:#555">' + esc_(he ? 'מוצר' : 'Item') + '</td><td>' + esc_(productShort_(o.product)) + '</td></tr>' +
    '<tr style="font-weight:bold"><td style="color:#555">' + esc_(he ? 'סה"כ לתשלום' : 'Total') + '</td><td>' + esc_(money(total)) + '</td></tr></table>' + pay +
    '<p style="color:#555;font-size:13px">' + esc_(he ? 'כבר שילמת? תודה, אפשר להתעלם מהמייל. לשאלות פשוט להשיב למייל הזה.' : 'Already paid? Thank you, please ignore this email. Questions? Just reply.') +
    (statusLink ? ' · <a href="' + esc_(statusLink) + '">' + esc_(he ? 'מה מצב ההזמנה שלי?' : 'Check my order status') + '</a>' : '') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'תזכורת תשלום: הזמנה ' : 'Payment reminder: order ') + o.id + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  }
  sh.getRange(row, COL['תזכורת תשלום נשלחה']).setValue(new Date());
  try { refreshOrderRow_(sh, row); } catch (e) { console.error(e); }   // "⚪ ממתין לתשלום … · תזכורת נשלחה"
  if (manual) notify_('נשלחה תזכורת תשלום ל' + o.name + ' (' + o.id + ').');
  return true;
}
function paymentReminderForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getActiveRange().getRow();
  if (sh.getName() !== SHEETS.ORDERS || row < 2) return safeAlert_('בחרו שורה של הזמנה בגיליון "' + SHEETS.ORDERS + '".');
  paymentReminder_(row, true);
}

/** הזמנות איסוף עצמי שמוכנות לפחות days ימים, בלי תזכורת קודמת, עם מייל → [{ index, id, days }] */
function pickupRemindersDue(rows, now, days) {
  if (!(days > 0)) return [];
  const out = [];
  rows.forEach(function (r, i) {
    if (orderCell_(r, 'סטטוס') !== CONFIG.READY_STATUS || orderCell_(r, 'אופן קבלה') !== 'איסוף עצמי' || orderCell_(r, 'תזכורת איסוף נשלחה')) return;
    if (!EMAIL_RE.test(orderCell_(r, 'אימייל').replace(/^'/, '')) && !waRowReady_(r, 'pickup_reminder')) return;
    const since = toDate_(r[COL['תאריך מוכן למשלוח'] - 1]) || toDate_(r[COL['מייל מוכן נשלח'] - 1]);
    if (!since) return;
    const d = dayDiff_(since, now);
    if (d >= days) out.push({ index: i, id: orderCell_(r, 'מספר הזמנה'), days: d });
  });
  return out;
}
/** מייל תזכורת איסוף ללקוח ("מחכה לך בסדנה"). manual = מהתפריט: שולח גם אם כבר נשלחה. מחזיר true אם נשלח. */
function pickupReminder_(row, manual) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  const fail = function (m) { if (manual) safeAlert_(m); else console.log(m); return false; };
  if (!EMAIL_RE.test(String(o.email || '')) && !waReady_(o, 'pickup_reminder')) return fail('אין כתובת מייל תקינה בהזמנה ' + o.id + '.');
  if (o.delivery !== 'איסוף עצמי') return fail('הזמנה ' + o.id + ' היא משלוח, לא איסוף עצמי.');
  if (!manual && o.pickupReminderSent) return false;
  const he = String(o.language || 'he') !== 'en', pr = productShort_(o.product);
  const viaWa = waSendFor_(o, 'pickup_reminder', [o.name, o.id, pr, pickupAddress_()], [o.name, o.id, pr]);
  if (!viaWa && !EMAIL_RE.test(String(o.email || ''))) return fail('וואטסאפ לא נשלח ואין מייל תקין בהזמנה ' + o.id + '.');
  if (!viaWa) {
  const statusLink = CONFIG.SITE_URL ? CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id) : '';
  const head = he ? 'ה' + pr + ' שלך מחכה לך בסדנה' : 'Your ' + pr + ' is waiting for you at the workshop';
  const body = he ? 'כתובת הסדנה: ' + pickupAddress_() + '. ' + (pickupHours_() ? 'ימים ושעות לאיסוף: ' + pickupHours_() + '. אם צריך מועד אחר, השיבו למייל הזה.' : 'השיבו למייל הזה או שלחו לנו וואטסאפ, ונתאם יום ושעה לאיסוף.')
    : 'Workshop address: ' + pickupAddress_() + '. ' + (pickupHours_() ? 'Pickup days and hours: ' + pickupHours_() + '. Need another time? Just reply to this email.' : 'Reply to this email or message us on WhatsApp and we’ll set a day and time for pickup.');
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(head) + '</h2><p style="margin:0 0 14px">' + esc_(body) + '</p>' +
    '<p style="color:#555;font-size:13px">' + esc_((he ? 'מספר הזמנה ' : 'Order ') + o.id) +
    (statusLink ? ' · <a href="' + esc_(statusLink) + '">' + esc_(he ? 'מה מצב ההזמנה שלי?' : 'Check my order status') + '</a>' : '') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'תזכורת: ' + pr + ' מחכה לאיסוף' : 'Reminder: your ' + pr + ' is ready for pickup') + ' — ' + CONFIG.BUSINESS_NAME, '',
    { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  }
  sh.getRange(row, COL['תזכורת איסוף נשלחה']).setValue(new Date());
  try { refreshOrderRow_(sh, row); } catch (e) { console.error(e); }
  if (manual) notify_('נשלחה תזכורת איסוף ל' + o.name + ' (' + o.id + ').');
  return true;
}
function pickupReminderForSelectedRow() {
  const sh = SpreadsheetApp.getActiveSheet(), row = sh.getActiveRange().getRow();
  if (sh.getName() !== SHEETS.ORDERS || row < 2) return safeAlert_('בחרו שורה של הזמנה בגיליון "' + SHEETS.ORDERS + '".');
  pickupReminder_(row, true);
}

/** "מוכן למשלוח" → מייל ללקוח: איסוף (כתובת / תיאום) או משלוח (ניצור קשר לתיאום + תאריך אם יש). פעם אחת. */
function readyEmail_(row, manual) {
  if (!CONFIG.SEND_READY_EMAIL && !manual) return false;
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const o = readOrder_(row);
  if (!manual && o.readySent) return false;
  const he = String(o.language || 'he') !== 'en', pickup = o.delivery === 'איסוף עצמי', pr = productShort_(o.product);
  const dueD = toDate_(o.due);
  let dueWa = 'מועד שנתאם איתך בקרוב';   // "המשלוח צפוי להגיע אליך ב{{4}}"
  if (dueD) { try { dueWa = dueText_(dueD); } catch (e) { dueWa = fmtDate_(dueD); } }
  if (pickup ? waSendFor_(o, 'ready_pickup', [o.name, o.id, pr, pickupAddress_(), pickupHours_() || 'נתאם איתך בהודעה'], [o.name, o.id, pr, 'כתובת הסדנה: ' + pickupAddress_() + '.'])
    : waSendFor_(o, 'ready_delivery', [o.name, o.id, pr, dueWa], [o.name, o.id, pr])) {
    sh.getRange(row, COL['מייל מוכן נשלח']).setValue(new Date());
    return true;
  }
  if (!EMAIL_RE.test(String(o.email || ''))) { if (manual) safeAlert_('אין כתובת מייל תקינה בהזמנה ' + o.id + '.'); return false; }
  const due = toDate_(o.due);
  const head = pickup ? (he ? 'ה' + pr + ' שלך מוכן לאיסוף מהסדנה' : 'Your ' + pr + ' is ready for pickup')
    : (he ? 'ה' + pr + ' שלך מוכן' : 'Your ' + pr + ' is ready');
  const body = pickup
    ? (he ? 'כתובת הסדנה: ' + pickupAddress_() + '. ' + (pickupHours_() ? 'ימים ושעות לאיסוף: ' + pickupHours_() + '. אם צריך מועד אחר, השיבו למייל הזה.' : 'השיבו למייל הזה או שלחו לנו וואטסאפ, ונתאם יום ושעה לאיסוף.')
          : 'Workshop address: ' + pickupAddress_() + '. ' + (pickupHours_() ? 'Pickup days and hours: ' + pickupHours_() + '. Need another time? Just reply to this email.' : 'Reply to this email or message us on WhatsApp and we’ll set a day and time for pickup.'))
    : (he ? (due ? 'המשלוח צפוי להגיע אליך ב' + dueText_(due) + '. לשינוי המועד, השיבו למייל הזה.' : 'ניצור איתך קשר בקרוב לתיאום מועד המשלוח.')
          : (due ? 'Delivery is expected on ' + dueText_(due, true) + '. To change it, just reply to this email.' : 'We’ll be in touch soon to arrange the delivery.'));
  const statusLink = CONFIG.SITE_URL ? CONFIG.SITE_URL + (he ? '' : 'en/') + 'status.html#' + encodeURIComponent(o.id) : '';
  const html = '<div dir="' + (he ? 'rtl' : 'ltr') + '" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 8px">' + esc_(head) + '</h2><p style="margin:0 0 14px">' + esc_(body) + '</p>' +
    '<p style="color:#555;font-size:13px">' + esc_((he ? 'מספר הזמנה ' : 'Order ') + o.id) +
    (statusLink ? ' · <a href="' + esc_(statusLink) + '">' + esc_(he ? 'מה מצב ההזמנה שלי?' : 'Check my order status') + '</a>' : '') + '</p></div>';
  MailApp.sendEmail(o.email, (he ? 'מוכן: ' : 'Ready: ') + pr + ' — ' + CONFIG.BUSINESS_NAME, '', { htmlBody: html, name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
  sh.getRange(row, COL['מייל מוכן נשלח']).setValue(new Date());
  notify_('נשלח מייל "מוכן" ל' + o.name + ' (' + o.id + ').');
  return true;
}

/** מייל הבוקר: מה דחוף, מה חדש, מה ממתין, מה יוצא השבוע. null = אין הזמנות פתוחות (לא שולחים). */
function morningSummary(rows, now, days, sheetUrl, reminded, opts) {
  opts = opts || {};
  const pickupReminded = opts.pickupReminded || [];
  const items = [];
  rows.forEach(function (r, i) {
    if (!orderCell_(r, 'מספר הזמנה')) return;
    const status = orderCell_(r, 'סטטוס') || 'חדש';
    if (CLOSED_STATUSES.indexOf(status) !== -1) return;
    items.push({ r: r, row: i + 2, status: status, due: toDate_(r[COL['תאריך אספקה'] - 1]) });
  });
  const refunds = [];
  rows.forEach(function (r, i) { if (!orderCell_(r, 'מספר הזמנה')) return; const rf = refundDue(r); if (rf !== null) refunds.push({ r: r, row: i + 2, status: CONFIG.CANCELLED_STATUS, amount: rf }); });
  if (!items.length && !refunds.length) return null;
  const link = function (it) { return sheetUrl ? '<a href="' + esc_(sheetUrl + '&range=A' + it.row) + '">' + esc_(orderCell_(it.r, 'מספר הזמנה')) + '</a>' : esc_(orderCell_(it.r, 'מספר הזמנה')); };
  const line = function (it, extra) { return link(it) + ' · ' + esc_(orderCell_(it.r, 'שם').replace(/^'/, '')) + ' · ' + esc_(withQty_(productShort_(orderCell_(it.r, 'מוצר')), orderCell_(it.r, 'כמות'))) + (extra ? ' · <b>' + esc_(extra) + '</b>' : ''); };
  // 📞 + וואטסאפ בסוף שורה (באיחור, ממתינות לתשלום, ממתינות לאיסוף): פותח חייגן / צ'אט עם הודעה מוכנה. לא נשלח שום דבר לבד.
  const contact = function (it) {
    const phone = orderCell_(it.r, 'טלפון').replace(/^'/, ''), dial = phone.replace(/[^\d+]/g, '');
    const wa = waUrl_(phone, orderCell_(it.r, 'שם'), orderCell_(it.r, 'מספר הזמנה'), orderCell_(it.r, 'מוצר'), orderCell_(it.r, 'שפה'));
    return (dial.length >= 9 ? ' · <a href="tel:' + esc_(dial) + '">📞</a>' : '') + (wa ? ' · <a href="' + esc_(wa) + '">WhatsApp</a>' : '');
  };
  const byDue = function (a, b) { return a.due - b.due; };
  const late = items.filter(function (it) { return it.due && dayDiff_(now, it.due) < 0 && !(it.status === CONFIG.READY_STATUS && orderCell_(it.r, 'אופן קבלה') === 'איסוף עצמי'); }).sort(byDue);
  const week = items.filter(function (it) { const d = it.due ? dayDiff_(now, it.due) : -1; return d >= 0 && d <= 7; }).sort(byDue);
  const fresh = items.filter(function (it) { return it.status === 'חדש'; });
  const pay = items.filter(function (it) { return WAITING_PAY_STATUSES.indexOf(it.status) !== -1; }).map(function (it) {
    const since = toDate_(it.r[COL['תאריך אושר'] - 1]) || toDate_(it.r[COL['מייל אישור נשלח'] - 1]); it.wait = since ? dayDiff_(since, now) : null; return it;
  }).sort(function (a, b) { return (b.wait || 0) - (a.wait || 0); });
  const pickups = items.filter(function (it) { return it.status === CONFIG.READY_STATUS && orderCell_(it.r, 'אופן קבלה') === 'איסוף עצמי'; });
  const work = items.filter(function (it) { return ['שולם', 'בייצור'].indexOf(it.status) !== -1; });
  const stuck = items.map(function (it) { it.stuck = stuckOf(it.r, now, opts.stuck); return it; }).filter(function (it) { return it.stuck; })
    .sort(function (a, b) { return b.stuck.days - a.stuck.days; });
  pickups.forEach(function (it) { const since = toDate_(it.r[COL['תאריך מוכן למשלוח'] - 1]) || toDate_(it.r[COL['מייל מוכן נשלח'] - 1]); it.wait = since ? dayDiff_(since, now) : null; });
  const workplans = items.filter(function (it) { return workplanMissing(it.r, now); });
  const archiveCount = archiveReminderCount(rows, now);
  const dueText = function (it) { const d = dayDiff_(now, it.due), h = dueHour_(it.due) ? ' ' + dueHour_(it.due) : ''; return d < 0 ? 'באיחור ' + daysWord_(-d) : d === 0 ? 'היום' + h : d === 1 ? 'מחר' + h : dayDate_(it.due) + h + ' (בעוד ' + daysWord_(d) + ')'; };
  const sections = [
    ['💸 בוטלו אחרי תשלום: להחזיר כסף', refunds, function (it) { return line(it, 'להחזיר ' + money_(it.amount) + ' · למלא "הוחזר" כשהוחזר'); }],
    ['🔴 באיחור', late, function (it) { return line(it, dueText(it) + ' · ' + it.status) + contact(it); }],
    ['⚠️ דף עבודה לא נוצר', workplans, function (it) { return line(it, 'עדיין "בהכנה…" · תפריט שורש → יצירת דף עבודה לשורה המסומנת'); }],
    ['⏳ תקועות בשלב', stuck, function (it) { return line(it, daysWord_(it.stuck.days) + ' ב-' + it.stuck.status); }],
    ['📅 לצאת ב-7 הימים הקרובים', week, function (it) { return line(it, dueText(it) + ' · ' + it.status); }],
    ['🔵 חדשות, עוד לא טופלו', fresh, function (it) { return line(it, 'התקבלה ' + fmtDate_(it.r[COL['תאריך'] - 1])); }],
    ['⏳ ממתינות לתשלום', pay, function (it) { return line(it, (it.wait === null ? it.status : it.wait > 0 ? daysWord_(it.wait) + ' מהאישור' : 'אושרה היום') + (days > 0 && it.wait >= days ? ' ⏰' : '') + (orderCell_(it.r, 'תזכורת תשלום נשלחה') || (reminded || []).indexOf(orderCell_(it.r, 'מספר הזמנה')) !== -1 ? ' · תזכורת נשלחה' : '')) + contact(it); }],
    ['⚪ מוכנות, ממתינות לאיסוף', pickups, function (it) { return line(it, (it.wait ? daysWord_(it.wait) + ' מוכן' : '') +
      (orderCell_(it.r, 'תזכורת איסוף נשלחה') || pickupReminded.indexOf(orderCell_(it.r, 'מספר הזמנה')) !== -1 ? (it.wait ? ' · ' : '') + 'תזכורת איסוף נשלחה' : '')) + contact(it); }],
    ['🔨 בעבודה (שולם / בייצור)', work, function (it) { return line(it, it.status + (it.due ? ' · ' + dueText(it) : '')); }]
  ].filter(function (s) { return s[1].length; });
  const parts = [refunds.length ? refunds.length + ' להחזר כסף' : '', late.length ? late.length + ' באיחור' : '', workplans.length ? workplans.length + (workplans.length === 1 ? ' דף עבודה חסר' : ' דפי עבודה חסרים') : '', stuck.length ? stuck.length + (stuck.length === 1 ? ' תקועה' : ' תקועות') : '', fresh.length ? fresh.length + (fresh.length === 1 ? ' חדשה' : ' חדשות') : '',
    pay.length ? pay.length + (pay.length === 1 ? ' ממתינה לתשלום' : ' ממתינות לתשלום') : '', week.length ? week.length + (week.length === 1 ? ' יוצאת השבוע' : ' יוצאות השבוע') : '', work.length ? work.length + ' בעבודה' : ''].filter(String);
  // הכסף במבט אחד: ממתין לתשלום · בעבודה · יוצא השבוע (סה"כ לתשלום של כל הזמנה)
  const sum = function (list) { return list.reduce(function (t, it) { return t + orderTotal_(it.r); }, 0); };
  const moneyLine = [[pay, 'ממתין לתשלום'], [work, 'בעבודה'], [week, 'יוצא השבוע']].filter(function (x) { return x[0].length; })
    .map(function (x) { return x[1] + ': ' + money_(sum(x[0])) + ' (' + x[0].length + ')'; }).join(' · ');
  const html = '<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;color:#14181D">' +
    '<h2 style="margin:0 0 4px">בוקר טוב. ' + items.length + ' הזמנות פתוחות</h2>' +
    (moneyLine ? '<p style="margin:0 0 4px;font-weight:bold">' + esc_(moneyLine) + '</p>' : '') +
    '<p style="margin:0 0 14px;color:#555">' + esc_(parts.join(' · ')) + '</p>' +
    sections.map(function (s) { return '<h3 style="margin:16px 0 6px;font-size:16px">' + esc_(s[0]) + ' (' + s[1].length + ')</h3><ul style="margin:0;padding-inline-start:20px">' +
      s[1].map(function (it) { return '<li style="margin:0 0 4px">' + s[2](it) + '</li>'; }).join('') + '</ul>'; }).join('') +
    ((reminded || []).length ? '<p style="margin:16px 0 0;color:#555">תזכורות תשלום שנשלחו הבוקר: ' + esc_(reminded.join(', ')) + '</p>' : '') +
    (pickupReminded.length ? '<p style="margin:8px 0 0;color:#555">תזכורות איסוף שנשלחו הבוקר: ' + esc_(pickupReminded.join(', ')) + '</p>' : '') +
    (sheetUrl ? '<p style="margin:16px 0 0"><a href="' + esc_(sheetUrl) + '">פתיחת לשונית ההזמנות</a></p>' : '') +
    (archiveCount ? '<p style="margin:16px 0 0;color:#888;font-size:13px">' + esc_(archiveCount + ' הזמנות שהסתיימו לפני יותר מ-' + ARCHIVE_REMIND_DAYS + ' יום: אפשר להעביר לארכיון (תפריט שורש → ארכיון: הזמנות שהסתיימו)') + '</p>' : '') + '</div>';
  return { subject: 'הזמנות היום: ' + (parts.length ? parts.join(' · ') : items.length + ' פתוחות'), html: html,
    moneyLine: moneyLine, counts: { refunds: refunds.length, workplans: workplans.length, archive: archiveCount, open: items.length, late: late.length, stuck: stuck.length, week: week.length, fresh: fresh.length, pay: pay.length, pickups: pickups.length, work: work.length } };
}
/** תזכורת ארכיון במייל הבוקר: כמה הזמנות שהסתיימו (נמסר / נסגר / בוטל, בלי החזר כסף פתוח) לפני יותר מ-30 יום.
 *  מוצג רק מ-10 הזמנות ומעלה (0 = לא להציג). שום דבר לא עובר לארכיון לבד. */
const ARCHIVE_REMIND_DAYS = 30, ARCHIVE_REMIND_MIN = 10;
function archiveReminderCount(rows, now) {
  const n = rows.filter(function (r) {
    if (!orderCell_(r, 'מספר הזמנה') || ARCHIVE_STATUSES.indexOf(orderCell_(r, 'סטטוס')) === -1 || refundDue(r) !== null) return false;
    const d = toDate_(r[COL['תאריך נמסר'] - 1]) || toDate_(r[COL['תאריך'] - 1]);
    return !!d && dayDiff_(d, now) > ARCHIVE_REMIND_DAYS;
  }).length;
  return n >= ARCHIVE_REMIND_MIN ? n : 0;
}
function sendMorningSummary_(reminded, pickupReminded) {
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(SHEETS.ORDERS);
  if (!sh || sh.getLastRow() < 2) return null;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
  const set = orderSettings_();
  const s = morningSummary(rows, new Date(), set.reminderDays, ss.getUrl() + '#gid=' + sh.getSheetId(), reminded, { stuck: set.stuck, pickupReminded: pickupReminded || [] });
  if (s) MailApp.sendEmail(owner_(), s.subject, '', { htmlBody: s.html, name: CONFIG.BUSINESS_NAME });
  return s;
}
/** רץ כל בוקר (טריגר מ-setup): דחיפות, תזכורות תשלום ואיסוף, מייל בוקר. מחזיר את ההזמנות שקיבלו תזכורת תשלום. */
function dailyOrders() {
  try { refreshOrders_(); } catch (e) { console.error(e); }
  try { sendThanksDue(); } catch (e) { console.error(e); }   // גיבוי, אם טריגר התודה לא רץ
  try { sendDueDateEmails(); } catch (e) { console.error(e); }   // גיבוי, אם טריגר תאריך האספקה לא רץ
  try { syncReviewSharing_(); } catch (e) { console.error(e); }   // גיבוי: שיתוף תמונות ההמלצות לפי "לפרסם"
  const set = orderSettings_(), reminded = [], pickupReminded = [];
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
    if (sh && sh.getLastRow() > 1) {
      const rows = sh.getRange(2, 1, sh.getLastRow() - 1, ORDER_HEADERS.length).getValues();
      paymentRemindersDue(rows, new Date(), set.reminderDays).forEach(function (x) {
        try { if (paymentReminder_(x.index + 2, false)) reminded.push(x.id); } catch (e) { console.error(e); }
      });
      pickupRemindersDue(rows, new Date(), set.pickupDays).forEach(function (x) {
        try { if (pickupReminder_(x.index + 2, false)) pickupReminded.push(x.id); } catch (e) { console.error(e); }
      });
    }
  } catch (e) { console.error(e); }
  if (set.morning) { try { sendMorningSummary_(reminded, pickupReminded); } catch (e) { console.error(e); } }
  return reminded;
}
function morningSummaryNow() {
  try { refreshOrders_(); } catch (e) { console.error(e); }
  const s = sendMorningSummary_([], []);
  notify_(s ? 'מייל הבוקר נשלח אליך: ' + s.subject : 'אין הזמנות פתוחות, לא נשלח מייל.');
}

/* ======================= ניוזלטר: שליחת עדכון לכל הרשומים ======================= */
// לפי חוק התקשורת (דיוור פרסומי): נשלח רק למי שאישר, המילה "פרסומת" בתחילת הנושא, וקישור הסרה בכל מייל.
// מכסת המיילים של חשבון גוגל רגיל: כ-100 נמענים ביום (Workspace: 1,500). מה שלא נשלח היום נשלח בפעם הבאה.
const NEWS_COL = { DATE: 1, EMAIL: 2, CONSENT: 3, LANG: 4, REMOVED: 5, LAST: 6 };
function newsSecret_() {
  const pr = PropertiesService.getScriptProperties();
  let k = pr.getProperty('NEWS_SECRET');
  if (!k) { k = Utilities.getUuid(); pr.setProperty('NEWS_SECRET', k); }
  return k;
}
function newsToken_(email) {
  const bytes = Utilities.computeHmacSha256Signature(String(email).trim().toLowerCase(), newsSecret_());
  return bytes.slice(0, 12).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function webAppUrl_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
/** קישור הסרה מהרשימה (ייחודי לכל כתובת, אי אפשר לנחש אותו) */
function unsubscribeUrl_(email, lang) {
  // דף ההסרה באתר (עובד גם למי שמחובר לכמה חשבונות Google; קישור ישיר ל-Apps Script נפתח שם כ"Sorry, unable to open the file")
  if (CONFIG.SITE_URL) return CONFIG.SITE_URL + (lang === 'en' ? 'en/' : '') + 'unsubscribe.html?e=' + encodeURIComponent(email) + '&t=' + newsToken_(email);
  const base = webAppUrl_();
  return base ? base + '?action=unsubscribe&e=' + encodeURIComponent(email) + '&t=' + newsToken_(email) + '&l=' + (lang === 'en' ? 'en' : 'he') : '';
}
function unsubscribe(email, token) {
  email = String(email || '').trim();
  if (!email || String(token || '') !== newsToken_(email)) return { ok: false };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.NEWS);
  if (!sh || sh.getLastRow() < 2) return { ok: true };
  const list = sh.getRange(2, NEWS_COL.EMAIL, sh.getLastRow() - 1, 1).getValues().flat().map(function (x) { return String(x).trim().toLowerCase(); });
  list.forEach(function (x, i) { if (x === email.toLowerCase()) sh.getRange(i + 2, NEWS_COL.REMOVED).setValue(new Date()); });
  return { ok: true };
}
function unsubscribePage_(r, lang) {
  const en = lang === 'en';
  const t = r.ok ? (en ? 'You’re off the list. You won’t get more emails from us.' : 'הכתובת הוסרה מרשימת התפוצה. לא יישלחו אליה עוד מיילים.')
    : (en ? 'This link isn’t valid. Reply to any of our emails and we’ll remove you.' : 'הקישור לא תקין. אפשר להשיב לכל מייל שלנו ונסיר אותך ידנית.');
  return HtmlService.createHtmlOutput('<div dir="' + (en ? 'ltr' : 'rtl') + '" style="font-family:Arial,sans-serif;font-size:18px;padding:40px;max-width:560px;margin:auto">' +
    '<p>' + esc_(t) + '</p><p><a href="' + esc_(CONFIG.SITE_URL || '#') + '">' + esc_(CONFIG.BUSINESS_NAME) + '</a></p></div>').setTitle(CONFIG.BUSINESS_NAME);
}
/** הסרה ידנית (מי שביקש/ה בתשובה למייל, בוואטסאפ או בטלפון): מסמנים שורה אחת או יותר בלשונית ניוזלטר ובוחרים בתפריט. */
function removeSelectedFromNewsletter() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== SHEETS.NEWS) { safeAlert_('יש לסמן שורה (או כמה) בלשונית "' + SHEETS.NEWS + '".'); return; }
  const r = sh.getActiveRange();
  const n = newsletterRemoveRows_(sh, r.getRow(), r.getNumRows());
  safeAlert_(n ? 'הוסרו ' + n + ' מהרשימה. הם לא יקבלו יותר עדכונים (אלא אם יירשמו שוב באתר).' : 'לא נמצאה כתובת להסרה בשורות שסומנו.');
}
function newsletterRemoveRows_(sh, first, count) {
  let n = 0;
  for (let row = Math.max(first, 2); row < first + count && row <= sh.getLastRow(); row++) {
    if (!String(sh.getRange(row, NEWS_COL.EMAIL).getValue() || '').trim()) continue;
    if (!sh.getRange(row, NEWS_COL.REMOVED).getValue()) sh.getRange(row, NEWS_COL.REMOVED).setValue(new Date());
    n++;
  }
  return n;
}
/** מי מקבל: אישר דיוור, לא הוסר, כתובת תקינה. lang: 'he' / 'en' / '' (כולם). */
function newsletterRecipients(rows, lang) {
  const seen = {};
  return rows.map(function (r, i) { return { row: i + 2, email: String(r[NEWS_COL.EMAIL - 1] || '').trim(), consent: String(r[NEWS_COL.CONSENT - 1]).trim(), lang: String(r[NEWS_COL.LANG - 1] || 'he').trim() === 'en' ? 'en' : 'he', removed: r[NEWS_COL.REMOVED - 1], last: r[NEWS_COL.LAST - 1] }; })
    .filter(function (x) {
      const k = x.email.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x.email) || x.consent !== 'כן' || x.removed || seen[k]) return false;
      seen[k] = true; return !lang || x.lang === lang;
    });
}
function newsletterHtml_(m, lang, email) {
  const en = lang === 'en', title = en ? (m.title_en || m.title) : m.title, body = en ? (m.body_en || m.body) : m.body;
  const un = unsubscribeUrl_(email, lang);
  return '<div dir="' + (en ? 'ltr' : 'rtl') + '" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#14181D;max-width:600px">' +
    '<h2 style="margin:0 0 12px">' + esc_(title) + '</h2>' +
    String(body || '').split(/\n{2,}/).map(function (p) { return '<p style="margin:0 0 12px">' + esc_(p).replace(/\n/g, '<br>') + '</p>'; }).join('') +
    (m.link ? '<p><a href="' + esc_(m.link) + '" style="display:inline-block;padding:12px 22px;background:#14181D;color:#fff;border-radius:999px;text-decoration:none;font-weight:bold">' + esc_(en ? (m.button_en || 'Take a look') : (m.button || 'לפרטים באתר')) + '</a></p>' : '') +
    '<p style="color:#666;font-size:12px;margin-top:28px">' + esc_(en ? 'You’re getting this because you joined the ' + CONFIG.BUSINESS_NAME + ' list on our site.' : 'קיבלת את המייל כי נרשמת לעדכונים של ' + CONFIG.BUSINESS_NAME + ' באתר.') +
    (un ? ' <a href="' + esc_(un) + '" style="color:#666">' + esc_(en ? 'Unsubscribe' : 'להסרה מרשימת התפוצה') + '</a>' : '') + '</p></div>';
}
/** m: {title, body, title_en, body_en, link, test}. test = רק אליך. מחזיר כמה נשלחו ומה נשאר. */
function sendNewsletter(m) {
  m = m || {};
  if (!String(m.title || '').trim() || !String(m.body || '').trim()) throw new Error('חסרים כותרת וטקסט בעברית.');
  if (m.test) {
    MailApp.sendEmail(owner_(), 'פרסומת: ' + CONFIG.BUSINESS_NAME + ' · ' + m.title + ' (בדיקה)', '', { htmlBody: newsletterHtml_(m, 'he', owner_()) + (m.title_en ? '<hr>' + newsletterHtml_(m, 'en', owner_()) : ''), name: CONFIG.BUSINESS_NAME });
    return { sent: 1, left: 0, test: true };
  }
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.NEWS);
  if (sh.getRange(1, NEWS_COL.LAST).getValue() !== 'עדכון אחרון נשלח') sh.getRange(1, NEWS_COL.LAST).setValue('עדכון אחרון נשלח');
  const rows = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, NEWS_COL.LAST).getValues();
  const key = String(m.title).trim();
  // English readers get the English text only if one was written; otherwise everyone gets the Hebrew one
  const all = newsletterRecipients(rows, '').filter(function (x) { return String(x.last || '').indexOf(key) === -1; });   // לא שולחים את אותו עדכון פעמיים
  let quota = 1000; try { quota = MailApp.getRemainingDailyQuota(); } catch (e) { /* mock */ }
  let sent = 0;
  all.forEach(function (x) {
    if (sent >= quota - 5) return;   // משאירים כמה מיילים להזמנות של היום
    const lang = x.lang === 'en' && m.title_en && m.body_en ? 'en' : 'he';
    const subj = (lang === 'en' ? 'פרסומת / Ad: ' + CONFIG.BUSINESS_NAME + ' · ' + m.title_en : 'פרסומת: ' + CONFIG.BUSINESS_NAME + ' · ' + m.title);
    MailApp.sendEmail(x.email, subj, '', { htmlBody: newsletterHtml_(m, lang, x.email), name: CONFIG.BUSINESS_NAME, replyTo: owner_() });
    sh.getRange(x.row, NEWS_COL.LAST).setValue(key + ' · ' + fmtDate_(new Date()));
    sent++;
  });
  return { sent: sent, left: all.length - sent };
}
function showNewsletterDialog() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.NEWS);
  const n = sh && sh.getLastRow() > 1 ? newsletterRecipients(sh.getRange(2, 1, sh.getLastRow() - 1, NEWS_COL.LAST).getValues(), '').length : 0;
  let quota = ''; try { quota = MailApp.getRemainingDailyQuota(); } catch (e) { /* ignore */ }
  const html = '<!doctype html><html dir="rtl" lang="he"><head><base target="_top"><style>' +
    'body{font-family:Arial,sans-serif;font-size:14px;color:#14181D;margin:4px}label{display:block;margin:10px 0 4px;font-weight:bold}' +
    'input,textarea{font-size:14px;padding:6px;width:100%;box-sizing:border-box;font-family:inherit}textarea{height:110px}.hint{color:#555;font-size:12px}' +
    'details{margin-top:10px}summary{cursor:pointer;font-weight:bold}.btns{display:flex;gap:8px;margin-top:14px}' +
    'button{padding:10px 16px;font-size:14px;font-weight:bold;background:#1E6B3A;color:#fff;border:0;border-radius:8px;cursor:pointer}button.ghost{background:#fff;color:#14181D;border:1px solid #14181D}' +
    'button[disabled]{background:#888;cursor:wait}#msg{margin-top:12px;line-height:1.5}.err{color:#9B1C12}</style></head><body>' +
    '<p style="margin:0">רשומים פעילים: <b>' + n + '</b>' + (quota !== '' ? ' · אפשר לשלוח היום עוד: <b>' + quota + '</b> מיילים' : '') + '</p>' +
    '<p class="hint">הנושא יתחיל ב"פרסומת: ' + CONFIG.BUSINESS_NAME + ' ·" וכל מייל יכלול קישור להסרה (חובה לפי החוק). מי שכבר קיבל עדכון עם אותה כותרת לא יקבל שוב.</p>' +
    '<label for="t">כותרת (נושא המייל)</label><input id="t" placeholder="למשל: שולחן האוכל החדש עלה לאתר">' +
    '<label for="b">טקסט</label><textarea id="b" placeholder="כמה שורות. שורה ריקה = פסקה חדשה."></textarea>' +
    '<label for="l">קישור לכפתור (לא חובה)</label><input id="l" dir="ltr" placeholder="' + esc_(CONFIG.SITE_URL) + 'product.html#…">' +
    '<details><summary>גרסה באנגלית (לנרשמים מהאתר האנגלי)</summary><label for="te">Title</label><input id="te" dir="ltr"><label for="be">Text</label><textarea id="be" dir="ltr"></textarea>' +
    '<p class="hint">בלי אנגלית: כולם מקבלים את העברית.</p></details>' +
    '<div class="btns"><button class="ghost" id="test" type="button">שליחת בדיקה אליי</button><button id="go" type="button">שליחה לכל הרשימה</button></div><div id="msg" role="status"></div>' +
    '<script>var v=function(i){return document.getElementById(i).value;},m=document.getElementById("msg");' +
    'function run(test){var bs=document.querySelectorAll("button");if(!test&&!confirm("לשלוח לכל הרשימה?"))return;bs.forEach(function(b){b.disabled=true;});m.className="";m.textContent="שולח…";' +
    'google.script.run.withSuccessHandler(function(r){bs.forEach(function(b){b.disabled=false;});m.textContent=r.test?"נשלחה בדיקה למייל שלך.":"נשלח ל-"+r.sent+" נמענים."+(r.left?" נשארו "+r.left+" (מכסת המיילים היומית). מחר אפשר לשלוח שוב, רק הם יקבלו.":"");})' +
    '.withFailureHandler(function(e){bs.forEach(function(b){b.disabled=false;});m.className="err";m.textContent=e.message;})' +
    '.sendNewsletter({title:v("t"),body:v("b"),link:v("l"),title_en:v("te"),body_en:v("be"),test:test});}' +
    'document.getElementById("test").onclick=function(){run(true);};document.getElementById("go").onclick=function(){run(false);};</script></body></html>';
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(html).setWidth(520).setHeight(620), 'שליחת עדכון לרשימת התפוצה');
}

/* ======================= עזרים ======================= */
function loadTemplate_(productId) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.CUTS);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues()
    .filter(function (r) { return String(r[0]).trim() === productId; })
    .map(function (r) { return { type: r[1], name: r[2], qty: r[3], lengthF: r[4], widthF: r[5], thickness: r[6], material: r[7], note: r[8] }; });
}
/* ======================= הגדרות ======================= */
/** שורות הגדרות שצריכות לשבת מתחת לשורה אחרת (setup מזיז אותן, עם הערך שלהן). */
const SETTINGS_AFTER = [['הודעת תאריך אספקה אחרי (דקות)', 'ערוץ: תאריך אספקה'], ['כתובת הסדנה', 'ערוץ: תזכורת איסוף'], ['ימים ושעות איסוף', 'כתובת הסדנה']];
function placeSettingsRows_(st) {
  SETTINGS_AFTER.forEach(function (x) {
    const r = settingRow_(st, x[0]), a = settingRow_(st, x[1]);
    if (r < 2 || a < 2 || r === a + 1) return;
    st.moveRows(st.getRange(r, 1, 1, 1), a + 1);
  });
}
function settingRow_(sh, name) {
  const v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (let i = 0; i < v.length; i++) if (String(v[i][0]).trim() === name) return i + 1;
  return -1;
}
/** ההגדרות הציבוריות לאתר. אם הלשונית חסרה: הזמנות פתוחות. */
function settingsMap_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.SETTINGS);
  const map = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { map[String(r[0]).trim()] = r[1]; });
  return map;
}
function getSettings_() {
  const map = settingsMap_();
  const until = map['חוזרים בתאריך'];
  return {
    ordersOpen: String(map['הזמנות פתוחות'] === undefined ? 'כן' : map['הזמנות פתוחות']).trim() !== 'לא',
    closedMessage_he: String(map['הודעה כשסגור'] || ''),
    closedMessage: String(map['הודעה כשסגור (אנגלית)'] || ''),
    closedUntil: until instanceof Date ? Utilities.formatDate(until, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(until || '').trim(),
    instagramVideo: instagramLink_(map['סרטון אינסטגרם בעמוד הבית'])
  };
}
/** קישור לסרטון/פוסט באינסטגרם בצורה אחידה (https://www.instagram.com/reel/<קוד>/), או ריק אם זה לא קישור כזה */
function instagramLink_(v) {
  const m = /^\s*(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i.exec(String(v || ''));
  if (!m) return '';
  const kind = m[1].toLowerCase() === 'p' ? 'p' : m[1].toLowerCase() === 'tv' ? 'tv' : 'reel';
  return 'https://www.instagram.com/' + kind + '/' + m[2] + '/';
}

/* ======================= מוצרים לאתר ======================= */
/** רק השדות הציבוריים. שורה בלי מזהה, בלי שם, או עם "הצג באתר" = לא, לא מוצגת. */
function publicProducts_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('products');
  if (hit) return JSON.parse(hit);
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.PRODUCTS);
  if (!sh || sh.getLastRow() < 2) return [];
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, PRODUCT_HEADERS.length).getValues();
  const g = function (r, h) { const v = r[PCOL[h]]; return v === null || v === undefined ? '' : String(v).trim(); };
  const n = function (r, h) { const v = num_(r[PCOL[h]]); return v === '' ? null : v; };
  const list = rows.filter(function (r) { return g(r, 'מזהה מוצר') && g(r, 'שם') && g(r, 'הצג באתר') !== 'לא'; }).map(function (r) {
    const photos = g(r, 'תמונות').split(/[\n,]+/).map(function (x) { return x.trim(); }).filter(String)
      .map(function (src) { return { src: src, alt: g(r, 'שם באנגלית') || g(r, 'שם'), alt_he: g(r, 'שם') }; });
    return {
      id: g(r, 'מזהה מוצר'), room: ROOMS[g(r, 'חדר')] || 'outdoor', isNew: g(r, 'חדש') === 'כן', plan: g(r, 'תוכנית בנייה') || null,
      name: g(r, 'שם באנגלית') || g(r, 'שם'), name_he: g(r, 'שם'),
      desc: g(r, 'תיאור באנגלית') || g(r, 'תיאור'), desc_he: g(r, 'תיאור'),
      wood: g(r, 'עץ באנגלית') || g(r, 'עץ'), wood_he: g(r, 'עץ'),
      size: [n(r, 'אורך (ס"מ)'), n(r, 'עומק (ס"מ)'), n(r, 'גובה (ס"מ)')],
      sizeNote: g(r, 'הערת מידה באנגלית'), sizeNote_he: g(r, 'הערת מידה'),
      leadWeeks: g(r, 'זמן הכנה (שבועות)'), care: CARE_TYPES[g(r, 'סוג טיפול')] || 'indoor',
      ready: g(r, 'מוכן במלאי') === 'כן', readyNote: g(r, 'הערת מלאי באנגלית') || g(r, 'הערת מלאי'), readyNote_he: g(r, 'הערת מלאי'),
      price: n(r, 'מחיר (₪)'), assemblyPrice: n(r, 'מחיר הרכבה (₪)'),
      finishes: finishesOf_(r), layer2Price: coatPrice_(r), perCoat: finishList_(r[PCOL['גימורים']]).length > 0, checkout: { url: '' }, photos: photos,
      wasPrice: (function () { const w = n(r, 'מחיר לפני הנחה (₪)'), p = n(r, 'מחיר (₪)'); return w && p && w > p ? w : null; })(),
      dealNote: g(r, 'הערת מבצע באנגלית') || g(r, 'הערת מבצע'), dealNote_he: g(r, 'הערת מבצע')
    };
  });
  try { cache.put('products', JSON.stringify(list), 600); } catch (e) { /* too big to cache: fine */ }
  return list;
}
function clearProductsCache_() { try { CacheService.getScriptCache().remove('products'); } catch (e) { /* ignore */ } }

/** הגימורים של שורת מוצר: [{ key: 'f1', 'f2'…, name, name_he, price }]. price = מחיר לשכבה (null = יאושר מול הלקוח). */
function finishList_(v) { return String(v === null || v === undefined ? '' : v).split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(String); }
function coatPrice_(r) { const v = r[PCOL['מחיר לשכבה (₪)']]; return v === '' || v === null || v === undefined ? null : (Number(num_(v)) || 0); }
function finishesOf_(r) {
  const he = finishList_(r[PCOL['גימורים']]), en = finishList_(r[PCOL['גימורים באנגלית']]), price = coatPrice_(r);
  return he.map(function (name, i) { return { key: 'f' + (i + 1), name: en[i] || name, name_he: name, price: price }; });
}
function getProduct_(id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.PRODUCTS);
  if (!id || !sh || sh.getLastRow() < 2) return null;
  const r = sh.getRange(2, 1, sh.getLastRow() - 1, PRODUCT_HEADERS.length).getValues().filter(function (x) { return String(x[0]).trim() === id; })[0];
  const c = function (h) { return r[PCOL[h]]; };
  return r ? { id: c('מזהה מוצר'), name: c('שם'), L: c('אורך (ס"מ)'), W: c('עומק (ס"מ)'), H: c('גובה (ס"מ)'), wood: c('עץ'), finish: '', notes: c('הערות לייצור'), price: num_(c('מחיר (₪)')),
    assemblyPrice: (function (v) { return v === '' || v === null || v === undefined ? null : (Number(v) || 0); })(r[PRODUCT_HEADERS.indexOf('מחיר הרכבה (₪)')]),
    finishes: finishesOf_(r), ready: String(r[PCOL['מוכן במלאי']]).trim() === 'כן', plan: String(r[PCOL['תוכנית בנייה']] || '').trim(), planSheet: String(r[PCOL['גיליון תכנון (קישור)']] || '').trim(),
    layer2Price: coatPrice_(r), weeks: makeWeeks(r[PCOL['זמן הכנה (שבועות)']]) } : null;
}
function markPaidFromProvider_(p) {
  if (!CONFIG.PAYMENT_TOKEN || p.token !== CONFIG.PAYMENT_TOKEN) return { ok: false, error: 'unauthorized' };
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  const ids = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().flat().map(String);
  const idx = ids.indexOf(String(p.order));
  if (idx === -1) return { ok: false, error: 'order not found' };
  const row = idx + 2;
  const oldStatus = String(sh.getRange(row, COL['סטטוס']).getValue() || '');
  sh.getRange(row, COL['סטטוס']).setValue(CONFIG.PAID_STATUS);
  try { stampStatusDate_(sh, row, CONFIG.PAID_STATUS, oldStatus); fillDueDate_(sh, row); countCouponUse_(row); refreshOrderRow_(sh, row); releaseStockPiece_(row); } catch (e) { console.error(e); }
  if (!hasWorkplan_(sh, row)) createWorkOrder_(row);
  return { ok: true };
}
/** המספר הבא. נשמר גם המספר האחרון (Script Properties), כדי שאחרי ארכיון המספרים לא יחזרו. justSave = רק לשמור את הגבוה ביותר. */
function nextOrderId_(sh, justSave) {
  const year = new Date().getFullYear();
  const prefix = 'SH-' + year + '-';
  const last = sh.getLastRow() < 2 ? [] : sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat().map(String).filter(function (x) { return x.indexOf(prefix) === 0; });
  let max = last.reduce(function (m, x) { return Math.max(m, parseInt(x.slice(prefix.length), 10) || 0); }, 0);
  const props = typeof PropertiesService !== 'undefined' ? PropertiesService.getScriptProperties() : null, key = 'lastOrder' + year;
  if (props) max = Math.max(max, parseInt(props.getProperty(key), 10) || 0);
  const n = justSave ? max : max + 1;
  if (props) props.setProperty(key, String(n));
  return prefix + ('000' + n).slice(-4);
}
/** טקסט עם אותיות לטיניות ובלי עבריות (למשל "Base frame", "5x7 (50x70 mm)"). */
function isLatinOnly(t) { t = String(t || ''); return /[A-Za-z]/.test(t) && !/[\u0590-\u05FF]/.test(t); }
/** פסקה / פריט ברשימה בעברית: מימין לשמאל ומיושר לימין (ב-PDF). */
function rtl_(el) {
  if (el && el.setLeftToRight) el.setLeftToRight(false);
  if (el && el.setAlignment) el.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
  return el;
}
/** טבלה בעברית: Google Docs בונה טבלאות משמאל לימין, ולכן סדר העמודות הפוך — העמודה הראשונה מופיעה מימין.
 *  ltr = טבלה משמאל לימין (העמודה הראשונה משמאל, כל התאים משמאל לימין). */
function table_(body, rows, header, ltr) {
  rows = rows.filter(Boolean);
  const width = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
  const t = body.appendTable(rows.map(function (r) {
    const cells = r.map(function (c) { return String(c === undefined || c === null ? '' : c); });
    while (cells.length < width) cells.push('');
    return ltr ? cells : cells.reverse();
  }));
  t.setBorderWidth(0.5);
  for (let r = 0; r < t.getNumRows(); r++) for (let c = 0; c < t.getRow(r).getNumCells(); c++) {
    const cell = t.getCell(r, c);
    // תא באנגלית בלבד (בלי אותיות עבריות): משמאל לימין, כדי שסוגריים ומספרים לא יתהפכו
    for (let k = 0; k < cell.getNumChildren(); k++) { const ch = cell.getChild(k); if (ch.getType() === DocumentApp.ElementType.PARAGRAPH) { const pg = ch.asParagraph(); if (ltr || (pg.getText && isLatinOnly(pg.getText()))) { pg.setLeftToRight(true); pg.setAlignment(DocumentApp.HorizontalAlignment.LEFT); } else rtl_(pg); } }
    if (header && r === 0) cell.setBackgroundColor('#EEEEEE').editAsText().setBold(true);
    if (!header && c === (ltr ? 0 : width - 1)) cell.editAsText().setBold(true);   // העמודה הראשונה (מימין; ב-ltr משמאל)
  }
  return t;
}
/** מסדר את עמודות "הזמנות" לפי ORDER_HEADERS כשעמודה קיימת נמצאת במקום אחר (moveColumns: נתונים, עיצוב וקישורים עוברים יחד).
 *  עמודות שחסרות לגמרי מתווספות אחר כך ב-setup. מחזיר כמה עמודות הוזזו. */
function arrangeOrderColumns_(sh) {
  if (!sh || sh.getLastRow() < 1 || !sh.getLastColumn()) return 0;
  let moved = 0;
  for (let i = 0; i < ORDER_HEADERS.length; i++) {
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
    if (head[i] === ORDER_HEADERS[i]) continue;
    const j = head.indexOf(ORDER_HEADERS[i]);
    if (j === -1) {
      // עמודה חדשה באמצע: עמודה ריקה נוספת במקומה (כדי לא לדרוס את הכותרת שיושבת שם עכשיו)
      if (i < head.length) sh.insertColumnBefore(i + 1);
      sh.getRange(1, i + 1).setValue(ORDER_HEADERS[i]).setFontWeight('bold').setBackground('#F1EDE6');
    } else sh.moveColumns(sh.getRange(1, j + 1, 1, 1), i + 1);
    moved++;
  }
  return moved;
}
/** תיקון חד-פעמי (רץ ב-setup): בעמודת "כמות" יש תאריך.
 *  תאריך לפני 1901 = מספר שהוצג כתאריך (1 → 31/12/1899) → חוזר למספר. תאריך אמיתי = תאריך אספקה שנפל במקום הלא נכון →
 *  עובר ל"תאריך אספקה" (אם ריק) והכמות נהיית 1. מחזיר כמה שורות תוקנו. */
function fixQtyColumn_(sh) {
  if (!sh || sh.getLastRow() < 2) return 0;
  const n = sh.getLastRow() - 1, qR = sh.getRange(2, COL['כמות'], n, 1), dR = sh.getRange(2, COL['תאריך אספקה'], n, 1);
  const q = qR.getValues(), d = dR.getValues();
  let fixed = 0;
  q.forEach(function (r, i) {
    const v = r[0];
    if (!(v instanceof Date) || isNaN(v.getTime())) return;
    if (v.getFullYear() < 1901) { r[0] = Math.round((v.getTime() - Date.UTC(1899, 11, 30)) / 86400000) || 1; }
    else { if (d[i][0] === '' || d[i][0] === null) d[i][0] = v; r[0] = 1; }
    fixed++;
  });
  if (fixed) { qR.setValues(q); dR.setValues(d); }
  return fixed;
}
/** אם סדר הכותרות ב"הזמנות" לא תואם לקוד (הדביקו קוד חדש ולא הריצו setup): מסדר עכשיו, ומעצב כמות/תאריך אספקה. */
function ensureOrderLayout_(sh) {
  if (!sh || !sh.getLastColumn()) return false;
  const head = sh.getRange(1, 1, 1, ORDER_HEADERS.length).getValues()[0].map(function (h) { return String(h).trim(); });
  if (ORDER_HEADERS.every(function (h, i) { return head[i] === h; })) return false;
  arrangeOrderColumns_(sh);
  sh.getRange(2, COL['כמות'], 999, 1).setNumberFormat('0');
  sh.getRange(2, COL['תאריך אספקה'], 999, 1).setNumberFormat(DUE_FORMAT);
  fixQtyColumn_(sh);
  return true;
}
function getOrCreate_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.setRightToLeft(true);
  if (sh.getLastRow() === 0) { sh.appendRow(headers); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#F1EDE6'); }
  return sh;
}
function colLetter_(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; }
// צבע שורה לכל סטטוס (+ מקרא בהערה על כותרת "סטטוס"). [סטטוס, רקע, צבע טקסט]
const STATUS_COLORS = [['חדש', '#FFF4CC'], ['בבירור', '#F1E6FA'], ['אושר', '#FCE8D5'], ['ממתין לתשלום', '#F8D7D3'], ['שולם', '#DDF3E4'],
  ['בייצור', '#DCE9FB'], ['מוכן למשלוח', '#CFEFEA'], ['נמסר', '#EDEDED'], ['נסגר', '#E6E6E6'], ['בוטל', '#EEEEEE', '#888888']];
const STATUS_COLOR_NAMES = { 'חדש': 'צהוב', 'בבירור': 'סגול בהיר', 'אושר': 'כתום בהיר', 'ממתין לתשלום': 'אדום בהיר', 'שולם': 'ירוק', 'בייצור': 'כחול',
  'מוכן למשלוח': 'טורקיז', 'נמסר': 'אפור בהיר', 'נסגר': 'אפור', 'בוטל': 'אפור, טקסט אפור' };
// צבע דחיפות: על מספר ההזמנה (עמודה A) ועל עמודת "דחיפות". [סימן, רקע, טקסט]
const URGENCY_COLORS = [['🔴', '#F4B6B0', '#7A1109'], ['💸', '#F4B6B0', '#7A1109'], ['⏳', '#FAD7A8', '#7A4100'], ['📅', '#FAD7A8', '#7A4100'], ['⚠', '#FAD7A8', '#7A4100'], ['🟠', '#FAD7A8', '#7A4100'], ['🔵', '#C9DDF7', '#123E7A'], ['🚚', '#C9DDF7', '#123E7A'], ['⚪', '#E4E4E4', '#333333']];
function colorStatuses_(sh) {
  const range = sh.getRange(2, 1, 999, ORDER_HEADERS.length);
  const st = colLetter_(COL['סטטוס']), urg = colLetter_(COL['דחיפות']);
  const urgRanges = [sh.getRange(2, 1, 999, 1), sh.getRange(2, COL['דחיפות'], 999, 1)];
  const due = colLetter_(COL['תאריך אספקה']);
  // שולם / בייצור בלי תאריך אספקה: התא הריק אדום (לפני צבע השורה)
  const noDue = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($' + due + '2="",OR(' + NEEDS_DUE_STATUSES.map(function (x) { return '$' + st + '2="' + x + '"'; }).join(',') + '))')
    .setBackground('#F4B6B0').setRanges([sh.getRange(2, COL['תאריך אספקה'], 999, 1)]).build();
  const rules = [noDue].concat(URGENCY_COLORS.map(function (u) {   // קודם דחיפות: כלל ראשון שמתאים קובע את צבע התא
    return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=ISNUMBER(SEARCH("' + u[0] + '",$' + urg + '2))')
      .setBackground(u[1]).setFontColor(u[2]).setBold(true).setRanges(urgRanges).build();
  })).concat(STATUS_COLORS.map(function (s) {
    const b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$' + st + '2="' + s[0] + '"').setBackground(s[1]);
    if (s[2]) b.setFontColor(s[2]);
    return b.setRanges([range]).build();
  }));
  sh.setConditionalFormatRules(rules);
  try {
    sh.getRange(1, COL['סטטוס']).setNote('צבע השורה לפי הסטטוס:\n' + STATUS_COLORS.map(function (s) { return s[0] + ': ' + STATUS_COLOR_NAMES[s[0]]; }).join('\n'));
    sh.getRange(1, COL['דחיפות']).setNote('מתעדכן לבד (בכל שינוי סטטוס / תאריך אספקה, וכל בוקר). הצבע מופיע גם על מספר ההזמנה.\n' +
      '🔴 באיחור, או תאריך האספקה בעוד 3 ימים או פחות\n💸 שולם ובוטל: להחזיר את הכסף (עד שממלאים "הוחזר")\n📅 שולם / בייצור בלי תאריך אספקה\n⏳ תקוע בשלב יותר מהמותר (לשונית הגדרות, "תקוע בשלב אחרי")\n⚠️ דף העבודה לא נוצר (עדיין "בהכנה…" אחרי 30 דקות): תפריט שורש → יצירת דף עבודה לשורה המסומנת\n🟠 תאריך האספקה השבוע (עד 7 ימים)\n🔵 הזמנה חדשה שעוד לא טופלה\n🚚 מוכן, משלוח: לתאם מועד\n⚪ ממתין ללקוח (תשלום / איסוף), עם מספר הימים ואם נשלחה תזכורת\nריק = בעבודה בלי לחץ זמן, או הסתיים');
    sh.getRange(1, COL['תאריך אספקה']).setNote('יום, תאריך ושעה משוערת. להקליד למשל 20/12/2026 14:00 (בלי שעה = 00:00, ואז הלקוח מקבל רק את היום). תא אדום = ההזמנה שולמה / בייצור ועוד אין תאריך אספקה: לקבוע.');
    sh.getRange(1, COL['הוחזר']).setNote('להזמנה ששולמה ובוטלה: כותבים כאן את התאריך שבו הכסף הוחזר. עד אז "דחיפות" מראה "💸 להחזיר".');
  } catch (e) { /* notes are optional */ }
}
/* ======================= תצוגה מקוצרת בלשונית "הזמנות" ======================= */
// העמודות הראשונות (מספר הזמנה, תאריך, סטטוס) קפואות, והעמודות הנדירות בקבוצות שמתקפלות בלחיצה על "−" / "+" מעל העמודות,
// או כולן יחד מהתפריט. הנתונים לא זזים ולא נמחקים.
const FROZEN_ORDER_COLS = 4;   // מספר הזמנה, תאריך, סטטוס, דחיפות
const COMPACT_HIDE = ['מזהה מוצר', 'אורך (ס"מ)', 'עומק (ס"מ)', 'גובה (ס"מ)', 'דף עבודה', 'שפה', 'מייל אישור נשלח', 'קופון שוחרר',
  'מייל ייצור נשלח', 'תאריך אושר', 'תאריך שולם', 'תאריך בייצור', 'תאריך מוכן למשלוח', 'תאריך נמסר',
  'תזכורת תשלום נשלחה', 'מייל מוכן נשלח', 'תזכורת איסוף נשלחה', 'מייל ביטול נשלח', 'תאריך אספקה שנשלח ללקוח', 'עדכונים בוואטסאפ', 'הודעת תודה נשלחה'];
/** עמודות נדירות → רצפים [עמודה ראשונה, כמה עמודות] (מספור מ-1) */
function compactRuns(headers) {
  const runs = [];
  headers.forEach(function (h, i) {
    if (COMPACT_HIDE.indexOf(String(h).trim()) === -1) return;
    const last = runs[runs.length - 1];
    if (last && last[0] + last[1] === i + 1) last[1]++; else runs.push([i + 1, 1]);
  });
  return runs;
}
function compactOrderView_(sh, keepOpen) {
  sh = sh || SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh || !sh.getLastColumn()) return [];
  sh.setFrozenColumns(FROZEN_ORDER_COLS);
  const last = sh.getLastColumn(), head = sh.getRange(1, 1, 1, last).getValues()[0];
  // קבוצות קודמות יוצאות (עמודות שזזו), ואז קבוצה לכל רצף של עמודות נדירות
  for (let c = 1; c <= last; c++) { const d = sh.getColumnGroupDepth(c); if (d > 0) sh.getRange(1, c, 1, 1).shiftColumnGroupDepth(-d); }
  const runs = compactRuns(head);
  runs.forEach(function (r) { sh.getRange(1, r[0], 1, r[1]).shiftColumnGroupDepth(1); });
  if (!keepOpen) sh.collapseAllColumnGroups();
  return runs;
}
function compactViewNow() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh) return safeAlert_('אין לשונית "' + SHEETS.ORDERS + '".');
  compactOrderView_(sh);
  notify_('תצוגה מקוצרת: העמודות הנדירות מקופלות. "+" מעל העמודות פותח קבוצה אחת, "הצגת כל העמודות" בתפריט פותח הכול.');
}
function fullViewNow() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.ORDERS);
  if (!sh) return;
  try { sh.expandAllColumnGroups(); } catch (e) { console.error(e); }
  notify_('כל העמודות מוצגות. "תצוגה מקוצרת" בתפריט מקפל שוב.');
}
function getFolder_() {
  const it = DriveApp.getFoldersByName(CONFIG.FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.FOLDER_NAME);
}
/* ======================= סדר בתיקיית הדרייב ======================= */
// שורש — דפי עבודה/
//   דפי עבודה/<שנה-חודש>/   ← <מספר הזמנה>_workplan.pdf (לפי חודש ההזמנה)
//   דוחות/<שנה>/            ← ייצוא הזמנות ל-PDF
//   ארכיון הזמנות/          ← הזמנות שהסתיימו (PDF + גיליון)
//   קרא אותי                ← הסבר קצר על המבנה
const DRIVE_DIRS = { WORK: 'דפי עבודה', REPORTS: 'דוחות', ARCHIVE: 'ארכיון הזמנות' };
const DRIVE_README = 'קרא אותי — מה יש בתיקייה';
function subFolder_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function monthKey_(d) { d = d instanceof Date && !isNaN(d) ? d : new Date(); return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM'); }
function workFolder_(orderDate) { return subFolder_(subFolder_(getFolder_(), DRIVE_DIRS.WORK), monthKey_(orderDate)); }
function reportsFolder_() { return subFolder_(subFolder_(getFolder_(), DRIVE_DIRS.REPORTS), monthKey_(new Date()).slice(0, 4)); }

/** לאן שייך קובץ ישן שנמצא ישר בתיקייה הראשית (לפי השם). null = להשאיר. */
function driveTarget(name) {
  name = String(name || '');
  if (/_workplan(\.pdf)?$/.test(name) || /^דף עבודה /.test(name)) return 'work';
  if (/^דוח הזמנות /.test(name)) return 'reports';
  if (/^ארכיון הזמנות /.test(name)) return 'archive';
  return null;
}

/** תפריט שורש ← "סידור תיקיית הדרייב": מעביר קבצים ישנים לתיקיות, ויוצר "קרא אותי". בטוח להריץ שוב. */
function organizeDrive() {
  const main = getFolder_(), files = main.getFiles();
  const moved = { work: 0, reports: 0, archive: 0 };
  while (files.hasNext()) {
    const f = files.next(), t = driveTarget(f.getName());
    if (!t) continue;
    const created = f.getDateCreated ? f.getDateCreated() : new Date();
    const dest = t === 'work' ? workFolder_(created)
      : t === 'reports' ? subFolder_(subFolder_(main, DRIVE_DIRS.REPORTS), monthKey_(created).slice(0, 4))
      : archiveFilesFolder_(subFolder_(main, DRIVE_DIRS.ARCHIVE));
    f.moveTo(dest); moved[t]++;
  }
  const ait = main.getFoldersByName(DRIVE_DIRS.ARCHIVE);
  if (ait.hasNext()) moved.archive += tidyArchiveFolder_(ait.next());
  driveReadme_(main);
  const msg = 'התיקייה בדרייב סודרה: ' + moved.work + ' דפי עבודה, ' + moved.reports + ' דוחות, ' + moved.archive + ' קבצי ארכיון הועברו לתיקיות.';
  notify_(msg);
  return moved;
}

function driveReadme_(main) {
  if (main.getFilesByName(DRIVE_README).hasNext()) return;
  const doc = DocumentApp.create(DRIVE_README), body = doc.getBody();
  const p = function (t, h) { const x = body.appendParagraph(t); if (h) x.setHeading(h); return rtl_(x); };
  p('מה יש בתיקייה "' + CONFIG.FOLDER_NAME + '"', DocumentApp.ParagraphHeading.TITLE);
  p('את הקבצים כאן יוצר הגיליון של ההזמנות (תפריט "שורש"). לא צריך לסדר אותם ביד.');
  p(DRIVE_DIRS.WORK + ' / <שנה-חודש>', DocumentApp.ParagraphHeading.HEADING2);
  p('דף עבודה לכל הזמנה: <מספר הזמנה>_workplan.pdf להדפסה. נוצר כדקה אחרי שההזמנה מגיעה, ומסודר לפי חודש ההזמנה.');
  p(DRIVE_DIRS.REPORTS + ' / <שנה>', DocumentApp.ParagraphHeading.HEADING2);
  p('קובצי PDF מ"ייצוא הזמנות ל-PDF (עם מסננים)".');
  p(DRIVE_DIRS.ARCHIVE, DocumentApp.ParagraphHeading.HEADING2);
  p('הזמנות שהסתיימו והוצאו מהלשונית "הזמנות" (תפריט "ארכיון: הזמנות שהסתיימו"): בתיקייה "' + ARCHIVE_FILES_DIR + '": PDF לקריאה וגיליון עם כל הפרטים לכל העברה. דפי העבודה ותיקיות התמונות של ההזמנות האלה עוברים לתיקיות "' + DRIVE_DIRS.WORK + '" ו"תמונות מהסדנה" שבתוכה.');
  p('קבצים ישנים שנשארו בתיקייה הראשית: תפריט "שורש" ← "סידור תיקיית הדרייב" מעביר אותם למקום.');
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(main);
}
function owner_() { return CONFIG.OWNER_EMAIL || Session.getEffectiveUser().getEmail(); }
function clean_(v) { return String(v === undefined || v === null ? '' : v).trim().slice(0, 2000); }
function num_(v) { const n = parseFloat(String(v || '').replace(',', '.')); return isFinite(n) && n > 0 ? n : ''; }
function esc_(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function fmtDate_(d) { return d instanceof Date ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy') : String(d || ''); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function notify_(msg) { console.log(msg); try { SpreadsheetApp.getActive().toast(msg, CONFIG.BUSINESS_NAME, 15); } catch (e) { /* no UI */ } }
function safeAlert_(msg) { try { SpreadsheetApp.getUi().alert(msg); } catch (e) { console.log(msg); } }
