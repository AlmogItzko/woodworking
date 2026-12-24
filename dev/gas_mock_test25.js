// WhatsApp order updates through Kapso (Apps Script, mocked): consent box saved as 'עדכונים בוואטסאפ'; setting
// 'הודעות וואטסאפ ללקוח' (default לא); approved Meta templates sent with UrlFetchApp to the Kapso API instead of the
// customer emails; failure → email + ✗ line + internal note; English / no consent / setting off → email as before;
// 'received' and 'production' go in addition to the emails, once; the test menu item.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const iso = ctx.Utilities.formatDate; const p2 = n => ('0' + n).slice(-2);
ctx.Utilities.formatDate = (d, tz, f) => f === 'dd/MM' ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) : f === 'dd/MM/yyyy' ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() : f === 'dd/MM HH:mm' ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : f === 'u' ? String(d.getDay() || 7) : iso(d);
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', moveTo() {}, setTrashed() {} });
const alerts = []; let promptAnswer = '055-4697875';
const UI = { alert: (t, m) => { alerts.push(m === undefined ? t : t + ' | ' + m); return 'NO'; }, prompt: () => ({ getSelectedButton: () => 'OK', getResponseText: () => promptAnswer }),
  createMenu: () => chain, ButtonSet: { YES_NO: 1, OK_CANCEL: 2 }, Button: { YES: 'YES', OK: 'OK' } };
ctx.SpreadsheetApp.getUi = () => UI;
const calls = []; let reply = { code: 200, body: { messages: [{ id: 'wamid.1' }] } };
ctx.UrlFetchApp = { fetch: (url, o) => { calls.push({ url, o, p: JSON.parse(o.payload) }); return { getResponseCode: () => reply.code, getContentText: () => JSON.stringify(reply.body) }; } };
ctx.setup();
const O = sheets['הזמנות'], S = sheets['הגדרות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;
const P = ctx.PropertiesService._store;
const setS = (k, v) => S.rows.forEach(r => { if (r[0] === k) r[1] = v; });
const cell = (rw, h) => O.rows[rw - 1][col(h)];
const set = (rw, h, v) => { O.rows[rw - 1][col(h)] = v; };
const editCell = (rw, h, value, oldValue) => { set(rw, h, value); ctx.onStatusEdit({ range: O.getRange(rw, C(h)), value, oldValue }); };
const order = o => { const a = JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'דנה', phone: '050-' + (1000000 + Math.floor(Math.random() * 8999999)), email: 'dana@gmail.com', product: 'ספסל (balcony-bench)', product_id: 'balcony-bench', language: 'he', whatsapp_updates: 'yes' }, o) }).s); assert.ok(a.ok, JSON.stringify(a)); return O.rows.findIndex(q => q[0] === a.id) + 1; };
const customerMails = () => sent.filter(x => x.to === 'dana@gmail.com' || x.to === 'en@gmail.com');

// === 1. setup: columns + setting off by default; config
assert.ok(col('עדכונים בוואטסאפ') !== -1 && col('הודעות וואטסאפ') === col('עדכונים בוואטסאפ') + 1, 'new columns');
assert.ok(S.rows.some(r => r[0] === 'הודעות וואטסאפ ללקוח' && r[1] === 'לא'), 'setting off by default');
assert.strictEqual(vm.runInContext('CONFIG.KAPSO_PHONE_NUMBER_ID', ctx), '1568194803041557');
assert.ok(!/KAPSO_API_KEY\\s*[:=]\\s*['"][0-9a-f]{20,}/.test(fs.readFileSync(require('path').join(__dirname, '../google-sheets/Code.gs'), 'utf8')), 'no API key written in the code');
assert.strictEqual(Object.keys(vm.runInContext('WA_TEMPLATES', ctx)).length, 14);

// === 2. consent saved
let r1 = order({}); assert.strictEqual(cell(r1, 'עדכונים בוואטסאפ'), 'כן');
let r0 = order({ whatsapp_updates: undefined }); assert.strictEqual(cell(r0, 'עדכונים בוואטסאפ'), 'לא', 'unticked → לא');
assert.strictEqual(calls.length, 0, 'setting off → no WhatsApp calls');

// === 3. helpers
assert.ok(ctx.waAllowed(true, true, 'he', '050-1234567', true));
assert.ok(!ctx.waAllowed(false, true, 'he', '050-1234567', true), 'setting off');
assert.ok(!ctx.waAllowed(true, false, 'he', '050-1234567', true), 'no consent');
assert.ok(!ctx.waAllowed(true, true, 'en', '050-1234567', true), 'English → email');
assert.ok(!ctx.waAllowed(true, true, 'he', '123', true), 'bad phone');
assert.ok(!ctx.waAllowed(true, true, 'he', '050-1234567', false), 'no key');
// every phone form the order form accepts → one WhatsApp number (the 0 after 972 is dropped)
[['054-5410844', '972545410844'], ['+972 54-541-0844', '972545410844'], ['+972 054-5410844', '972545410844'], ['00972-054-5410844', '972545410844'],
 ['972545410844', '972545410844'], ['9720545410844', '972545410844'], ["'0545410844", '972545410844'], ['+44 20 7946 0958', '442079460958'], ['0044 20 7946 0958', '442079460958']]
  .forEach(([v, want]) => assert.strictEqual(ctx.waPhone_(v), want, 'waPhone_ ' + v));
assert.ok(ctx.waUrl_('+972 054-5410844', 'דנה', 'SH-1', '', 'he').startsWith('https://wa.me/972545410844?'), 'wa.me link without the 0');
assert.strictEqual(ctx.waParam('a\\nb\\t c      d'), 'a b  c   d'); assert.strictEqual(ctx.waParam(''), '-');
const pl = JSON.parse(JSON.stringify(ctx.waPayload('972501234567', 'shoresh_order_approved', ['דנה', 'SH-1'])));
assert.deepStrictEqual(pl, { messaging_product: 'whatsapp', recipient_type: 'individual', to: '972501234567', type: 'template',
  template: { name: 'shoresh_order_approved', language: { code: 'he' }, components: [{ type: 'body', parameters: [{ type: 'text', text: 'דנה' }, { type: 'text', text: 'SH-1' }] }] } });

// === 4. on + key: messages go by WhatsApp instead of email
setS('הודעות וואטסאפ ללקוח', 'כן');
assert.strictEqual(ctx.waSendTemplate_('050-1234567', 'x', []).error, 'חסר KAPSO_API_KEY ב-Script Properties', 'no key → clear error');
P.KAPSO_API_KEY = 'test-key';
sent.length = 0;
let r2 = order({});
const rec = calls.filter(c => c.p.template.name === 'shoresh_order_received_v2');
assert.strictEqual(rec.length, 1, 'order received by WhatsApp');
assert.strictEqual(rec[0].url, 'https://api.kapso.ai/meta/whatsapp/v24.0/1568194803041557/messages');
assert.strictEqual(rec[0].o.headers['X-API-Key'], 'test-key'); assert.strictEqual(rec[0].o.method, 'post');
assert.ok(/^9725\\d{8}$/.test(rec[0].p.to), 'international number: ' + rec[0].p.to);
assert.deepStrictEqual(rec[0].p.template.components[0].parameters.map(x => x.text), ['דנה', cell(r2, 'מספר הזמנה')]);
assert.ok(customerMails().some(x => /קיבלנו את ההזמנה/.test(x.subj)), 'receipt email still sent (record)');
assert.ok(/^\\d{2}\\/\\d{2} \\d{2}:\\d{2} התקבלה ✓$|התקבלה ✓/.test(cell(r2, 'הודעות וואטסאפ')), 'log: ' + cell(r2, 'הודעות וואטסאפ'));
// approved
set(r2, 'מחיר (₪)', 1000); set(r2, 'קישור לתשלום', 'בביט למספר 054-5410844'); sent.length = 0; calls.length = 0;
editCell(r2, 'סטטוס', 'אושר', 'חדש');
let c = calls.find(x => x.p.template.name === 'shoresh_order_approved_v2');
assert.ok(c, 'approved template'); const v = c.p.template.components[0].parameters.map(x => x.text);
assert.strictEqual(v.length, 5); assert.ok(/^₪/.test(v[3]) && v[4] === 'בביט למספר 054-5410844', JSON.stringify(v));
assert.strictEqual(customerMails().length, 0, 'no approval email'); assert.ok(cell(r2, 'מייל אישור נשלח') instanceof Date, 'marked as sent');
assert.ok(/אושרה ✓/.test(cell(r2, 'הודעות וואטסאפ').split('\\n')[0]), 'newest log line on top');
// payment reminder (WhatsApp-only customer, no email)
let r3 = order({ email: '' }); set(r3, 'מחיר (₪)', 900); editCell(r3, 'סטטוס', 'אושר', 'חדש');
set(r3, 'תאריך אושר', new Date(Date.now() - 5 * 864e5)); calls.length = 0;
const due = ctx.paymentRemindersDue(O.rows.slice(1), new Date(), 2).map(x => x.id);
assert.ok(due.includes(cell(r3, 'מספר הזמנה')), 'WhatsApp-only order is due for a reminder');
assert.ok(ctx.paymentReminder_(r3, false)); assert.ok(calls.some(x => x.p.template.name === 'shoresh_payment_reminder_v2'));
assert.ok(cell(r3, 'תזכורת תשלום נשלחה') instanceof Date);
// production: WhatsApp once, photo email logic unchanged
calls.length = 0; editCell(r2, 'סטטוס', 'שולם', 'אושר'); editCell(r2, 'סטטוס', 'בייצור', 'שולם');
assert.strictEqual(calls.filter(x => x.p.template.name === 'shoresh_in_production_v2').length, 1);
assert.deepStrictEqual(calls.find(x => x.p.template.name === 'shoresh_in_production_v2').p.template.components[0].parameters.map(x => x.text).join('|'), 'דנה|' + cell(r2, 'מספר הזמנה'), 'production: name + order no.');
editCell(r2, 'סטטוס', 'בייצור', 'בייצור');
assert.strictEqual(calls.filter(x => x.p.template.name === 'shoresh_in_production_v2').length, 1, 'only once');
// ready: pickup / delivery
set(r2, 'אופן קבלה', 'איסוף עצמי'); calls.length = 0; sent.length = 0;
editCell(r2, 'סטטוס', 'מוכן למשלוח', 'בייצור');
c = calls.find(x => x.p.template.name === 'shoresh_ready_pickup_v2'); assert.ok(c, 'ready for pickup');
assert.strictEqual(c.p.template.components[0].parameters[3].text, 'קיבוץ מעוז חיים', 'default address, bare');
assert.strictEqual(c.p.template.components[0].parameters[4].text, 'נתאם איתך בהודעה', 'no hours → fallback');
setS('ימים ושעות איסוף', 'א׳–ה׳ 16:00–19:00'); setS('כתובת הסדנה', 'האלון 5, חיפה');
assert.strictEqual(ctx.pickupAddress_(), 'האלון 5, חיפה'); assert.strictEqual(ctx.pickupHours_(), 'א׳–ה׳ 16:00–19:00');
assert.strictEqual(customerMails().length, 0); assert.ok(cell(r2, 'מייל מוכן נשלח') instanceof Date);
let r4 = order({}); set(r4, 'אופן קבלה', 'משלוח'); calls.length = 0; editCell(r4, 'סטטוס', 'מוכן למשלוח', 'בייצור');
c = calls.find(x => x.p.template.name === 'shoresh_ready_delivery_v2'); assert.ok(c);
assert.strictEqual(c.p.template.components[0].parameters.length, 4); const dv = c.p.template.components[0].parameters[3].text;
assert.ok(dv.startsWith('יום ') || dv === 'מועד שנתאם איתך בקרוב', dv);
let r4b = order({}); set(r4b, 'אופן קבלה', 'משלוח'); set(r4b, 'תאריך אספקה', ''); calls.length = 0; ctx.readyEmail_(r4b, true);
assert.strictEqual(calls.find(x => x.p.template.name === 'shoresh_ready_delivery_v2').p.template.components[0].parameters[3].text, 'מועד שנתאם איתך בקרוב');
set(r4b, 'תאריך אספקה', new Date(2027, 0, 5, 10, 0)); set(r4b, 'מייל מוכן נשלח', ''); calls.length = 0; ctx.readyEmail_(r4b, true);
assert.ok(calls.find(x => x.p.template.name === 'shoresh_ready_delivery_v2').p.template.components[0].parameters[3].text.includes('05/01/2027 בשעה 10:00'));
// pickup reminder
calls.length = 0; assert.ok(ctx.pickupReminder_(r2, true)); c = calls.find(x => x.p.template.name === 'shoresh_pickup_reminder_v2'); assert.ok(c);
assert.strictEqual(c.p.template.components[0].parameters[3].text, 'האלון 5, חיפה', 'reminder address');
// delivery date
let r5 = order({}); set(r5, 'סטטוס', 'בייצור'); set(r5, 'תאריך אספקה', new Date(2027, 0, 10)); calls.length = 0; sent.length = 0;
assert.ok(ctx.dueDateEmail_(r5, false));
c = calls.find(x => x.p.template.name === 'shoresh_due_delivery'); assert.ok(c && /10\\/01\\/2027/.test(c.p.template.components[0].parameters[2].text), 'date param');
assert.strictEqual(customerMails().length, 0); assert.strictEqual(+cell(r5, 'תאריך אספקה שנשלח ללקוח'), +new Date(2027, 0, 10));
// delivery date: pickup → shoresh_due_pickup; new template missing (132001) → old shoresh_delivery_date
{ const keep = ctx.UrlFetchApp; let missing = false; const cl = [];
  ctx.UrlFetchApp = { fetch: (url, o) => { const p = JSON.parse(o.payload); cl.push(p); const bad = missing && p.template.name.startsWith('shoresh_due_');
    return { getResponseCode: () => bad ? 400 : 200, getContentText: () => JSON.stringify(bad ? { error: { message: '(#132001) Template name does not exist', code: 132001 } } : { messages: [{ id: 'wamid.D' }] }) }; } };
  let rp = order({}); set(rp, 'אופן קבלה', 'איסוף עצמי'); set(rp, 'סטטוס', 'בייצור'); set(rp, 'תאריך אספקה', new Date(2027, 0, 11, 17, 0));
  assert.ok(ctx.dueDateEmail_(rp, false)); assert.strictEqual(cl[cl.length - 1].template.name, 'shoresh_due_pickup');
  assert.ok(cl[cl.length - 1].template.components[0].parameters[2].text.includes('בשעה 17:00'));
  missing = true; cl.length = 0; let rq = order({}); set(rq, 'סטטוס', 'בייצור'); set(rq, 'תאריך אספקה', new Date(2027, 0, 12));
  assert.ok(ctx.dueDateEmail_(rq, false)); assert.strictEqual(cl[cl.length - 1].template.name, 'shoresh_delivery_date', 'fallback to old template');
  assert.ok(cell(rq, 'הודעות וואטסאפ').includes('תאריך אספקה ✓'));
  ctx.UrlFetchApp = keep; }
// cancelled (paid → refund sentence)
let r6 = order({}); set(r6, 'תאריך שולם', new Date()); calls.length = 0; sent.length = 0;
editCell(r6, 'סטטוס', 'בוטל', 'שולם');
c = calls.find(x => x.p.template.name === 'shoresh_order_cancelled_v2'); assert.ok(c);
assert.strictEqual(c.p.template.components[0].parameters[2].text, 'ההחזר על התשלום יועבר אליך בימים הקרובים.');
assert.strictEqual(customerMails().length, 0); assert.ok(cell(r6, 'מייל ביטול נשלח') instanceof Date);

// === 5. failure → email instead, ✗ in the log, internal note
reply = { code: 400, body: { error: { message: 'Template name does not exist in the translation' } } };
let r7 = order({}); set(r7, 'מחיר (₪)', 700); sent.length = 0;
editCell(r7, 'סטטוס', 'אושר', 'חדש');
assert.ok(customerMails().some(x => /אישור הזמנה/.test(x.subj)), 'approval email as fallback');
assert.ok(/אושרה ✗ Template name does not exist/.test(cell(r7, 'הודעות וואטסאפ')), cell(r7, 'הודעות וואטסאפ'));
assert.ok(/וואטסאפ "אושרה" לא נשלח/.test(cell(r7, 'הערות פנימיות')), 'internal note');
reply = { code: 200, body: { messages: [{ id: 'wamid.2' }] } };

// === 6. English / no consent → email; setting off → email
sent.length = 0; calls.length = 0;
let r8 = order({ language: 'en', email: 'en@gmail.com' }); set(r8, 'מחיר (₪)', 700); editCell(r8, 'סטטוס', 'אושר', 'חדש');
assert.strictEqual(calls.length, 0, 'English: no WhatsApp'); assert.ok(customerMails().some(x => /Order confirmation/.test(x.subj)));
let r9 = order({ whatsapp_updates: '' }); set(r9, 'מחיר (₪)', 700); calls.length = 0; editCell(r9, 'סטטוס', 'אושר', 'חדש');
assert.strictEqual(calls.length, 0, 'no consent: no WhatsApp');
setS('הודעות וואטסאפ ללקוח', 'לא'); let r10 = order({}); assert.strictEqual(calls.length, 0, 'setting off');
setS('הודעות וואטסאפ ללקוח', 'כן');

// === 7. test menu item
calls.length = 0; alerts.length = 0;
promptAnswer = '050-7777777';
const t = ctx.whatsappTestNow();
assert.ok(t.ok && calls[0].p.to === '972507777777' && calls[0].p.template.name === 'shoresh_order_received_v2', 'test message');
assert.ok(/נשלח ✓/.test(alerts.join()), alerts.join());
delete P.KAPSO_API_KEY; alerts.length = 0; ctx.whatsappTestNow(); assert.ok(/חסר המפתח של Kapso/.test(alerts.join()), 'missing key explained');
// === 8. channel per stage (הגדרות → 'ערוץ: …')
P.KAPSO_API_KEY = 'test-key';
const CH = vm.runInContext('WA_CHANNEL_ROWS', ctx);
assert.strictEqual(Object.keys(CH).length, 9);
Object.keys(CH).forEach(k => assert.ok(S.rows.some(r => r[0] === CH[k]), 'settings row ' + CH[k]));
assert.strictEqual(S.rows.find(r => r[0] === 'ערוץ: התקבלה')[1], 'שניהם'); assert.strictEqual(S.rows.find(r => r[0] === 'ערוץ: בייצור')[1], 'שניהם');
assert.strictEqual(S.rows.find(r => r[0] === 'ערוץ: אושרה')[1], 'וואטסאפ');
assert.strictEqual(ctx.channelOf('ready_pickup', { 'ערוץ: מוכן': 'מייל' }), 'מייל', 'ready_* share one row');
assert.strictEqual(ctx.channelOf('approved', { 'ערוץ: אושרה': 'משהו' }), 'וואטסאפ', 'bad value → default');
assert.strictEqual(ctx.channelOf('received', {}), 'שניהם');
// מייל: no WhatsApp at all
setS('ערוץ: אושרה', 'מייל');
let a1 = order({}); set(a1, 'מחיר (₪)', 800); calls.length = 0; sent.length = 0;
editCell(a1, 'סטטוס', 'אושר', 'חדש');
assert.strictEqual(calls.filter(x => x.p.template.name === 'shoresh_order_approved_v2').length, 0, 'מייל → no WhatsApp');
assert.ok(customerMails().some(x => /אישור הזמנה/.test(x.subj)), 'מייל → email');
// שניהם: both
setS('ערוץ: אושרה', 'שניהם');
let a2 = order({}); set(a2, 'מחיר (₪)', 800); calls.length = 0; sent.length = 0;
editCell(a2, 'סטטוס', 'אושר', 'חדש');
assert.strictEqual(calls.filter(x => x.p.template.name === 'shoresh_order_approved_v2').length, 1, 'שניהם → WhatsApp');
assert.ok(customerMails().some(x => /אישור הזמנה/.test(x.subj)), 'שניהם → email too');
setS('ערוץ: אושרה', 'וואטסאפ');
// received: וואטסאפ → no receipt email when WhatsApp went out
setS('ערוץ: התקבלה', 'וואטסאפ'); sent.length = 0; calls.length = 0;
let a3 = order({});
assert.strictEqual(calls.filter(x => x.p.template.name === 'shoresh_order_received_v2').length, 1);
assert.ok(!customerMails().some(x => /קיבלנו את ההזמנה/.test(x.subj)), 'received by WhatsApp only');
setS('ערוץ: התקבלה', 'מייל'); sent.length = 0; calls.length = 0;
let a4 = order({});
assert.strictEqual(calls.length, 0); assert.ok(customerMails().some(x => /קיבלנו את ההזמנה/.test(x.subj)), 'received by email only');
setS('ערוץ: התקבלה', 'שניהם');
// payment reminder on מייל for a WhatsApp-only customer (no email) → not due
setS('ערוץ: תזכורת תשלום', 'מייל');
let a5 = order({ email: '' }); set(a5, 'מחיר (₪)', 900); set(a5, 'סטטוס', 'אושר'); set(a5, 'תאריך אושר', new Date(Date.now() - 5 * 864e5));
assert.ok(!ctx.paymentRemindersDue(O.rows.slice(1), new Date(), 2).map(x => x.id).includes(cell(a5, 'מספר הזמנה')), 'מייל + no email → no reminder');
setS('ערוץ: תזכורת תשלום', 'וואטסאפ');
assert.ok(ctx.paymentRemindersDue(O.rows.slice(1), new Date(), 2).map(x => x.id).includes(cell(a5, 'מספר הזמנה')), 'וואטסאפ → reminder due');
// === 9. thank-you after 'נמסר'
let trig = []; ctx.ScriptApp = { getProjectTriggers: () => trig, deleteTrigger: t => { trig = trig.filter(x => x !== t); },
  newTrigger: name => { const c = { timeBased: () => c, after: ms => { c.ms = ms; return c; }, create: () => { trig.push({ name, ms: c.ms, getHandlerFunction: () => name }); return c; } }; return c; } };
assert.strictEqual(ctx.thanksDelayMin(''), 60); assert.strictEqual(ctx.thanksDelayMin(0), 0); assert.strictEqual(ctx.thanksDelayMin('15'), 15);
assert.strictEqual(ctx.thanksDelayMin('לא'), null); assert.strictEqual(ctx.thanksDelayMin('abc'), 60);
['הודעת תודה אחרי (דקות)', 'קישור לביקורת בגוגל', 'קישור אינסטגרם', 'קישור פייסבוק', 'קישור יוטיוב', 'קישור טיקטוק', 'ערוץ: תודה'].forEach(k => assert.ok(S.rows.some(r => r[0] === k), 'setting ' + k));
assert.ok(col('הודעת תודה נשלחה') !== -1);
let L = ctx.thanksLinks({ 'קישור אינסטגרם': 'https://www.instagram.com/_wood.nuts_/', 'קישור פייסבוק': 'not a link', 'קישור לביקורת בגוגל': '' });
assert.strictEqual(L.review, ''); assert.strictEqual(L.social.map(x => x.he).join(), 'אינסטגרם', 'only real links');
setS('הודעת תודה אחרי (דקות)', 30);
let t1 = order({}); set(t1, 'מחיר (₪)', 800); calls.length = 0; sent.length = 0;
editCell(t1, 'סטטוס', 'נמסר', 'מוכן למשלוח');
const id1 = cell(t1, 'מספר הזמנה');
assert.ok(P['THANKS_' + id1] && Number(P['THANKS_' + id1]) > Date.now() + 29 * 60000, 'queued ~30 min');
assert.ok(trig.some(t => t.getHandlerFunction() === 'sendThanksDue' && t.ms >= 30 * 60000), 'trigger after 30 min');
assert.strictEqual(ctx.sendThanksDue(), 0, 'not yet'); assert.ok(trig.some(t => t.getHandlerFunction() === 'sendThanksDue'), 'rescheduled');
P['THANKS_' + id1] = String(Date.now() - 1000);
assert.strictEqual(ctx.sendThanksDue(), 1);
let c9 = calls.find(x => x.p.template.name === 'shoresh_thank_you_v2'); assert.ok(c9, 'thank-you template');
const tv = c9.p.template.components[0].parameters.map(x => x.text);
assert.strictEqual(tv.length, 3); assert.strictEqual(tv[2], 'נשמח לשמוע מה דעתכם.', 'no review link yet → placeholder sentence'); assert.ok(tv[1].startsWith('באינסטגרם: https://www.instagram.com'), tv[1]);
assert.ok(cell(t1, 'הודעת תודה נשלחה') instanceof Date); assert.strictEqual(customerMails().length, 0, 'WhatsApp channel → no email');
P['THANKS_' + id1] = String(Date.now() - 1000); calls.length = 0; ctx.sendThanksDue();
assert.strictEqual(calls.length, 0, 'only once');
// review link + email (English order), immediate
setS('קישור לביקורת בגוגל', 'https://g.page/r/TEST/review'); setS('הודעת תודה אחרי (דקות)', 0);
let t2 = order({ language: 'en', email: 'en@gmail.com' }); sent.length = 0;
editCell(t2, 'סטטוס', 'נמסר', 'מוכן למשלוח');
const m9 = customerMails().find(x => /Thank you/.test(x.subj)); assert.ok(m9, 'English email at once');
assert.ok(m9.html.includes('g.page/r/TEST/review') && /Instagram/.test(m9.html), 'review + Instagram links');
// moved back before the time → not sent
setS('הודעת תודה אחרי (דקות)', 10);
let t3 = order({}); editCell(t3, 'סטטוס', 'נמסר', 'מוכן למשלוח'); set(t3, 'סטטוס', 'בייצור');
P['THANKS_' + cell(t3, 'מספר הזמנה')] = String(Date.now() - 1000); calls.length = 0; sent.length = 0;
ctx.sendThanksDue(); assert.strictEqual(calls.length + customerMails().length, 0, 'status went back → nothing');
// לא = off
setS('הודעת תודה אחרי (דקות)', 'לא');
let t4 = order({}); editCell(t4, 'סטטוס', 'נמסר', 'מוכן למשלוח'); assert.ok(!P['THANKS_' + cell(t4, 'מספר הזמנה')], 'off → not queued');
// error text: full details once each (message · user message · details · code), never the same text twice
reply = { code: 400, body: { error: { message: '(#100) Invalid parameter', error_user_msg: 'Bad param', error_data: { details: 'Parameter name is missing' }, code: 100, error_subcode: 2494073 } } };
assert.strictEqual(ctx.waSendTemplate_('050-1234567', 'x', []).error, '(#100) Invalid parameter · Bad param · Parameter name is missing · קוד 100/2494073');
reply = { code: 400, body: { error: { error_user_msg: 'Only user text' } } };
assert.strictEqual(ctx.waSendTemplate_('050-1234567', 'x', []).error, 'Only user text', 'user message not repeated');
reply = { code: 401, body: { error: 'Invalid API key' } };
assert.strictEqual(ctx.waSendTemplate_('050-1234567', 'x', []).error, '"Invalid API key"');
reply = { code: 200, body: { messages: [{ id: 'wamid.1' }] } };
// === 10. template language: 132001 → next language, remembered
P.KAPSO_API_KEY = 'test-key'; delete P.WA_TEMPLATE_LANG;
ctx.UrlFetchApp = { fetch: (url, o) => { const p = JSON.parse(o.payload); calls.push({ url, o, p }); const ok = p.template.language.code === 'en_US';
  return { getResponseCode: () => ok ? 200 : 400, getContentText: () => JSON.stringify(ok ? { messages: [{ id: 'wamid.L' }] } : { error: { message: '(#132001) Template name does not exist in the translation', code: 132001 } }) }; } };
calls.length = 0;
let rl = ctx.waSendTemplate_('050-7777777', 'shoresh_order_received', ['a', 'b', 'c']);
assert.ok(rl.ok, JSON.stringify(rl)); assert.strictEqual(calls.map(c => c.p.template.language.code).join(), 'he,iw,he_IL,en_US', 'tries in order');
assert.strictEqual(P.WA_TEMPLATE_LANG, 'en_US', 'remembered');
calls.length = 0; ctx.waSendTemplate_('050-7777777', 'shoresh_order_received', ['a', 'b', 'c']);
assert.strictEqual(calls.length, 1); assert.strictEqual(calls[0].p.template.language.code, 'en_US', 'next time straight to en_US');
ctx.UrlFetchApp = { fetch: (url, o) => { calls.push({ p: JSON.parse(o.payload) }); return { getResponseCode: () => 400, getContentText: () => JSON.stringify({ error: { message: '(#100) Invalid parameter', code: 100 } }) }; } };
calls.length = 0; rl = ctx.waSendTemplate_('050-7777777', 'x', ['a']);
assert.ok(!rl.ok && calls.length === 1, 'other errors: no language retries');
calls.length = 0; rl = ctx.waSendTemplate_('055-4697875', 'x', ['a']);
assert.ok(!rl.ok && calls.length === 0 && /מספר הוואטסאפ של העסק/.test(rl.error), 'business number refused before calling');
// === 11. 'בייצור' with a workshop photo (template with an image header) + 'more photos in your email'
P.KAPSO_API_KEY = 'test-key'; P.WA_TEMPLATE_LANG = 'he';
const up = [], msgs = []; let uploadOk = true;
ctx.UrlFetchApp = { fetch: (url, o) => {
  if (url.endsWith('/media')) { up.push({ url, o }); return { getResponseCode: () => uploadOk ? 200 : 400, getContentText: () => JSON.stringify(uploadOk ? { id: 'MEDIA1' } : { error: { message: 'bad file' } }) }; }
  const p = JSON.parse(o.payload); msgs.push(p); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ messages: [{ id: 'wamid.P' }] }) }; } };
const img = (name, type, mb) => ({ name, blob: { getContentType: () => type, getBytes: () => ({ length: Math.round(mb * 1048576) }), getName: () => name } });
let photos = [];
ctx.folderPhotos_ = () => photos;
const prodRun = (setup) => { const r = order({}); setup && setup(r); up.length = 0; msgs.length = 0; sent.length = 0; editCell(r, 'סטטוס', 'בייצור', 'שולם'); return r; };
const photoMails = () => customerMails().filter(x => /בעבודה|התחלנו לבנות/.test(x.subj));
// default channel שניהם, 3 photos: WhatsApp with photo 1 + 'more in email', and the photo email
photos = [img('1.jpg', 'image/jpeg', 1), img('2.jpg', 'image/jpeg', 1), img('3.jpg', 'image/jpeg', 1)];
let p1 = prodRun();
assert.strictEqual(up.length, 1); assert.ok(up[0].url.endsWith('/1568194803041557/media') && up[0].o.headers['X-API-Key'] === 'test-key' && up[0].o.payload.messaging_product === 'whatsapp' && up[0].o.payload.file, 'upload');
let pm = msgs.find(m => m.template.name === 'shoresh_in_production_photo_v3'); assert.ok(pm, 'photo template');
assert.deepStrictEqual(JSON.parse(JSON.stringify(pm.template.components[0])), { type: 'header', parameters: [{ type: 'image', image: { id: 'MEDIA1' } }] });
assert.strictEqual(pm.template.components[1].parameters[3].text, 'עוד תמונות מחכות לך במייל.');
assert.ok(!msgs.some(m => m.template.name === 'shoresh_in_production_v2'), 'not also the text one');
assert.strictEqual(photoMails().length, 1, 'photo email sent too'); assert.ok(cell(p1, 'הודעות וואטסאפ').includes('בייצור + תמונה ✓'));
// once only
msgs.length = 0; editCell(p1, 'סטטוס', 'בייצור', 'בייצור'); assert.strictEqual(msgs.length, 0, 'only once');
// channel וואטסאפ, 1 photo: still 'more photos in your email' (owner 24/12) → the photo email goes too
setS('ערוץ: בייצור', 'וואטסאפ'); photos = [img('1.jpg', 'image/jpeg', 1)];
prodRun();
pm = msgs.find(m => m.template.name === 'shoresh_in_production_photo_v3');
assert.strictEqual(pm.template.components[1].parameters[3].text, 'עוד תמונות מחכות לך במייל.'); assert.strictEqual(photoMails().length, 1, 'promised → email sent');
// no email on the order → the other sentence, no email
{ const pn = prodRun(r => set(r, 'אימייל', '')); pm = msgs.find(m => m.template.name === 'shoresh_in_production_photo_v3');
  assert.strictEqual(pm.template.components[1].parameters[3].text, 'נשלח עוד עדכונים בהמשך.'); }
// channel וואטסאפ, 3 photos: email still sent (it was promised)
photos = [img('1.jpg', 'image/jpeg', 1), img('2.jpg', 'image/jpeg', 1), img('3.jpg', 'image/jpeg', 1)];
prodRun(); assert.strictEqual(photoMails().length, 1, 'more photos → email');
// no photos → plain text template
photos = []; prodRun();
assert.ok(msgs.some(m => m.template.name === 'shoresh_in_production_v2') && up.length === 0, 'no photo → text template');
// too big / wrong type skipped; upload failure → text template
photos = [img('big.jpg', 'image/jpeg', 6), img('x.heic', 'image/heic', 1)]; prodRun();
assert.strictEqual(up.length, 0, 'nothing suitable to upload'); assert.ok(msgs.some(m => m.template.name === 'shoresh_in_production_v2'));
photos = [img('1.jpg', 'image/jpeg', 1)]; uploadOk = false; let p6 = prodRun();
assert.ok(msgs.some(m => m.template.name === 'shoresh_in_production_v2') && !msgs.some(m => m.template.name === 'shoresh_in_production_photo_v3'), 'upload failed → text template');
assert.ok(cell(p6, 'הודעות וואטסאפ').includes('בייצור + תמונה ✗ העלאת התמונה'), cell(p6, 'הודעות וואטסאפ'));
uploadOk = true; setS('ערוץ: בייצור', 'שניהם');
// channel מייל: nothing on WhatsApp
setS('ערוץ: בייצור', 'מייל'); photos = [img('1.jpg', 'image/jpeg', 1)]; prodRun(); assert.strictEqual(msgs.length + up.length, 0); setS('ערוץ: בייצור', 'שניהם');
// === 12. _v2 templates: not approved yet (132001) → old template with the old values
{ const keep = ctx.UrlFetchApp, cl = [];
  ctx.UrlFetchApp = { fetch: (url, o) => { const p = JSON.parse(o.payload); cl.push(p); const bad = p.template.name.endsWith('_v2');
    return { getResponseCode: () => bad ? 400 : 200, getContentText: () => JSON.stringify(bad ? { error: { message: '(#132001) Template name does not exist in the translation', code: 132001 } } : { messages: [{ id: 'wamid.V' }] }) }; } };
  let rv = order({}); set(rv, 'אופן קבלה', 'איסוף עצמי'); set(rv, 'מייל מוכן נשלח', ''); cl.length = 0;
  ctx.readyEmail_(rv, true);
  const last = cl[cl.length - 1]; assert.strictEqual(last.template.name, 'shoresh_ready_pickup', 'fallback to old name');
  assert.strictEqual(last.template.components[0].parameters.map(x => x.text).join('|'), 'דנה|' + cell(rv, 'מספר הזמנה') + '|ספסל|כתובת הסדנה: ' + ctx.pickupAddress_() + '.', 'old values');
  assert.ok(cell(rv, 'הודעות וואטסאפ').includes('מוכן לאיסוף ✓ (נוסח ישן)'), cell(rv, 'הודעות וואטסאפ'));
  // other errors (e.g. bad phone number) → no fallback
  cl.length = 0; const r = ctx.waSendKind_('050-1234567', 'received', ['a', 'b'], ['a', 'b', 'c']); assert.ok(r.ok && r.oldTemplate);
  assert.ok(cl.some(p => p.template.name === 'shoresh_order_received_v2') && cl[cl.length - 1].template.components[0].parameters.length === 3);
  ctx.UrlFetchApp = keep; }
// === 13. new order → you: email with the folder link, WhatsApp to your own number
{ const keep = ctx.UrlFetchApp, cl = [];
  ctx.UrlFetchApp = { fetch: (url, o) => { cl.push(JSON.parse(o.payload)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ messages: [{ id: 'wamid.O' }] }) }; } };
  let ro = order({}); cl.length = 0; const o = ctx.readOrder_(ro); const fu = 'https://drive.google.com/drive/folders/ABC123';
  assert.strictEqual(ctx.waOwnerNewOrder_(o, fu), false, 'no number in settings → nothing'); assert.strictEqual(cl.length, 0);
  setS('וואטסאפ אליי על הזמנה חדשה (טלפון)', '052-9998877');
  assert.ok(ctx.waOwnerNewOrder_(o, fu)); const m = cl[0];
  assert.strictEqual(m.to, '972529998877'); assert.strictEqual(m.template.name, 'shoresh_new_order_owner');
  const v = m.template.components[0].parameters.map(x => x.text);
  assert.strictEqual(v[0], o.id); assert.strictEqual(v[3], fu); assert.ok(v[2].startsWith('דנה'), v[2]);
  setS('וואטסאפ אליי על הזמנה חדשה (טלפון)', '');
  sent.length = 0; ctx.notifyNewOrder_('SH-T', { product: 'ספסל', name: 'דנה', phone: '0501234567' }, ro, [], [], fu);
  assert.ok(sent[sent.length - 1].html.includes(fu) && sent[sent.length - 1].html.includes('תיקיית התמונות'), 'folder link in the new-order email');
  assert.ok(ctx.qrUrl_(fu).startsWith('https://quickchart.io/qr?') && ctx.qrUrl_(fu).includes(encodeURIComponent(fu)));
  ctx.UrlFetchApp = keep; }
// === 14. photo upright: Drive's thumbnail (already rotated) is sent instead of the original; failure → original
{ const keep = ctx.UrlFetchApp, keepS = ctx.ScriptApp, log = [];
  ctx.ScriptApp = Object.assign({}, keepS, { getOAuthToken: () => 'TOKEN' });
  const thumb = { getContentType: () => 'image/jpeg', getBytes: () => ({ length: 200000 }), setName(n) { this.name = n; return this; } };
  let thumbOk = true;
  ctx.UrlFetchApp = { fetch: (url, o) => { log.push(url);
    if (url.includes('/drive/v3/files/')) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ thumbnailLink: 'https://lh3.googleusercontent.com/abc=s220' }) };
    if (url.startsWith('https://lh3.')) return { getResponseCode: () => thumbOk ? 200 : 403, getBlob: () => thumb };
    return { getResponseCode: () => 200, getContentText: () => '{}' }; } };
  const orig = { getContentType: () => 'image/jpeg', getBytes: () => ({ length: 3000000 }) };
  const b = ctx.uprightPhoto_({ id: 'F1', name: 'IMG_1.jpg', blob: orig });
  assert.strictEqual(b, thumb); assert.strictEqual(thumb.name, 'IMG_1.jpg');
  assert.ok(log[0].endsWith('/files/F1?fields=thumbnailLink') && log[1] === 'https://lh3.googleusercontent.com/abc=s1600', log.join(' | '));
  thumbOk = false; assert.strictEqual(ctx.uprightPhoto_({ id: 'F1', name: 'a.jpg', blob: orig }), orig, 'thumbnail failed → original');
  assert.strictEqual(ctx.uprightPhoto_({ name: 'a.jpg', blob: orig }), orig, 'no file id → original');
  ctx.UrlFetchApp = keep; ctx.ScriptApp = keepS; }
// === 15. new business number (22/12/2026): Phone number ID from Script Properties wins over CONFIG
assert.strictEqual(ctx.kapsoPhoneId_(), '1568194803041557');
P.KAPSO_PHONE_NUMBER_ID = ' 998877665544 '; assert.strictEqual(ctx.kapsoPhoneId_(), '998877665544');
P.KAPSO_PHONE_NUMBER_ID = 'not-a-number'; assert.strictEqual(ctx.kapsoPhoneId_(), '1568194803041557');
delete P.KAPSO_PHONE_NUMBER_ID;
assert.ok(!ctx.waSendTemplate_('055-4697875', 'x', ['a']).ok, 'the new business number itself is refused');
console.log('gas_mock_test25: all OK');
`);
