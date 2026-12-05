// Orders export to PDF by date range (menu "שורש" → "ייצוא הזמנות ל-PDF לפי תאריכים").
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
// extra mocks for this feature
const trashed = []; let pdfName = '';
ctx.DriveApp.getFileById = () => ({ moveTo() {}, getAs: () => 'blob', setTrashed: v => trashed.push(v) });
const folder = { getName: () => 'שורש — דפי עבודה', createFile: () => ({ setName(n) { pdfName = n; return this; }, getUrl: () => 'https://drive/report.pdf' }) };
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });
folder.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });   // sub-folders (דוחות / דפי עבודה / <month>) resolve to the same mock folder
ctx.setup();
const O = sheets['הזמנות'];
const H = vm.runInContext('ORDER_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-1', 'תאריך': new Date(2026, 10, 1, 9), 'סטטוס': 'שולם', 'שם': 'A', 'מוצר': 'ספסל', 'מחיר (₪)': 2000, 'דמי משלוח (₪)': 150, 'סה"כ לתשלום (₪)': 2150 }),
  row({ 'מספר הזמנה': 'SH-2', 'תאריך': new Date(2026, 10, 30, 23, 30), 'סטטוס': 'חדש', 'שם': 'B', 'מוצר': 'מיטה', 'מחיר (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-3', 'תאריך': new Date(2026, 10, 15), 'סטטוס': 'בוטל', 'שם': 'C', 'מוצר': 'מיטה', 'מחיר (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-4', 'תאריך': new Date(2026, 11, 1, 0, 5), 'סטטוס': 'נמסר', 'שם': 'D', 'מוצר': 'ספסל', 'מחיר (₪)': 2000 }),
  row({ 'מספר הזמנה': 'SH-5', 'תאריך': '', 'סטטוס': 'חדש', 'שם': 'E' }),
  row({})
);
const ids = rs => rs.map(r => r[0]).join(',');
const all = O.rows.slice(1);
// range is inclusive on both days, cancelled excluded by default, sorted by date, rows without a date skipped
assert.strictEqual(ids(ctx.filterOrdersByDate(all, '2026-11-01', '2026-11-30', false)), 'SH-1,SH-2');
assert.strictEqual(ids(ctx.filterOrdersByDate(all, '2026-11-01', '2026-11-30', true)), 'SH-1,SH-3,SH-2');
assert.strictEqual(ids(ctx.filterOrdersByDate(all, '2026-12-01', '2026-12-01', false)), 'SH-4');
assert.throws(() => ctx.filterOrdersByDate(all, '2026-12-01', '2026-11-01'), /מאוחר/);
assert.throws(() => ctx.filterOrdersByDate(all, '', '2026-11-01'), /יש לבחור/);
// export
const r = ctx.exportOrdersPdf({ from: '2026-11-01', to: '2026-11-30' });
console.log('export:', JSON.stringify(r), '| file:', pdfName);
assert.strictEqual(r.count, 2); assert.ok(/report\\.pdf/.test(r.url)); assert.strictEqual(trashed[0], true, 'temporary doc trashed');
const doc = docLog.map(e => e.text).join('\\n');
console.log(doc.split('\\n').slice(-12).join('\\n'));
assert.ok(/SH-1 \\| .* \\| A \\| ספסל \\| [^|]+ \\| [^|]+ \\| [^|]+ \\| שולם \\| ₪2,150/.test(doc), 'order row with total (finish, delivery, assembly columns before status)');
assert.ok(/SH-2 .* לא נקבע|₪5,000/.test(doc));
assert.ok(!/SH-3/.test(doc.split('הזמנות').pop()), 'cancelled not listed');
// empty range -> no file
const before = trashed.length;
const e = ctx.exportOrdersPdf({ from: '2025-01-01', to: '2025-01-31' });
assert.strictEqual(e.count, 0); assert.strictEqual(trashed.length, before);
console.log('ALL EXPORT TESTS PASSED');
`);
