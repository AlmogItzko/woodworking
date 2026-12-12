// Orders management: export with filters + "how many orders per product" tab (menu "שורש").
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
let pdfName = ''; let dialogHtml = '';
ctx.DriveApp.getFileById = () => ({ moveTo() {}, getAs: () => 'blob', setTrashed() {} });
const folder = { getName: () => 'שורש — דפי עבודה', createFile: () => ({ setName(n) { pdfName = n; return this; }, getUrl: () => 'https://drive/report.pdf' }) };
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });
folder.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });   // sub-folders (דוחות / דפי עבודה / <month>) resolve to the same mock folder
ctx.Session = { getScriptTimeZone: () => 'Asia/Jerusalem' };
ctx.HtmlService = { createHtmlOutput: h => { dialogHtml = h; return { setWidth() { return this; }, setHeight() { return this; } }; } };
ctx.SpreadsheetApp.getUi = () => ({ alert: m => log.push('ALERT ' + m), createMenu: () => chain, showModalDialog() {} });
ctx.setup();
const O = sheets['הזמנות'];
const H = vm.runInContext('ORDER_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-1', 'תאריך': new Date(2026, 10, 1, 9), 'סטטוס': 'שולם', 'שם': 'A', 'מוצר': 'ספסל', 'מחיר (₪)': 2000, 'סה"כ לתשלום (₪)': 2150, 'אופן קבלה': 'משלוח', 'אזור משלוח': 'מרכז', 'גימור': 'לכה שקופה', 'שכבות גימור': 2, 'הרכבה': 'כן', 'מחיר הרכבה (₪)': 350, 'קופון': 'WELCOME10' }),
  row({ 'מספר הזמנה': 'SH-2', 'תאריך': new Date(2026, 10, 30, 23, 30), 'סטטוס': 'חדש', 'שם': 'B', 'מוצר': 'מיטה', 'מחיר (₪)': 5000, 'אופן קבלה': 'איסוף עצמי', 'גימור': 'צבע אטום' }),
  row({ 'מספר הזמנה': 'SH-3', 'תאריך': new Date(2026, 10, 15), 'סטטוס': 'בוטל', 'שם': 'C', 'מוצר': 'מיטה', 'מחיר (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-4', 'תאריך': new Date(2026, 11, 1, 0, 5), 'סטטוס': 'נמסר', 'שם': 'D', 'מוצר': 'ספסל', 'מחיר (₪)': 2000, 'אופן קבלה': 'משלוח', 'אזור משלוח': 'צפון' }),
  row({ 'מספר הזמנה': 'SH-5', 'תאריך': '', 'סטטוס': 'בייצור', 'שם': 'E', 'מוצר': 'ספסל', 'מחיר (₪)': 2000 }),
  row({})
);
const ids = rs => rs.map(r => r[0]).join(',');
const all = O.rows.slice(1);
const F = f => ids(ctx.filterOrders(all, f));
// no filters: all non-cancelled, sorted by date (no date first)
assert.strictEqual(F({}), 'SH-5,SH-1,SH-2,SH-4');
// dates: inclusive, open-ended, rows without a date dropped when a date limit is set
assert.strictEqual(F({ from: '2026-11-01', to: '2026-11-30' }), 'SH-1,SH-2');
assert.strictEqual(F({ from: '2026-11-30' }), 'SH-2,SH-4');
assert.strictEqual(F({ to: '2026-11-01' }), 'SH-1');
assert.throws(() => ctx.filterOrders(all, { from: '2026-12-01', to: '2026-11-01' }), /מאוחר/);
// status groups and single status
assert.strictEqual(F({ status: 'פתוחות' }), 'SH-2');
assert.strictEqual(F({ status: 'בעבודה' }), 'SH-5,SH-1');
assert.strictEqual(F({ status: 'שולמו' }), 'SH-5,SH-1,SH-4');
assert.strictEqual(F({ status: 'נמסר' }), 'SH-4');
assert.strictEqual(F({ status: 'בוטל' }), 'SH-3', 'choosing the cancelled status shows cancelled orders');
assert.strictEqual(F({ includeCancelled: true }), 'SH-5,SH-1,SH-3,SH-2,SH-4');
// product, delivery, zone, finish, coupon
assert.strictEqual(F({ product: 'ספסל' }), 'SH-5,SH-1,SH-4');
assert.strictEqual(F({ product: 'מיטה', includeCancelled: true }), 'SH-3,SH-2');
assert.strictEqual(F({ delivery: 'איסוף עצמי' }), 'SH-2');
assert.strictEqual(F({ delivery: 'משלוח' }), 'SH-5,SH-1,SH-4', 'empty delivery counts as delivery');
assert.strictEqual(F({ zone: 'צפון' }), 'SH-4');
assert.strictEqual(F({ finish: 'צבע אטום' }), 'SH-2');
assert.strictEqual(F({ coupon: 'עם' }), 'SH-1');
assert.strictEqual(F({ coupon: 'בלי' }), 'SH-5,SH-2,SH-4');
assert.strictEqual(F({ coupon: 'welcome10' }), 'SH-1');
// combined
assert.strictEqual(F({ product: 'ספסל', status: 'בעבודה', from: '2026-11-01' }), 'SH-1');
// old date-only function still works
assert.strictEqual(ids(ctx.filterOrdersByDate(all, '2026-11-01', '2026-11-30', false)), 'SH-1,SH-2');
// counts per product
const c = ctx.countOrdersByProduct(all);
assert.deepStrictEqual(JSON.parse(JSON.stringify(c['ספסל'])), { count: 3, units: 3, open: 0, work: 2, delivered: 1, openUnits: 0, workUnits: 2, deliveredUnits: 1, total: 6150 });
assert.deepStrictEqual(JSON.parse(JSON.stringify(c['מיטה'])), { count: 1, units: 1, open: 1, work: 0, delivered: 0, openUnits: 1, workUnits: 0, deliveredUnits: 0, total: 5000 });
// filtered PDF: title line lists filters, per-product table, only matching orders
const r = ctx.exportOrdersPdf({ product: 'ספסל', status: 'שולמו', from: '', to: '' });
assert.strictEqual(r.count, 3);
const doc = docLog.map(e => e.text).join('\\n');
assert.ok(/כל התאריכים · סטטוס: שולמו · מוצר: ספסל/.test(doc), 'filters in title');
assert.ok(/ספסל \\| 3 \\| 0 \\| 2 \\| 1 \\| ₪6,150/.test(doc), 'per-product table');
assert.ok(!/SH-2/.test(doc), 'other product not listed');
// orders table: finish (+ coats), delivery (+ area), assembly (+ price)
assert.ok(/מספר \\| תאריך \\| לקוח \\| מוצר \\| גימור \\| אופן קבלה \\| הרכבה \\| סטטוס \\| סה"כ/.test(doc), 'orders table headers');
assert.ok(/SH-1 \\| [^|]+ \\| A \\| ספסל \\| לכה שקופה · 2 שכבות \\| משלוח · מרכז \\| כן · ₪350 \\| שולם \\| ₪2,150/.test(doc), 'SH-1 row: finish, delivery, assembly\\n' + doc);
assert.ok(/SH-4 \\| [^|]+ \\| D \\| ספסל \\| — \\| משלוח · צפון \\| לא \\| נמסר/.test(doc), 'SH-4 row: no finish, no assembly');
// Hebrew PDF reads right to left: every paragraph RTL + right-aligned; tables built mirrored (first column on the right)
docLog.filter(e => e.kind === 'p' || e.kind === 'li').forEach(e => assert.ok(e.rtl && e.align === 'RIGHT', 'RTL + right-aligned: ' + e.text));
const tables = docLog.filter(e => e.kind === 'table');
const ordersT = tables.find(t => t.raw[0].includes('מספר'));
assert.strictEqual(ordersT.raw[0][ordersT.raw[0].length - 1], 'מספר', "'מספר' is the rightmost column");
assert.strictEqual(ordersT.raw[0][0], 'סה"כ', 'total is the leftmost column');
tables.forEach(t => t.cells.forEach(row => row.forEach(c => assert.ok(c.rtl && c.align === 'RIGHT', 'table cell RTL + right-aligned'))));
const sumT = tables[0];
assert.ok(sumT.raw[0][sumT.raw[0].length - 1] === 'הזמנות' && sumT.cells[0][sumT.raw[0].length - 1].bold && !sumT.cells[0][0].bold, 'summary: label on the right, bold');
docLog.length = 0;
assert.strictEqual(ctx.exportOrdersPdf({ delivery: 'איסוף עצמי' }).count, 1);
assert.ok(/SH-2 \\| [^|]+ \\| B \\| מיטה \\| צבע אטום \\| איסוף עצמי \\| — \\| חדש \\| ₪5,000/.test(docLog.map(e => e.text).join('\\n')), 'pickup row: assembly —');
assert.ok(/\\(מסונן\\)\\.pdf$/.test(pdfName), 'file name marks filtered: ' + pdfName);
// empty result -> no file
assert.strictEqual(ctx.exportOrdersPdf({ product: 'שולחן' }).count, 0);
// dialog lists products/zones/finishes/coupons from the orders + all statuses
ctx.showExportDialog();
['value="ספסל"', 'value="מיטה"', 'value="צפון"', 'value="לכה שקופה"', 'value="WELCOME10"', 'value="בעבודה"', 'value="נמסר"', 'id="product"', 'id="status"', 'id="delivery"', 'id="zone"', 'id="finish"', 'id="coupon"']
  .forEach(s => assert.ok(dialogHtml.includes(s), 'dialog has ' + s));
assert.ok(/product:v\\("product"\\)/.test(dialogHtml));
// per-product tab
ctx.showOrdersByProduct();
const T = sheets['הזמנות לפי מוצר'];
assert.ok(T, 'tab created');
assert.deepStrictEqual(T.rows[0].slice(0, 3), ['מוצר', 'הזמנות', 'יחידות']);
assert.deepStrictEqual(T.rows[1].slice(0, 6), ['ספסל', 3, 3, 0, 2, 1]);
assert.deepStrictEqual(T.rows[2].slice(0, 6), ['מיטה', 1, 1, 1, 0, 0]);
assert.ok(log.some(l => /2 מוצרים\\. 1 הזמנות פתוחות, 2 בעבודה/.test(l)));
console.log('ALL ORDERS MANAGEMENT TESTS PASSED');
`);
