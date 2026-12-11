// Owner's to-do pass 2026-12-11 (Apps Script, mocked): 'דחיפות' moves next to 'סטטוס' (4 frozen columns, data moves with it);
// ⚪ waiting labels show days + 'תזכורת נשלחה'; '🚚 לתאם משלוח' for a ready delivery; '⚠️ דף עבודה לא נוצר' after 30 min;
// status going backwards → pop-up with undo, no customer emails; 'שולם' fills an estimated delivery date from 'זמן הכנה';
// a sold 'from stock' piece leaves 'מוכן במלאי'; cancellation email to the customer (+ refund line if paid, once);
// morning email: missing work plans section + archive reminder line.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
let rules = null;
ctx.SpreadsheetApp.newConditionalFormatRule = () => { const r = { calls: [] }; const b = new Proxy({}, { get: (t, k) => k === 'build' ? () => r : (...a) => { r.calls.push([k, ...a]); return b; } }); return b; };
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', moveTo() {}, setTrashed() {} });
let uiAnswer = 'YES', alerts = [];
const UI = { alert: (t, m, b) => { alerts.push(t + ' | ' + m); return uiAnswer; }, createMenu: () => chain, ButtonSet: { YES_NO: 'YES_NO' }, Button: { YES: 'YES', NO: 'NO' } };
ctx.SpreadsheetApp.getUi = () => UI;
const H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;

// === 1. 'דחיפות' next to 'סטטוס': an old sheet (דחיפות far right, no 'מייל ביטול נשלח') is rearranged by setup, data moves with it
assert.strictEqual(H.slice(0, 4).join('|'), 'מספר הזמנה|תאריך|סטטוס|דחיפות');
assert.ok(col('מייל ביטול נשלח') !== -1 && col('מייל ביטול נשלח') < col('הוחזר'), 'new column before הוחזר');
const OLD = H.filter(h => h !== 'דחיפות' && h !== 'מייל ביטול נשלח'); OLD.splice(OLD.indexOf('וואטסאפ'), 0, 'דחיפות');
const old = ctx.SpreadsheetApp.getActive().insertSheet('הזמנות');
old.appendRow(OLD);
const oldRow = OLD.map(h => ({ 'מספר הזמנה': 'SH-OLD', 'סטטוס': 'בייצור', 'דחיפות': '🔴 באיחור יום', 'שם': 'רון', 'וואטסאפ': 'wa', 'הוחזר': '', 'תאריך אספקה': new Date(2026, 11, 1) })[h] ?? '');
old.appendRow(oldRow);
ctx.setup();
const O = sheets['הזמנות'];
assert.strictEqual(O.rows[0].slice(0, H.length).join('|'), H.join('|'), 'headers in the new order');
const got = h => O.rows[1][col(h)];
assert.strictEqual(got('שם'), 'רון'); assert.strictEqual(got('וואטסאפ'), 'wa'); assert.strictEqual(got('סטטוס'), 'בייצור');
assert.ok(/^🔴 באיחור/.test(got('דחיפות')), 'urgency stays with its row: ' + got('דחיפות'));
assert.strictEqual(+got('תאריך אספקה'), +new Date(2026, 11, 1), 'delivery date still last');
assert.strictEqual(O.frozenCols, 4, 'מספר הזמנה, תאריך, סטטוס, דחיפות frozen');
assert.ok(!vm.runInContext('COMPACT_HIDE', ctx).includes('דחיפות') && vm.runInContext('COMPACT_HIDE', ctx).includes('מייל ביטול נשלח'), 'compact view: urgency shown, cancel-email date folded');
O.rows.splice(1);   // clean
O.setConditionalFormatRules = r => { rules = r; return O; };
ctx.setup();
const rule = sign => rules.find(r => r.calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1].includes(sign)));
assert.ok(rule('🚚') && rule('⚠'), 'colours for 🚚 and ⚠️');
assert.ok(rule('🚚').calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1].includes('$D2')), 'urgency rules read column D');

// === 2. urgency labels
const now = new Date(2026, 11, 11, 9, 0), day = n => new Date(2026, 11, 11 + n);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
const U = o => ctx.urgencyOf(row(Object.assign({ 'מספר הזמנה': 'SH-X' }, o)), now).label;
assert.strictEqual(U({ 'סטטוס': 'אושר' }), '⚪ ממתין לתשלום', 'no date → no days');
assert.strictEqual(U({ 'סטטוס': 'אושר', 'תאריך אושר': new Date(2026, 11, 11, 7) }), '⚪ ממתין לתשלום', 'today → no days');
assert.strictEqual(U({ 'סטטוס': 'אושר', 'תאריך אושר': day(-1) }), '⚪ ממתין לתשלום יום אחד');
assert.strictEqual(U({ 'סטטוס': 'ממתין לתשלום', 'תאריך אושר': day(-6), 'תזכורת תשלום נשלחה': day(-4) }), '⚪ ממתין לתשלום 6 ימים · תזכורת נשלחה');
assert.strictEqual(U({ 'סטטוס': 'אושר', 'מייל אישור נשלח': day(-2) }), '⚪ ממתין לתשלום יומיים', 'falls back to the approval email date');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'איסוף עצמי', 'תאריך מוכן למשלוח': day(-3) }), '⚪ ממתין לאיסוף 3 ימים');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'איסוף עצמי', 'תאריך מוכן למשלוח': day(-5), 'תזכורת איסוף נשלחה': day(-1) }), '⚪ ממתין לאיסוף 5 ימים · תזכורת נשלחה');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'משלוח' }), '🚚 לתאם משלוח', 'ready, delivery, no date');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'משלוח', 'תאריך אספקה': day(20) }), '🚚 לתאם משלוח', 'ready, date far away');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'משלוח', 'תאריך אספקה': day(5) }), '🟠 אספקה בעוד 5 ימים', 'this week stays orange');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'משלוח', 'תאריך אספקה': day(-1) }), '🔴 באיחור יום', 'late stays red');
assert.strictEqual(U({ 'סטטוס': 'נמסר', 'אופן קבלה': 'משלוח' }), '', 'delivered: nothing');
const WP = vm.runInContext('WORKPLAN_PENDING', ctx);
assert.strictEqual(U({ 'סטטוס': 'חדש', 'דף עבודה': WP, 'תאריך': new Date(now - 10 * 60000) }), '🔵 חדש', '10 min: still being made');
assert.strictEqual(U({ 'סטטוס': 'חדש', 'דף עבודה': WP, 'תאריך': new Date(now - 45 * 60000) }), '⚠️ דף עבודה לא נוצר', '45 min: warning');
assert.strictEqual(U({ 'סטטוס': 'שולם', 'דף עבודה': WP, 'תאריך': day(-5), 'תאריך שולם': new Date(now - 5 * 60000), 'תאריך אספקה': day(20) }), '', 'paid 5 min ago: counted from the paid time');
assert.strictEqual(U({ 'סטטוס': 'שולם', 'דף עבודה': WP, 'תאריך': day(-5), 'תאריך אספקה': day(1) }), '🔴 אספקה מחר', 'red still first');
assert.strictEqual(U({ 'סטטוס': 'בוטל', 'דף עבודה': WP, 'תאריך': day(-5) }), '', 'cancelled: no warning');

// === 3. orders through the site; helpers
const P = sheets['מוצרים'], PH = vm.runInContext('PRODUCT_HEADERS', ctx), pc = h => PH.indexOf(h);
assert.strictEqual(String(P.rows[1][pc('זמן הכנה (שבועות)')]), '3–4');
assert.strictEqual(ctx.makeWeeks('3–4'), 4); assert.strictEqual(ctx.makeWeeks(3), 3); assert.strictEqual(ctx.makeWeeks('שבועיים'), null); assert.strictEqual(ctx.makeWeeks(''), null);
const order = o => { const a = JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'דנה', phone: '050-' + (1000000 + Math.floor(Math.random() * 8999999)), email: 'dana@gmail.com', product: 'ספסל (balcony-bench)', product_id: 'balcony-bench', language: 'he' }, o) }).s); assert.ok(a.ok); return O.rows.findIndex(q => q[0] === a.id) + 1; };
const edit = (rw, value, oldValue) => { O.rows[rw - 1][col('סטטוס')] = value; ctx.onStatusEdit({ range: O.getRange(rw, C('סטטוס')), value, oldValue }); };
const cell = (rw, h) => O.rows[rw - 1][col(h)];

// === 4. 'שולם' fills an estimated delivery date (+ note); an existing date is kept
let r1 = order({});
O.rows[r1 - 1][col('מחיר (₪)')] = 1000;
edit(r1, 'אושר', 'חדש'); edit(r1, 'שולם', 'אושר');
const paid = cell(r1, 'תאריך שולם'), due = cell(r1, 'תאריך אספקה');
assert.ok(due instanceof Date, 'delivery date filled');
assert.strictEqual(Math.round((due - new Date(paid.getFullYear(), paid.getMonth(), paid.getDate())) / 864e5), 28, '4 weeks after paying');
assert.ok(/משוער לפי זמן הכנה 4 שבועות/.test(cell(r1, 'הערות פנימיות')), 'note: ' + cell(r1, 'הערות פנימיות'));
assert.ok(!/לקבוע/.test(cell(r1, 'דחיפות')), 'no "set a date" warning: ' + cell(r1, 'דחיפות'));
let r2 = order({}); O.rows[r2 - 1][col('תאריך אספקה')] = new Date(2027, 0, 5);
edit(r2, 'שולם', 'אושר');
assert.strictEqual(+cell(r2, 'תאריך אספקה'), +new Date(2027, 0, 5), 'own date kept'); assert.ok(!/משוער/.test(cell(r2, 'הערות פנימיות')));
P.rows[1][pc('זמן הכנה (שבועות)')] = '';
let r3 = order({}); edit(r3, 'שולם', 'אושר');
assert.strictEqual(cell(r3, 'תאריך אספקה'), '', 'no making time → stays empty'); assert.strictEqual(cell(r3, 'דחיפות'), '📅 לקבוע תאריך אספקה');
P.rows[1][pc('זמן הכנה (שבועות)')] = '3–4';

// === 5. status going backwards: pop-up; YES = old status back; NO = kept; no customer emails, no new step date
let r4 = order({});
edit(r4, 'שולם', 'אושר'); edit(r4, 'בייצור', 'שולם'); edit(r4, 'נמסר', 'מוכן למשלוח');
const prodDate = cell(r4, 'תאריך בייצור');
sent.length = 0; alerts.length = 0; uiAnswer = 'YES';
edit(r4, 'בייצור', 'נמסר');
assert.strictEqual(alerts.length, 1, 'pop-up shown'); assert.ok(/חזרה מ"נמסר" ל"בייצור"/.test(alerts[0]) && /לא נשלחו/.test(alerts[0]), alerts[0]);
assert.strictEqual(cell(r4, 'סטטוס'), 'נמסר', 'undo → old status back');
assert.strictEqual(sent.length, 0, 'no emails'); assert.strictEqual(+cell(r4, 'תאריך בייצור'), +prodDate, 'step date unchanged');
uiAnswer = 'NO'; alerts.length = 0;
edit(r4, 'בייצור', 'נמסר');
assert.strictEqual(cell(r4, 'סטטוס'), 'בייצור', 'NO → change kept'); assert.strictEqual(sent.length, 0, 'still no "we started building" email');
alerts.length = 0; edit(r4, 'מוכן למשלוח', 'בייצור');
assert.strictEqual(alerts.length, 0, 'forward: no pop-up');
assert.ok(ctx.statusWentBack('בוטל', 'חדש') && !ctx.statusWentBack('חדש', 'בוטל') && !ctx.statusWentBack('', 'אושר') && !ctx.statusWentBack('אושר', 'אושר'), 'backwards rules');
ctx.SpreadsheetApp.getUi = () => { throw new Error('no ui'); };
edit(r4, 'שולם', 'מוכן למשלוח'); assert.strictEqual(cell(r4, 'סטטוס'), 'שולם', 'no UI (e.g. phone app): change kept, toast only');
ctx.SpreadsheetApp.getUi = () => UI;

// === 6. a sold 'from stock' piece leaves 'מוכן במלאי'
P.rows[1][pc('מוכן במלאי')] = 'כן';
let r5 = order({ stock: 'stock' });
assert.strictEqual(cell(r5, 'מלאי או ייצור'), 'מהמלאי');
edit(r5, 'אושר', 'חדש');
assert.strictEqual(P.rows[1][pc('מוכן במלאי')], 'לא', 'not offered as ready any more');
assert.ok(/הוסר מ"מוכן במלאי"/.test(cell(r5, 'הערות פנימיות')), 'note in the order');
edit(r5, 'שולם', 'אושר');
assert.strictEqual((cell(r5, 'הערות פנימיות').match(/הוסר מ"מוכן במלאי"/g) || []).length, 1, 'note once');
P.rows[1][pc('מוכן במלאי')] = 'כן';
let r6 = order({ stock: 'new' }); edit(r6, 'אושר', 'חדש');
assert.strictEqual(P.rows[1][pc('מוכן במלאי')], 'כן', 'a new build leaves the ready piece alone');
P.rows[1][pc('מוכן במלאי')] = '';

// === 7. cancellation email: once, refund line only if paid, English, no email address → nothing
let r7 = order({}); sent.length = 0;
edit(r7, 'בוטל', 'חדש');
let m = sent.filter(x => /בוטלה/.test(x.subj));
assert.strictEqual(m.length, 1, 'cancel email sent'); assert.strictEqual(m[0].to, 'dana@gmail.com');
assert.ok(!/ההחזר/.test(m[0].html), 'not paid → no refund line'); assert.ok(cell(r7, 'מייל ביטול נשלח') instanceof Date, 'date saved');
edit(r7, 'בוטל', 'בוטל'); assert.strictEqual(sent.filter(x => /בוטלה/.test(x.subj)).length, 1, 'only once');
let r8 = order({ language: 'en' }); edit(r8, 'שולם', 'אושר'); sent.length = 0;
edit(r8, 'בוטל', 'שולם');
m = sent.filter(x => /cancelled/.test(x.subj));
assert.strictEqual(m.length, 1); assert.ok(/refunded/.test(m[0].html), 'paid → refund line (en)');
assert.ok(/^💸 להחזיר/.test(cell(r8, 'דחיפות')), 'refund reminder still shown');
let r9 = order({}); O.rows[r9 - 1][col('אימייל')] = ''; sent.length = 0;
edit(r9, 'בוטל', 'חדש'); assert.strictEqual(sent.length, 0, 'no email address → no email');

// === 8. morning email: missing work plans + archive reminder (10+ finished orders older than 30 days)
const base = { 'מספר הזמנה': 'SH-1', 'שם': 'דנה', 'מוצר': 'ספסל', 'סטטוס': 'חדש', 'דף עבודה': WP, 'תאריך': new Date(now - 2 * 3600000) };
const done = i => row({ 'מספר הזמנה': 'SH-D' + i, 'שם': 'x', 'מוצר': 'y', 'סטטוס': i % 2 ? 'נמסר' : 'בוטל', 'תאריך': day(-60), 'תאריך נמסר': i % 2 ? day(-40) : '' });
let rows = [row(base)].concat(Array.from({ length: 10 }, (_, i) => done(i)));
let s = ctx.morningSummary(rows, now, 2, 'https://sheet#gid=1', [], {});
assert.strictEqual(s.counts.workplans, 1); assert.ok(/⚠️ דף עבודה לא נוצר \\(1\\)/.test(s.html) && /יצירת דף עבודה לשורה המסומנת/.test(s.html), 'work plan section');
assert.ok(/1 דף עבודה חסר/.test(s.subject), 'subject: ' + s.subject);
assert.strictEqual(s.counts.archive, 10); assert.ok(/10 הזמנות שהסתיימו לפני יותר מ-30 יום/.test(s.html), 'archive line');
s = ctx.morningSummary(rows.slice(0, 10), now, 2, '', [], {});
assert.strictEqual(s.counts.archive, 0, '9 finished → no line'); assert.ok(!/לארכיון/.test(s.html));
const recent = rows.slice(0, 11).map((r, i) => i ? row({ 'מספר הזמנה': 'SH-R' + i, 'סטטוס': 'נמסר', 'תאריך': day(-60), 'תאריך נמסר': day(-10) }) : r);
assert.strictEqual(ctx.morningSummary(recent, now, 2, '', [], {}).counts.archive, 0, 'delivered 10 days ago → not yet');
const refundRows = rows.slice(1).map((r, i) => row({ 'מספר הזמנה': 'SH-F' + i, 'סטטוס': 'בוטל', 'תאריך': day(-60), 'תאריך שולם': day(-59), 'מחיר (₪)': 100 }));
assert.strictEqual(ctx.archiveReminderCount(refundRows, now), 0, 'cancelled with a refund still open → not counted');

// === 9. a payment reminder updates the label at once
let r10 = order({}); O.rows[r10 - 1][col('מחיר (₪)')] = 900; edit(r10, 'אושר', 'חדש');
O.rows[r10 - 1][col('תאריך אושר')] = new Date(Date.now() - 3 * 864e5);
assert.ok(ctx.paymentReminder_(r10, false));
assert.ok(/^⚪ ממתין לתשלום 3 ימים · תזכורת נשלחה$/.test(cell(r10, 'דחיפות')), 'label after reminder: ' + cell(r10, 'דחיפות'));
console.log('gas_mock_test23: all OK');
`);
