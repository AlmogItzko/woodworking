// Order tracking (Apps Script, mocked): urgency column + colours, a colour for every status, dates per status change,
// WhatsApp link per order, 'maybe a double order' note, 'ready' email, automatic payment reminder (days set in הגדרות),
// morning summary email, customer text never becomes a formula.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
let rules = null;
const fmtRules = []; ctx.SpreadsheetApp.newConditionalFormatRule = () => { const r = { calls: [] }; const b = new Proxy({}, { get: (t, k) => k === 'build' ? () => r : (...a) => { r.calls.push([k, ...a]); return b; } }); fmtRules.push(r); return b; };
const dailyTriggers = []; ctx.ScriptApp = { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: fn => { const b = new Proxy({}, { get: (t, k) => k === 'create' ? () => { dailyTriggers.push(fn); return {}; } : (...a) => { if (k === 'atHour') dailyTriggers.push('hour ' + a[0]); return b; } }); return b; } };
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', moveTo() {}, setTrashed() {} });
ctx.setup();
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;
O.setConditionalFormatRules = r => { rules = r; return O; };
ctx.setup();
// --- setup: new columns, settings, daily trigger, colours
['דחיפות', 'וואטסאפ', 'תאריך אושר', 'תאריך שולם', 'תאריך בייצור', 'תאריך מוכן למשלוח', 'תאריך נמסר', 'תזכורת תשלום נשלחה', 'מייל מוכן נשלח']
  .forEach(h => assert.ok(O.rows[0].includes(h), 'header ' + h));
assert.ok(dailyTriggers.includes('dailyOrders') && dailyTriggers.includes('hour 7'), 'daily trigger at 07:00: ' + dailyTriggers);
const st = sheets['הגדרות'];
assert.ok(st.rows.some(r => r[0] === 'תזכורת תשלום אחרי (ימים)' && r[1] === 2) && st.rows.some(r => r[0] === 'מייל בוקר' && r[1] === 'כן'), 'settings rows');
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.orderSettings_())), { reminderDays: 2, morning: true, stuck: { 'חדש': 1, 'בבירור': 3, 'שולם': 3, 'בייצור': 21 }, pickupDays: 4, dueEmail: true, whatsapp: false });
const setS = (name, v) => { st.rows.find(r => r[0] === name)[1] = v; };
setS('תזכורת תשלום אחרי (ימים)', '3 ימים'); assert.strictEqual(ctx.orderSettings_().reminderDays, 3);
setS('תזכורת תשלום אחרי (ימים)', 0); assert.strictEqual(ctx.orderSettings_().reminderDays, 0);
setS('תזכורת תשלום אחרי (ימים)', 2);
assert.ok(!('reminderDays' in JSON.parse(ctx.doGet({ parameter: { action: 'settings' } }).s).settings), 'tracking settings are not sent to the site');
// colours: empty delivery date rule, 9 urgency rules (column A + urgency column) first, then one rule per status (all 10)
assert.strictEqual(rules.length, 1 + 9 + 10, 'rules: ' + rules.length);   // empty delivery date + urgency (9) + statuses
const STATUSES = vm.runInContext('STATUSES', ctx);
STATUSES.forEach(s => assert.ok(rules.slice(10).some(r => r.calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1] === '=$C2="' + s + '"')), 'colour for ' + s));
const urgLetter = ctx.colLetter_(C('דחיפות'));
assert.ok(urgLetter === 'D' && ctx.colLetter_(1) === 'A' && ctx.colLetter_(27) === 'AA' && ctx.colLetter_(52) === 'AZ', 'column letters past Z');
assert.ok(rules[1].calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1].includes('$' + urgLetter + '2') && c[1].includes('🔴')), 'urgency rule reads the urgency column');
const bgOf = s => rules.slice(10).find(r => r.calls.some(c => c[1] === '=$C2="' + s + '"')).calls.find(c => c[0] === 'setBackground')[1];
assert.strictEqual(new Set(STATUSES.map(bgOf)).size, 10, 'every status has its own colour');

// --- urgency
const now = new Date(2026, 11, 7, 8, 0);
const day = n => new Date(2026, 11, 7 + n);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
const U = o => ctx.urgencyOf(row(Object.assign({ 'מספר הזמנה': 'SH-X' }, o)), now).label;
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': day(-2) }), '🔴 באיחור יומיים');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': day(-5) }), '🔴 באיחור 5 ימים');
assert.strictEqual(U({ 'סטטוס': 'שולם', 'תאריך אספקה': day(0) }), '🔴 אספקה היום');
assert.strictEqual(U({ 'סטטוס': 'שולם', 'תאריך אספקה': day(1) }), '🔴 אספקה מחר');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': day(3) }), '🔴 אספקה בעוד 3 ימים');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': day(6) }), '🟠 אספקה בעוד 6 ימים');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': '10/12/2026' }), '🔴 אספקה בעוד 3 ימים', 'text date dd/MM/yyyy');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך אספקה': day(20) }), '');
assert.strictEqual(U({ 'סטטוס': 'חדש' }), '🔵 חדש');
assert.strictEqual(U({ 'סטטוס': '' }), '🔵 חדש', 'empty status = new');
assert.strictEqual(U({ 'סטטוס': 'אושר' }), '⚪ ממתין לתשלום');
assert.strictEqual(U({ 'סטטוס': 'ממתין לתשלום', 'תאריך אספקה': day(2) }), '🔴 אספקה בעוד יומיים', 'due date beats waiting');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'איסוף עצמי', 'תאריך אספקה': day(-3) }), '⚪ ממתין לאיסוף');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'משלוח', 'תאריך אספקה': day(1) }), '🔴 אספקה מחר');
['נמסר', 'נסגר', 'בוטל'].forEach(s => assert.strictEqual(U({ 'סטטוס': s, 'תאריך אספקה': day(-9) }), '', s + ': no urgency'));

// --- WhatsApp link
assert.strictEqual(ctx.waPhone_("'050-123 4567"), '972501234567');
assert.strictEqual(ctx.waPhone_('+44 7700 900123'), '447700900123');
assert.strictEqual(ctx.waPhone_('00972 52 1112222'), '972521112222');
assert.strictEqual(ctx.waPhone_('972521112222'), '972521112222');
let u = ctx.waUrl_('050-1234567', 'דנה', 'SH-2026-0012', 'ספסל מרפסת (balcony-bench)', 'he');
assert.strictEqual(decodeURIComponent(u.split('text=')[1]), 'שלום דנה, לגבי הזמנה SH-2026-0012 (ספסל מרפסת)');
assert.ok(u.startsWith('https://wa.me/972501234567?text='));
u = ctx.waUrl_('050-1234567', 'Tom', 'SH-1', 'Oak bed', 'en'); assert.strictEqual(decodeURIComponent(u.split('text=')[1]), 'Hi Tom, about order SH-1 (Oak bed)');
assert.strictEqual(ctx.waUrl_('123', 'x', 'SH-1', '', 'he'), '', 'too short: no link');
assert.ok(ctx.waFormula_('050-1234567', 'Dana "D"', 'SH-1', 'x', 'he').startsWith('=HYPERLINK("https://wa.me/972501234567?text='), 'formula');
assert.ok(!/"D"/.test(ctx.waFormula_('050-1234567', 'Dana "D"', 'SH-1', 'x', 'he')), 'quotes in the name are encoded');

// --- new order: WhatsApp link, urgency, warnings, no formulas from customer text
const order = o => JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'דנה', phone: '050-1234567', email: 'dana@gmail.com', product: 'ספסל (balcony-bench)', product_id: 'balcony-bench', language: 'he' }, o) }).s);
sent.length = 0;
const a = order({});
assert.ok(a.ok);
let r = O.rows[O.rows.length - 1];
assert.ok(String(r[col('וואטסאפ')]).startsWith('=HYPERLINK("https://wa.me/972501234567'), 'WhatsApp link in the row');
assert.strictEqual(r[col('דחיפות')], '🔵 חדש');
assert.ok(!/ייתכן שכפולה/.test(r[col('הערות פנימיות')]), 'first order: no duplicate note');
let ownerMail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(ownerMail.html.includes('https://wa.me/972501234567') && !/^⚠️/.test(ownerMail.subj), 'WhatsApp link in the new-order email');
// same phone + same product a few minutes later → note + warning in the email
sent.length = 0;
const b = order({ phone: '+972 50 123 4567' });
r = O.rows[O.rows.length - 1];
assert.ok(r[col('הערות פנימיות')].startsWith('ייתכן שכפולה של ' + a.id), 'duplicate note: ' + r[col('הערות פנימיות')]);
ownerMail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(/^⚠️/.test(ownerMail.subj) && ownerMail.html.includes('ייתכן שכפולה של ' + a.id), 'warning in the new-order email');
// different product / cancelled / older than 48 h → no note
order({ product_id: 'oak-shelf', product: 'מדף' }); assert.ok(!/שכפולה/.test(O.rows[O.rows.length - 1][col('הערות פנימיות')]), 'other product');
const dupRows = [row({ 'מספר הזמנה': 'SH-A', 'תאריך': new Date(now - 3 * 3600e3), 'סטטוס': 'בוטל', 'טלפון': "'0501234567", 'מזהה מוצר': 'p' }),
  row({ 'מספר הזמנה': 'SH-B', 'תאריך': new Date(now - 50 * 3600e3), 'סטטוס': 'חדש', 'טלפון': "'0501234567", 'מזהה מוצר': 'p' }),
  row({ 'מספר הזמנה': 'SH-C', 'תאריך': new Date(now - 47 * 3600e3), 'סטטוס': 'אושר', 'טלפון': "'0501234567", 'מזהה מוצר': 'p' })];
assert.deepStrictEqual(Array.from(ctx.findDuplicateOrders(dupRows, '050-1234567', 'p', now)), ['SH-C'], 'only open orders from the last 48 h');
// customer text starting with = + - @ is stored as text
order({ name: '=IMPORTXML("http://x","//a")', phone: '0529998888', message: '+ להוסיף ידית', city: '@תל אביב' });
r = O.rows[O.rows.length - 1];
assert.strictEqual(r[col('שם')], "'=IMPORTXML(\\"http://x\\",\\"//a\\")"); assert.strictEqual(r[col('הערות לקוח')], "'+ להוסיף ידית"); assert.strictEqual(r[col('עיר')], "'@תל אביב");
assert.ok(String(r[col('וואטסאפ')]).startsWith('=HYPERLINK('), 'our own link stays a formula');
ctx.doPost({ parameter: { 'form-name': 'newsletter', email: '=x@gmail.com', consent: 'yes' } });
assert.ok(!sheets['ניוזלטר'].rows.some(x => x[1] === '=x@gmail.com'), 'newsletter email cannot become a formula');

// --- status change → date of the step, urgency refreshed
const rowA = O.rows.findIndex(x => x[0] === a.id) + 1;
const edit = (rw, v, old) => { const prev = O.rows[rw - 1][col('סטטוס')]; O.rows[rw - 1][col('סטטוס')] = v; ctx.onStatusEdit({ range: { getSheet: () => O, getColumn: () => C('סטטוס'), getRow: () => rw }, value: v, oldValue: old === undefined ? prev : old }); };
vm.runInContext("CONFIG.SEND_CUSTOMER_CONFIRMATION = false", ctx);
O.rows[rowA - 1][col('מחיר (₪)')] = 2000; O.rows[rowA - 1][col('דמי משלוח (₪)')] = 0;
edit(rowA, 'אושר');
const approvedAt = O.rows[rowA - 1][col('תאריך אושר')];
assert.ok(approvedAt instanceof Date, 'approved date saved');
assert.strictEqual(O.rows[rowA - 1][col('דחיפות')], '⚪ ממתין לתשלום', 'urgency refreshed on status change');
O.rows[rowA - 1][col('תאריך אושר')] = new Date(2026, 0, 1);
edit(rowA, 'אושר', 'אושר'); assert.strictEqual(+O.rows[rowA - 1][col('תאריך אושר')], +new Date(2026, 0, 1), 'same status again: date unchanged');
edit(rowA, 'ממתין לתשלום'); assert.strictEqual(+O.rows[rowA - 1][col('תאריך אושר')], +new Date(2026, 0, 1), 'waiting for payment keeps the approval date');
edit(rowA, 'שולם'); assert.ok(O.rows[rowA - 1][col('תאריך שולם')] instanceof Date);
edit(rowA, 'בייצור'); assert.ok(O.rows[rowA - 1][col('תאריך בייצור')] instanceof Date);
// delivery date edited → urgency refreshed
const today = new Date(); O.rows[rowA - 1][col('תאריך אספקה')] = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
ctx.onStatusEdit({ range: { getSheet: () => O, getColumn: () => C('תאריך אספקה'), getRow: () => rowA }, value: 'x' });
assert.strictEqual(O.rows[rowA - 1][col('דחיפות')], '🔴 אספקה מחר', 'urgency refreshed on delivery date change');

// --- 'ready' email
sent.length = 0;
edit(rowA, 'מוכן למשלוח');
assert.ok(O.rows[rowA - 1][col('תאריך מוכן למשלוח')] instanceof Date);
let m = sent.filter(x => x.to === 'dana@gmail.com');
assert.strictEqual(m.length, 1, 'one ready email'); assert.ok(/^מוכן: ספסל/.test(m[0].subj) && /ניצור איתך קשר/.test(m[0].html) && /מועד אספקה משוער/.test(m[0].html), 'delivery text + date');
assert.ok(O.rows[rowA - 1][col('מייל מוכן נשלח')] instanceof Date, 'ready email date saved');
edit(rowA, 'בייצור'); edit(rowA, 'מוכן למשלוח'); assert.strictEqual(sent.filter(x => x.to === 'dana@gmail.com').length, 1, 'not sent twice');
// pickup, English, with address
O.rows[rowA - 1][col('אופן קבלה')] = 'איסוף עצמי'; O.rows[rowA - 1][col('שפה')] = 'en'; O.rows[rowA - 1][col('מוצר')] = 'Balcony bench (balcony-bench)';
vm.runInContext("CONFIG.PICKUP_ADDRESS = 'Hamelacha 5, Haifa'", ctx);
ctx.onStatusEdit({ range: { getSheet: () => O, getColumn: () => C('אופן קבלה'), getRow: () => rowA }, value: 'איסוף עצמי' });
ctx.readyEmail_(rowA, true);
m = sent[sent.length - 1]; assert.ok(/^Ready: Balcony bench/.test(m.subj) && /ready for pickup/.test(m.html) && /Hamelacha 5/.test(m.html) && /en\\/status.html/.test(m.html), 'pickup email in English');
assert.strictEqual(O.rows[rowA - 1][col('דחיפות')], '⚪ ממתין לאיסוף');
// no email address → nothing sent, no error
const n0 = sent.length; O.rows[rowA - 1][col('אימייל')] = ''; edit(rowA, 'בייצור'); O.rows[rowA - 1][col('מייל מוכן נשלח')] = ''; edit(rowA, 'מוכן למשלוח'); assert.strictEqual(sent.length, n0);
edit(rowA, 'נמסר'); assert.ok(O.rows[rowA - 1][col('תאריך נמסר')] instanceof Date); assert.strictEqual(O.rows[rowA - 1][col('דחיפות')], '');

// --- payment reminders + morning summary on a clean orders tab
O.rows.splice(1);
const ago = n => new Date(Date.now() - n * 864e5);
const add = o => O.rows.push(row(Object.assign({ 'תאריך': ago(1), 'טלפון': "'0501234567", 'אימייל': 'c@gmail.com', 'מוצר': 'ספסל (balcony-bench)', 'מחיר (₪)': 1000, 'דמי משלוח (₪)': 100, 'אופן קבלה': 'משלוח' }, o)));
add({ 'מספר הזמנה': 'SH-1', 'שם': 'אבי', 'סטטוס': 'אושר', 'תאריך אושר': ago(3), 'סה"כ לתשלום (₪)': 1100, 'קישור לתשלום': 'https://pay/1' });   // due a reminder
add({ 'מספר הזמנה': 'SH-2', 'שם': 'בני', 'סטטוס': 'ממתין לתשלום', 'תאריך אושר': ago(1) });                       // too soon
add({ 'מספר הזמנה': 'SH-3', 'שם': 'גל', 'סטטוס': 'אושר', 'מייל אישור נשלח': ago(5), 'שפה': 'en' });               // old order: confirmation date, English
add({ 'מספר הזמנה': 'SH-4', 'שם': 'דן', 'סטטוס': 'אושר', 'תאריך אושר': ago(4), 'תזכורת תשלום נשלחה': ago(1) });   // already reminded
add({ 'מספר הזמנה': 'SH-5', 'שם': 'הדס', 'סטטוס': 'אושר', 'תאריך אושר': ago(4), 'אימייל': '' });                  // no email
add({ 'מספר הזמנה': 'SH-6', 'שם': 'ורד', 'סטטוס': 'אושר' });                                                         // no approval date: never guessed
add({ 'מספר הזמנה': 'SH-7', 'שם': 'זיו', 'סטטוס': 'חדש', 'תאריך': new Date() });
add({ 'מספר הזמנה': 'SH-8', 'שם': 'חן', 'סטטוס': 'בייצור', 'תאריך אספקה': ago(2) });
add({ 'מספר הזמנה': 'SH-9', 'שם': 'טל', 'סטטוס': 'שולם', 'תאריך אספקה': new Date(Date.now() + 5 * 864e5) });
add({ 'מספר הזמנה': 'SH-10', 'שם': 'יעל', 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'איסוף עצמי' });
add({ 'מספר הזמנה': 'SH-11', 'שם': 'כרם', 'סטטוס': 'נמסר', 'תאריך אספקה': ago(9) });
const due = ctx.paymentRemindersDue(O.getRange(2, 1, O.rows.length - 1, H.length).getValues(), new Date(), 2).map(x => x.id);
assert.deepStrictEqual(Array.from(due), ['SH-1', 'SH-3'], 'who gets a reminder: ' + due);
assert.strictEqual(ctx.paymentRemindersDue(O.getRange(2, 1, O.rows.length - 1, H.length).getValues(), new Date(), 0).length, 0, '0 days = off');
sent.length = 0;
const reminded = Array.from(ctx.dailyOrders());
assert.deepStrictEqual(reminded, ['SH-1', 'SH-3']);
const rem = sent.filter(x => /תזכורת תשלום|Payment reminder/.test(x.subj));
assert.strictEqual(rem.length, 2);
assert.ok(rem[0].html.includes('₪1,100') && rem[0].html.includes('https://pay/1') && /ממתינה לתשלום/.test(rem[0].html), 'Hebrew reminder: total + pay link');
assert.ok(/^Payment reminder: order SH-3/.test(rem[1].subj) && rem[1].html.includes('₪1,100'), 'English reminder, total computed from price + shipping');
assert.ok(O.rows[1][col('תזכורת תשלום נשלחה')] instanceof Date && O.rows[3][col('תזכורת תשלום נשלחה')] instanceof Date, 'reminder date saved');
// morning summary
const mm = sent.filter(x => /^הזמנות היום/.test(x.subj));
assert.strictEqual(mm.length, 1, 'one morning email'); assert.strictEqual(mm[0].to, 'owner@example.com');
const html = mm[0].html;
console.log('subject:', mm[0].subj);
assert.ok(/1 באיחור/.test(mm[0].subj) && /1 חדשה/.test(mm[0].subj) && /6 ממתינות לתשלום/.test(mm[0].subj) && /2 בעבודה/.test(mm[0].subj), mm[0].subj);
assert.ok(/🔴 באיחור \\(1\\)/.test(html) && /SH-8/.test(html) && /באיחור יומיים/.test(html), 'late section');
assert.ok(/📅 לצאת ב-7 הימים הקרובים \\(1\\)/.test(html) && /SH-9/.test(html), 'this week');
assert.ok(/🔵 חדשות, עוד לא טופלו \\(1\\)/.test(html) && /⚪ מוכנות, ממתינות לאיסוף \\(1\\)/.test(html), 'new + pickup');
assert.ok(/תזכורות תשלום שנשלחו הבוקר: SH-1, SH-3/.test(html) && /⏰/.test(html), 'reminders listed');
assert.ok(!/SH-11/.test(html), 'delivered orders left out');
assert.ok(/3 ימים מהאישור/.test(html) && /יום מהאישור/.test(html) && !/\\b1 ימים/.test(html), 'waiting days in words (יום / 3 ימים, never "1 ימים")');
assert.ok(html.includes('https://sheet#gid=') && html.includes('&amp;range=A'), 'links to the rows');
// second morning: nobody is reminded twice
sent.length = 0; assert.strictEqual(ctx.dailyOrders().length, 0, 'no second reminder');
// urgency column filled for every row by the daily run; WhatsApp links added to old rows
assert.strictEqual(O.rows[8][col('דחיפות')], '🔴 באיחור יומיים'); assert.strictEqual(O.rows[7][col('דחיפות')], '🔵 חדש'); assert.strictEqual(O.rows[11][col('דחיפות')], '');
assert.ok(O.rows.slice(1).every(x => String(x[col('וואטסאפ')]).startsWith('=HYPERLINK(')), 'WhatsApp link added to existing orders');
// settings: reminders off, morning email off
setS('תזכורת תשלום אחרי (ימים)', 0); setS('מייל בוקר', 'לא');
O.rows[2][col('תאריך אושר')] = ago(10); sent.length = 0;
assert.strictEqual(ctx.dailyOrders().length, 0); assert.strictEqual(sent.length, 0, 'nothing sent when both are off');
setS('מייל בוקר', 'כן');
// no open orders → no morning email
O.rows.splice(1); add({ 'מספר הזמנה': 'SH-20', 'שם': 'x', 'סטטוס': 'נסגר' }); sent.length = 0;
ctx.dailyOrders(); assert.strictEqual(sent.length, 0, 'no open orders: no morning email');
// menu: payment reminder for the selected row sends again on purpose
O.rows.splice(1); add({ 'מספר הזמנה': 'SH-30', 'שם': 'x', 'סטטוס': 'אושר', 'תזכורת תשלום נשלחה': ago(1) });
ctx.SpreadsheetApp.getActiveSheet = () => ({ getName: () => 'הזמנות', getActiveRange: () => ({ getRow: () => 2 }) });
sent.length = 0; ctx.paymentReminderForSelectedRow(); assert.strictEqual(sent.length, 1, 'menu reminder sends');
O.rows[1][col('מחיר (₪)')] = ''; sent.length = 0; ctx.paymentReminderForSelectedRow(); assert.strictEqual(sent.length, 0, 'no price: not sent');
assert.ok(log.some(l => /חסר מחיר/.test(String(l))), 'owner told why');
// payment provider hook stamps the paid date
vm.runInContext("CONFIG.PAYMENT_TOKEN = 'tok'", ctx);
O.rows[1][col('מחיר (₪)')] = 1000; O.rows[1][col('דף עבודה')] = 'https://drive/x';
assert.ok(JSON.parse(ctx.doPost({ parameter: { action: 'paid', order: 'SH-30', token: 'tok' } }).s).ok);
assert.ok(O.rows[1][col('תאריך שולם')] instanceof Date, 'paid date from the payment provider');

// --- several rows at once (drag / paste in the status column): every row gets its step date + urgency, no customer emails
const mk = (st) => { const x = order({ phone: '052-' + (1000000 + Math.floor(Math.random() * 8999999)) }); return O.rows.findIndex(q => q[0] === x.id) + 1; };
const m1 = mk(), m2 = mk(), m3 = mk();
[m1, m2, m3].forEach(rw => { O.rows[rw - 1][col('סטטוס')] = 'אושר'; O.rows[rw - 1][col('מחיר (₪)')] = 900; });
O.rows[m3 - 1][col('תאריך אושר')] = new Date(2026, 0, 2);
sent.length = 0;
ctx.onStatusEdit({ range: O.getRange(m1, C('סטטוס'), 3, 1), value: undefined });
assert.ok(O.rows[m1 - 1][col('תאריך אושר')] instanceof Date && O.rows[m2 - 1][col('תאריך אושר')] instanceof Date, 'multi-row: approval date on every row');
assert.strictEqual(+O.rows[m3 - 1][col('תאריך אושר')], +new Date(2026, 0, 2), 'multi-row: an existing date is kept');
[m1, m2].forEach(rw => assert.strictEqual(O.rows[rw - 1][col('דחיפות')], '⚪ ממתין לתשלום', 'multi-row: urgency on row ' + rw));
assert.ok(/^⚪ ממתין לתשלום \\d+ ימים$/.test(O.rows[m3 - 1][col('דחיפות')]), 'multi-row: urgency on row ' + m3 + ' (old approval date → days)');
assert.strictEqual(sent.length, 0, 'multi-row: no customer emails');
// whole rows pasted (many columns incl. status) → handled too
O.rows[m1 - 1][col('סטטוס')] = 'בייצור'; O.rows[m2 - 1][col('סטטוס')] = 'בייצור';
ctx.onStatusEdit({ range: O.getRange(m1, 1, 2, H.length) });
assert.ok(O.rows[m1 - 1][col('תאריך בייצור')] instanceof Date && O.rows[m2 - 1][col('תאריך בייצור')] instanceof Date, 'whole rows pasted: production date');
// several delivery dates pasted → urgency on each row
const t0 = new Date(); O.rows[m1 - 1][col('תאריך אספקה')] = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1); O.rows[m2 - 1][col('תאריך אספקה')] = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1);
ctx.onStatusEdit({ range: O.getRange(m1, C('תאריך אספקה'), 2, 1) });
assert.ok(O.rows[m1 - 1][col('דחיפות')] === '🔴 אספקה מחר' && O.rows[m2 - 1][col('דחיפות')] === '🔴 אספקה מחר', 'multi-row delivery dates: urgency');
// other columns (e.g. internal notes on 2 rows) → nothing changes
const before = JSON.stringify(O.rows); ctx.onStatusEdit({ range: O.getRange(m1, C('הערות פנימיות'), 2, 1) }); assert.strictEqual(JSON.stringify(O.rows), before, 'notes edit: nothing changes');
// several rows to 'בוטל' at once → each coupon is given back once; several rows to 'שולם' → missing work plans made in the background
const K = sheets['קופונים'], kRow = K.rows.findIndex(r => r[0] === 'WELCOME10'); K.rows[kRow][7] = 5;
O.rows[m1 - 1][col('קופון')] = 'WELCOME10'; O.rows[m2 - 1][col('קופון')] = 'WELCOME10';
O.rows[m1 - 1][col('סטטוס')] = 'בוטל'; O.rows[m2 - 1][col('סטטוס')] = 'בוטל';
sent.length = 0; ctx.onStatusEdit({ range: O.getRange(m1, C('סטטוס'), 2, 1) });
assert.strictEqual(K.rows[kRow][7], 3, 'multi-row cancel: both coupons given back');
assert.ok(O.rows[m1 - 1][col('קופון שוחרר')] instanceof Date && O.rows[m2 - 1][col('קופון שוחרר')] instanceof Date, 'multi-row cancel: released date');
ctx.onStatusEdit({ range: O.getRange(m1, C('סטטוס'), 2, 1) });
assert.strictEqual(K.rows[kRow][7], 3, 'multi-row cancel again: not given back twice');
O.rows[m1 - 1][col('סטטוס')] = 'שולם'; O.rows[m2 - 1][col('סטטוס')] = 'שולם';
O.rows[m1 - 1][col('דף עבודה')] = ''; O.rows[m2 - 1][col('דף עבודה')] = 'https://drive/plan2';
dailyTriggers.length = 0; ctx.onStatusEdit({ range: O.getRange(m1, C('סטטוס'), 2, 1) });
assert.strictEqual(O.rows[m1 - 1][col('דף עבודה')], 'בהכנה…', 'multi-row paid: missing work plan queued');
assert.strictEqual(O.rows[m2 - 1][col('דף עבודה')], 'https://drive/plan2', 'multi-row paid: existing work plan kept');
assert.ok(dailyTriggers.includes('makePendingWorkplans'), 'multi-row paid: background work plan job scheduled');
assert.strictEqual(sent.length, 0, 'multi-row cancel/paid: no customer emails');
console.log('ALL ORDER TRACKING TESTS PASSED');
`);
