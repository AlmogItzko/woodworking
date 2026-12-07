// Drive folder kept tidy: work plans → "דפי עבודה/<yyyy-MM>", exports → "דוחות/<yyyy>", archive → "ארכיון הזמנות/קבצי ארכיון";
// menu "סידור תיקיית הדרייב" moves old loose files into place and creates a "קרא אותי" doc once.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
function Folder(name, parent) { this.name = name; this.parent = parent; this.sub = {}; this.files = []; }
Folder.prototype = {
  getName() { return this.name; },
  path() { return this.parent && this.parent.parent ? this.parent.path() + '/' + this.name : this.name; },
  getFoldersByName(n) { const f = this.sub[n]; return { hasNext: () => !!f, next: () => f }; },
  createFolder(n) { return (this.sub[n] = new Folder(n, this)); },
  getFiles() { const list = this.files.slice(); let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; },
  getFilesByName(n) { const f = this.files.filter(x => x.name === n); return { hasNext: () => f.length > 0, next: () => f[0] }; },
  createFile() { const folder = this; const file = mkFile('', folder); return { setName(n) { file.name = n; return this; }, getUrl: () => 'https://drive/' + file.name, getBlob: () => 'b' }; }
};
const byId = {};
function mkFile(name, folder, created) {
  const f = { name, folder, created: created || new Date(2026, 11, 5), getName() { return f.name; }, getDateCreated: () => f.created,
    moveTo(dest) { f.folder.files = f.folder.files.filter(x => x !== f); dest.files.push(f); f.folder = dest; }, getAs: () => 'blob', setTrashed() { f.folder.files = f.folder.files.filter(x => x !== f); } };
  folder.files.push(f); return f;
}
const root = new Folder('My Drive'), main = root.createFolder('שורש — דפי עבודה');
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => main });
ctx.Utilities.formatDate = (d, tz, fmt) => fmt === 'yyyy-MM' ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10);
let docN = 0;
const create0 = ctx.DocumentApp.create;
ctx.DocumentApp.create = n => { const d = create0(n); const id = 'doc' + (++docN); byId[id] = mkFile(n, root); d.getId = () => id; return d; };
ctx.DriveApp.getFileById = id => byId[id];
const where = name => { const out = []; (function walk(f) { f.files.forEach(x => { if (x.name === name) out.push(f.path()); }); Object.values(f.sub).forEach(walk); })(main); return out; };
// pure: which old files go where
assert.strictEqual(ctx.driveTarget('SH-2026-0001_workplan.pdf'), 'work');
assert.strictEqual(ctx.driveTarget('SH-2026-0001_workplan'), 'work');
assert.strictEqual(ctx.driveTarget('דף עבודה SH-2026-0001.pdf'), 'work');
assert.strictEqual(ctx.driveTarget('דוח הזמנות 2026-11-01 עד 2026-11-30.pdf'), 'reports');
assert.strictEqual(ctx.driveTarget('ארכיון הזמנות 2026-12-05 10-00.pdf'), 'archive');
assert.strictEqual(ctx.driveTarget('תמונה שלי.jpg'), null);
// old loose files in the main folder
mkFile('דף עבודה SH-2026-0001.pdf', main, new Date(2026, 9, 3));
mkFile('דף עבודה SH-2026-0001 — ספסל', main, new Date(2026, 9, 3));
mkFile('דוח הזמנות 2026-11-01 עד 2026-11-30.pdf', main, new Date(2026, 10, 30));
mkFile('תמונה שלי.jpg', main);
ctx.setup();   // setup tidies the folder too
assert.deepStrictEqual(where('דף עבודה SH-2026-0001.pdf'), ['שורש — דפי עבודה/דפי עבודה/2026-10']);
assert.deepStrictEqual(where('דף עבודה SH-2026-0001 — ספסל'), ['שורש — דפי עבודה/דפי עבודה/2026-10']);
assert.deepStrictEqual(where('דוח הזמנות 2026-11-01 עד 2026-11-30.pdf'), ['שורש — דפי עבודה/דוחות/2026']);
assert.deepStrictEqual(where('תמונה שלי.jpg'), ['שורש — דפי עבודה'], 'other files left alone');
assert.deepStrictEqual(where('קרא אותי — מה יש בתיקייה'), ['שורש — דפי עבודה'], 'readme in the main folder');
assert.ok(/דפי עבודה \\/ <שנה-חודש>/.test(docLog.map(e => e.text).join('\\n')), 'readme explains the folders');
// archive files (PDF + Sheet of each archive run) go into ארכיון הזמנות/קבצי ארכיון; old ones left loose are moved there
const archDir = main.sub['ארכיון הזמנות'] || main.createFolder('ארכיון הזמנות');
mkFile('ארכיון הזמנות 2026-12-01 09-00.pdf', archDir); mkFile('ארכיון הזמנות 2026-12-01 09-00', archDir);
mkFile('ארכיון הזמנות 2026-11-20 08-00.pdf', main);
const otherInArch = mkFile('משהו אחר.txt', archDir);
const m2 = ctx.organizeDrive();
assert.strictEqual(m2.archive, 3, 'three archive files tidied: ' + JSON.stringify(m2));
['ארכיון הזמנות 2026-12-01 09-00.pdf', 'ארכיון הזמנות 2026-12-01 09-00', 'ארכיון הזמנות 2026-11-20 08-00.pdf']
  .forEach(n => assert.deepStrictEqual(where(n), ['שורש — דפי עבודה/ארכיון הזמנות/קבצי ארכיון'], n));
assert.ok(archDir.files.includes(otherInArch), 'other files in the archive folder stay');
// running again: nothing moves, no second readme
const moved = ctx.organizeDrive();
assert.deepStrictEqual(JSON.parse(JSON.stringify(moved)), { work: 0, reports: 0, archive: 0 });
assert.strictEqual(where('קרא אותי — מה יש בתיקייה').length, 1);
// new work plan → month of the order
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(row({ 'מספר הזמנה': 'SH-2026-0009', 'תאריך': new Date(2026, 10, 20), 'סטטוס': 'חדש', 'שם': 'A', 'מוצר': 'ספסל', 'מזהה מוצר': 'balcony-bench', 'אורך (ס"מ)': 120, 'עומק (ס"מ)': 45, 'גובה (ס"מ)': 46 }));
ctx.workOrderForSelectedRow = null;
vm.runInContext('createWorkOrder_(' + O.rows.length + ')', ctx);
assert.deepStrictEqual(where('SH-2026-0009_workplan.pdf'), ['שורש — דפי עבודה/דפי עבודה/2026-11']);
assert.deepStrictEqual(where('SH-2026-0009_workplan'), [], 'only the PDF is kept (the temporary Doc is trashed)');
// export → reports/<year>
O.rows[O.rows.length - 1][2] = 'שולם';
const r = ctx.exportOrdersPdf({});
assert.strictEqual(r.count, 1);
const y = new Date().toISOString().slice(0, 4);
assert.ok(main.sub['דוחות'].sub[y].files.some(f => /^דוח הזמנות .*\\.pdf$/.test(f.name)), 'export saved in דוחות/' + y);
assert.strictEqual(r.folder, 'שורש — דפי עבודה / דוחות / ' + y, 'dialog shows the full folder path');
// menu item
let items = []; ctx.SpreadsheetApp.getUi = () => ({ createMenu: () => { const m = { addItem: (t, f) => { items.push(f); return m; }, addSeparator: () => m, addToUi() {} }; return m; } });
ctx.onOpen();
assert.ok(items.includes('organizeDrive'));
console.log('ALL DRIVE FOLDER TESTS PASSED');
`);
