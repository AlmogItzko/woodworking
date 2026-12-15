// Run 2026-12-10 tasks (Apps Script, mocked): Instagram video setting for the home page; compact view of הזמנות
// (frozen first columns + rare columns in folding groups); paid order without a delivery date ('📅 לקבוע', red date cell,
// counted in the summary); weekday on the delivery date (cell format + morning email); money line in the morning email;
// refund reminder for a paid order that was cancelled (new column 'הוחזר', '💸 להחזיר ₪X', morning email section).
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
let rules = null;
ctx.SpreadsheetApp.newConditionalFormatRule = () => { const r = { calls: [] }; const b = new Proxy({}, { get: (t, k) => k === 'build' ? () => r : (...a) => { r.calls.push([k, ...a]); return b; } }); return b; };
const formats = {};
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', moveTo() {}, setTrashed() {} });
ctx.setup();
const O = sheets['הזמנות'], S = sheets['הגדרות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;
O.setConditionalFormatRules = r => { rules = r; return O; };
const origRange = O.getRange.bind(O);
O.getRange = (a, b, c, d) => { const r = origRange(a, b, c, d); const f = r.setNumberFormat; r.setNumberFormat = v => { formats[b] = v; return r; }; return r; };
ctx.setup();
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);

// === 1. Instagram video setting (הגדרות → site)
assert.ok(S.rows.some(r => r[0] === 'סרטון אינסטגרם בעמוד הבית' && r[1] === ''), 'new settings row, empty by default');
const insta = v => { S.rows.forEach(r => { if (r[0] === 'סרטון אינסטגרם בעמוד הבית') r[1] = v; }); return JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).settings.instagramVideo; };
assert.strictEqual(insta(''), '', 'empty → no video');
assert.strictEqual(insta('https://www.instagram.com/reel/DAbc_12-x/?igsh=MWx'), 'https://www.instagram.com/reel/DAbc_12-x/', 'reel link cleaned');
assert.strictEqual(insta(' instagram.com/_wood.nuts_/reels/C9xyz/ '), 'https://www.instagram.com/reel/C9xyz/', 'profile + reels form');
assert.strictEqual(insta('https://www.instagram.com/p/C1-post/'), 'https://www.instagram.com/p/C1-post/', 'post');
assert.strictEqual(insta('https://www.instagram.com/_wood.nuts_/'), '', 'profile only → nothing');
assert.strictEqual(insta('https://evil.example/reel/x/'), '', 'other site → nothing');
assert.strictEqual(insta('javascript:alert(1)//instagram.com/reel/x/'), '', 'script → nothing');
insta('');

// === 2. compact view: frozen first 3 columns, rare columns grouped + collapsed; data untouched
assert.strictEqual(O.frozenCols, 4, 'first 4 columns frozen (with דחיפות)');
assert.strictEqual(H.slice(0, 3).join('|'), 'מספר הזמנה|תאריך|סטטוס');
const hide = vm.runInContext('COMPACT_HIDE', ctx);
hide.forEach(h => assert.ok(col(h) !== -1, 'rare column exists: ' + h));
H.forEach((h, i) => assert.strictEqual(O.getColumnGroupDepth(i + 1), hide.includes(h) ? 1 : 0, 'group depth of ' + h));
['שם', 'טלפון', 'מוצר', 'סטטוס', 'תאריך אספקה', 'סה"כ לתשלום (₪)', 'דחיפות', 'וואטסאפ'].forEach(h => assert.ok(!hide.includes(h), 'main column stays visible: ' + h));
assert.strictEqual(O.collapsed, true, 'groups collapsed by setup');
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.compactRuns(['א', 'מזהה מוצר', 'אורך (ס"מ)', 'ב', 'שפה']))), [[2, 2], [5, 1]], 'contiguous runs');
ctx.fullViewNow(); assert.strictEqual(O.collapsed, false, 'menu: show all columns');
ctx.compactViewNow(); assert.strictEqual(O.collapsed, true, 'menu: compact again');
ctx.setup();   // again: no double groups
H.forEach((h, i) => assert.ok(O.getColumnGroupDepth(i + 1) <= 1, 'setup twice: depth ≤ 1 for ' + h));

// === 3. paid / in production without a delivery date
const now = new Date(2026, 11, 10, 8, 0);   // Thursday
const day = n => new Date(2026, 11, 10 + n);
const U = o => ctx.urgencyOf(row(Object.assign({ 'מספר הזמנה': 'SH-X' }, o)), now, {}).label;
assert.strictEqual(U({ 'סטטוס': 'שולם' }), '📅 לקבוע תאריך אספקה');
assert.strictEqual(U({ 'סטטוס': 'בייצור' }), '📅 לקבוע תאריך אספקה');
assert.strictEqual(U({ 'סטטוס': 'שולם', 'תאריך אספקה': day(20) }), '', 'date set → no warning');
assert.strictEqual(U({ 'סטטוס': 'אושר' }), '⚪ ממתין לתשלום', 'not paid yet → no date needed');
assert.strictEqual(U({ 'סטטוס': 'מוכן למשלוח' }), '🚚 לתאם משלוח', 'ready (delivery) → arrange the delivery, no date warning');
const dueLetter = ctx.colLetter_(C('תאריך אספקה'));
assert.ok(rules[0].calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1].includes('$' + dueLetter + '2=""') && c[1].includes('"שולם"') && c[1].includes('"בייצור"')), 'red empty date cell rule first');
assert.ok(rules[0].calls.some(c => c[0] === 'setRanges' && c[1][0].getColumn() === C('תאריך אספקה')), 'rule only on the delivery date column');
assert.ok(rules.some(r => r.calls.some(c => c[1] && String(c[1]).includes('📅'))) && rules.some(r => r.calls.some(c => c[1] && String(c[1]).includes('💸'))), 'urgency colours for 📅 and 💸');

// === 4. weekday on the delivery date
assert.strictEqual(formats[C('תאריך אספקה')], 'ddd dd/MM/yyyy HH:mm', 'delivery date cell shows the weekday');
assert.strictEqual(ctx.dayDate_(new Date(2026, 11, 20)), 'יום א׳ 2026-12-20'.replace('2026-12-20', ctx.fmtDate_(new Date(2026, 11, 20))), 'Sunday');
assert.ok(ctx.dayDate_(new Date(2026, 11, 26)).startsWith('שבת'), 'Saturday');

// === 5. refund reminder
assert.ok(col('הוחזר') !== -1 && H[H.length - 1] === 'תאריך אספקה' && H[H.length - 2] === 'הוחזר', 'new column הוחזר, delivery date still last');
assert.strictEqual(U({ 'סטטוס': 'בוטל', 'תאריך שולם': day(-7), 'סה"כ לתשלום (₪)': 1250 }), '💸 להחזיר ₪1,250', 'example from the task');
assert.strictEqual(U({ 'סטטוס': 'בוטל', 'תאריך שולם': day(-7), 'סה"כ לתשלום (₪)': 1250, 'הוחזר': day(-1) }), '', 'refunded → nothing');
assert.strictEqual(U({ 'סטטוס': 'בוטל', 'סה"כ לתשלום (₪)': 1250 }), '', 'never paid → nothing');
assert.strictEqual(U({ 'סטטוס': 'בוטל', 'תאריך שולם': '03/12/2026', 'מחיר (₪)': 1000, 'דמי משלוח (₪)': 49 }), '💸 להחזיר ₪1,049', 'text date + total from parts');

// === 6. morning email: money line, weekday, refunds
const rows = [
  row({ 'מספר הזמנה': 'SH-1', 'שם': 'דנה', 'מוצר': 'ספסל', 'סטטוס': 'אושר', 'תאריך אושר': day(-2), 'סה"כ לתשלום (₪)': 2000 }),
  row({ 'מספר הזמנה': 'SH-2', 'שם': 'יוסי', 'מוצר': 'שולחן', 'סטטוס': 'ממתין לתשלום', 'תאריך אושר': day(-1), 'סה"כ לתשלום (₪)': 2800 }),
  row({ 'מספר הזמנה': 'SH-3', 'שם': 'רון', 'מוצר': 'מיטה', 'סטטוס': 'בייצור', 'תאריך אספקה': day(4), 'סה"כ לתשלום (₪)': 3100 }),
  row({ 'מספר הזמנה': 'SH-4', 'שם': 'גל', 'מוצר': 'שידה', 'סטטוס': 'שולם', 'מחיר (₪)': 1200, 'דמי משלוח (₪)': 49 }),
  row({ 'מספר הזמנה': 'SH-5', 'שם': 'נוי', 'מוצר': 'קרש', 'סטטוס': 'בוטל', 'תאריך שולם': day(-5), 'סה"כ לתשלום (₪)': 1250 }),
  row({ 'מספר הזמנה': 'SH-6', 'שם': 'עדי', 'מוצר': 'קרש', 'סטטוס': 'בוטל', 'סה"כ לתשלום (₪)': 900 })
];
const m = ctx.morningSummary(rows, now, 2, 'https://sheet', [], { stuck: {} });
assert.strictEqual(m.moneyLine, 'ממתין לתשלום: ₪4,800 (2) · בעבודה: ₪4,349 (2) · יוצא השבוע: ₪3,100 (1)', m.moneyLine);
assert.ok(m.html.includes(m.moneyLine), 'money line in the email');
assert.ok(m.html.includes(ctx.dayDate_(day(4))) && /יום ב׳/.test(ctx.dayDate_(day(4))), 'weekday next to the date (Monday)');
assert.ok(m.html.includes('💸 בוטלו אחרי תשלום') && m.html.includes('SH-5') && m.html.includes('להחזיר ₪1,250') && !m.html.includes('SH-6'), 'refund section');
assert.strictEqual(m.counts.refunds, 1);
assert.ok(m.subject.includes('1 להחזר כסף'), m.subject);
// only a refund left → still an email
const only = ctx.morningSummary([rows[4]], now, 2, '', [], {});
assert.ok(only && only.html.includes('SH-5'), 'refund alone still sends the morning email');
const none = ctx.morningSummary([rows[5]], now, 2, '', [], {});
assert.strictEqual(none, null, 'nothing open → no email');

// === 7. summary counts
const s = ctx.summarizeOrders(rows);
assert.strictEqual(s.noDate, 1, 'one paid order without a delivery date');
assert.strictEqual(s.refunds, 1); assert.strictEqual(s.refundSum, 1250);

// === 8. writing 'הוחזר' in the Sheet clears the urgency
O.rows.splice(1);
O.rows.push(row({ 'מספר הזמנה': 'SH-9', 'שם': 'נוי', 'סטטוס': 'בוטל', 'תאריך שולם': day(-5), 'סה"כ לתשלום (₪)': 1250 }));
ctx.refreshOrders_(now);
assert.strictEqual(O.rows[1][col('דחיפות')], '💸 להחזיר ₪1,250', 'daily refresh shows the refund');
O.rows[1][col('הוחזר')] = new Date();
ctx.onStatusEdit({ range: O.getRange(2, C('הוחזר')), value: 'x' });
assert.strictEqual(O.rows[1][col('דחיפות')], '', 'filled הוחזר → urgency cleared');
console.log('gas_mock_test22: all passed');
`);
