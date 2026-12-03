// Orders summary (menu "שורש" → "סיכום כל ההזמנות"): numbers and the summary tab.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const O = sheets['הזמנות'];
// no orders yet -> friendly message, no tab
ctx.showOrdersSummary();
assert.ok(/אין עדיין הזמנות/.test(log[log.length - 1]));
const H = ctx.ORDER_HEADERS || vm.runInContext('ORDER_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-2026-0001', 'תאריך': new Date(2026, 10, 5), 'סטטוס': 'שולם', 'שם': 'A', 'מוצר': 'ספסל', 'מחיר (₪)': 2000, 'דמי משלוח (₪)': 150, 'סה"כ לתשלום (₪)': 1950 }),
  row({ 'מספר הזמנה': 'SH-2026-0002', 'תאריך': new Date(2026, 10, 20), 'סטטוס': 'חדש', 'שם': 'B', 'מוצר': 'מיטה', 'מחיר (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-2026-0003', 'תאריך': new Date(2026, 11, 1), 'סטטוס': 'בוטל', 'שם': 'C', 'מוצר': 'מיטה', 'מחיר (₪)': 5000, 'סה"כ לתשלום (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-2026-0004', 'תאריך': new Date(2026, 11, 2), 'סטטוס': 'נמסר', 'שם': 'D', 'מוצר': 'ספסל', 'מחיר (₪)': 2000, 'סה"כ לתשלום (₪)': '2,000' }),
  row({})
);
const s = ctx.summarizeOrders(O.rows.slice(1));
console.log('summary:', JSON.stringify(s));
assert.strictEqual(s.count, 4); assert.strictEqual(s.cancelled, 1);
assert.strictEqual(s.paidCount, 2); assert.strictEqual(s.paid, 3950);
assert.strictEqual(s.openCount, 1); assert.strictEqual(s.open, 5000);
assert.strictEqual(s.discounts, 200); assert.strictEqual(s.shipping, 150);
assert.strictEqual(s.byProduct['ספסל'].count, 2); assert.strictEqual(s.byProduct['מיטה'].count, 1);
assert.strictEqual(s.byMonth['2026-11'].count, 2); assert.strictEqual(s.byMonth['2026-12'].total, 2000);
ctx.showOrdersSummary();
const T = sheets['סיכום הזמנות'];
assert.ok(T, 'summary tab created');
console.log(T.rows.map(r => r.join(' : ')).join('\\n'));
console.log(log[log.length - 1]);
assert.ok(/סה"כ 4 הזמנות/.test(log[log.length - 1]));
// running again replaces the tab, doesn't append
const n = T.rows.length; ctx.showOrdersSummary(); assert.strictEqual(T.rows.length, n);
console.log('ALL SUMMARY TESTS PASSED');
`);
