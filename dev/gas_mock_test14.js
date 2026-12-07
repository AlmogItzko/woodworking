// Archive (menu "ארכיון: הזמנות שהסתיימו"): finished orders (נמסר / נסגר / בוטל, optionally before a date) are saved
// as a PDF + a full Google Sheet in Drive folder "ארכיון הזמנות/קבצי ארכיון", then removed from הזמנות; open orders stay; order numbers don't repeat.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const props = {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
Sheet.prototype.deleteRow = function (r) { this.rows.splice(r - 1, 1); return this; };
const files = [], folders = {};
function Folder(name) { this.name = name; this.sub = {}; }
Folder.prototype = {
  getName() { return this.name; },
  getFoldersByName(n) { const f = this.sub[n]; return { hasNext: () => !!f, next: () => f }; },
  createFolder(n) { return (this.sub[n] = new Folder(n)); },
  getFiles() { return { hasNext: () => false }; }, getFolders() { const a = Object.values(this.sub); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
  createFile() { const folder = this; return { setName(n) { files.push({ folder: folder.name, name: n }); this.n = n; return this; }, getUrl() { return 'https://drive/' + this.n; }, getBlob: () => 'b' }; }
};
const main = new Folder('שורש — דפי עבודה');
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => main });
const moved = [];
ctx.DriveApp.getFileById = id => ({ moveTo: f => moved.push([id, f.name]), getAs: () => 'blob', setTrashed() {} });
let copies = [];
ctx.SpreadsheetApp.create = name => { const t = new Sheet('Sheet1'); t.setName = function (n) { this.name = n; return this; }; const c = { name, tab: t, getId: () => 'ss-' + name, getUrl: () => 'https://sheet/' + name, getSheets: () => [t] }; copies.push(c); return c; };
let html = '';
ctx.HtmlService = { createHtmlOutput: h => { html = h; return { setWidth() { return this; }, setHeight() { return this; } }; } };
ctx.SpreadsheetApp.getUi = () => ({ alert() {}, createMenu: () => chain, showModalDialog() {} });
ctx.setup();
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-2026-0001', 'תאריך': new Date(2026, 9, 1), 'סטטוס': 'נמסר', 'שם': 'A', 'מוצר': 'ספסל', 'מחיר (₪)': 2000 }),
  row({ 'מספר הזמנה': 'SH-2026-0002', 'תאריך': new Date(2026, 10, 1), 'סטטוס': 'בייצור', 'שם': 'B', 'מוצר': 'מיטה', 'מחיר (₪)': 5000 }),
  row({ 'מספר הזמנה': 'SH-2026-0003', 'תאריך': new Date(2026, 10, 5), 'סטטוס': 'בוטל', 'שם': 'C', 'מוצר': 'מיטה' }),
  row({ 'מספר הזמנה': 'SH-2026-0004', 'תאריך': new Date(2026, 11, 1), 'סטטוס': 'נסגר', 'שם': 'D', 'מוצר': 'ספסל', 'מחיר (₪)': 2000 }),
  row({ 'מספר הזמנה': 'SH-2026-0005', 'תאריך': new Date(2026, 11, 2), 'סטטוס': 'חדש', 'שם': 'E', 'מוצר': 'ספסל' })
);
const ids = () => O.rows.slice(1).map(r => r[0]).join(',');
// which rows
const all = O.rows.slice(1);
assert.deepStrictEqual(Array.from(ctx.archivableRows(all, '')), [0, 2, 3]);
assert.deepStrictEqual(Array.from(ctx.archivableRows(all, '2026-11-06')), [0, 2], 'only before the date');
assert.throws(() => ctx.archivableRows(all, 'xx'), /תאריך/);
// dialog
ctx.showArchiveDialog();
assert.ok(/יש עכשיו 3 הזמנות שהסתיימו/.test(html) && /archiveOrders/.test(html) && /id="before"/.test(html), 'dialog shows the count');
// archive before a date: 0001 + 0003 go, the rest stays
let r = ctx.archiveOrders({ before: '2026-11-06' });
assert.strictEqual(r.count, 2);
assert.strictEqual(ids(), 'SH-2026-0002,SH-2026-0004,SH-2026-0005', 'removed from הזמנות');
assert.ok(main.sub['ארכיון הזמנות'], 'archive folder inside the main folder');
assert.strictEqual(r.folder, 'ארכיון הזמנות');
assert.ok(main.sub['ארכיון הזמנות'].sub['קבצי ארכיון'], "'קבצי ארכיון' folder inside the archive folder");
assert.ok(files.some(f => f.folder === 'קבצי ארכיון' && /^ארכיון הזמנות .*\\.pdf$/.test(f.name)), 'PDF in ארכיון הזמנות/קבצי ארכיון');
assert.ok(moved.some(m => /^ss-ארכיון הזמנות/.test(m[0]) && m[1] === 'קבצי ארכיון'), 'Sheet copy moved to ארכיון הזמנות/קבצי ארכיון');
const c = copies[0].tab.rows;
assert.deepStrictEqual(c[0].slice(0, 3), ['מספר הזמנה', 'תאריך', 'סטטוס'], 'all column headers');
assert.deepStrictEqual(c.slice(1).map(x => x[0]), ['SH-2026-0001', 'SH-2026-0003'], 'full rows saved');
assert.strictEqual(c[1].length, H.length);
const doc = docLog.map(e => e.text).join('\\n');
assert.ok(/ארכיון הזמנות/.test(doc) && /SH-2026-0001 \\|/.test(doc) && /מלפני 06\\/11\\/2026/.test(doc), 'PDF content');
// archive all finished: 0004 goes
r = ctx.archiveOrders({});
assert.strictEqual(r.count, 1); assert.strictEqual(ids(), 'SH-2026-0002,SH-2026-0005');
// nothing left: nothing created
const nf = files.length;
assert.strictEqual(ctx.archiveOrders({}).count, 0); assert.strictEqual(files.length, nf);
// order numbers keep counting even after the highest one was archived
O.rows[2][2] = 'נמסר';                                         // 0005 delivered
ctx.archiveOrders({});
assert.strictEqual(ids(), 'SH-2026-0002');
if (new Date().getFullYear() === 2026) assert.strictEqual(props.lastOrder2026, '5', 'last order number remembered before the rows were deleted');
const year = new Date().getFullYear();
O.rows.forEach((x, i) => { if (i) x[0] = String(x[0]).replace('2026', year); });
props['lastOrder' + year] = String(Math.max(5, parseInt(props['lastOrder' + year] || 0, 10)));
const res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'New', phone: '050-1234567', product_id: 'balcony-bench', product: 'Bench' } }).s);
assert.ok(res.ok, JSON.stringify(res));
assert.strictEqual(res.id, 'SH-' + year + '-0006', 'no repeated order number after archive: ' + res.id);
// menu item
let items = []; ctx.SpreadsheetApp.getUi = () => ({ createMenu: () => { const m = { addItem: (t, f) => { items.push(f); return m; }, addSeparator: () => m, addToUi() {} }; return m; } });
ctx.onOpen();
assert.ok(items.includes('showArchiveDialog'), 'menu has the archive item');
console.log('ALL ARCHIVE TESTS PASSED');
`);
