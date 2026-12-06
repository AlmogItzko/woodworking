// Work plan for every new order: saved as 'בהכנה…', a one-off trigger makes <order>_workplan.pdf (link in the row + email);
// cancelled before it runs → no work plan; 'שולם' doesn't make a second one; if the trigger never ran, 'שולם' still makes it.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
let triggers = [], created = 0, pdfNames = [], docNames = [];
ctx.ScriptApp = {
  getProjectTriggers: () => triggers.slice(),
  deleteTrigger: t => { triggers = triggers.filter(x => x !== t); },
  newTrigger: fn => { const b = { timeBased: () => b, after: () => b, everyDays: () => b, atHour: () => b, forSpreadsheet: () => b, onEdit: () => b, create: () => { created++; const t = { getHandlerFunction: () => fn }; triggers.push(t); return t; } }; return b; }
};
const folder = { getName: () => 'f', createFile: () => ({ setName(n) { pdfNames.push(n); this.n = n; return this; }, getUrl() { return 'https://drive/' + this.n; }, getBlob: () => 'pdfblob' }) };
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });
// only the PDF is kept: the temporary Doc is trashed; making the same plan again trashes the older PDF
const trashedDocs = [], trashedPdfs = [], livePdfs = [];
ctx.DriveApp.getFileById = id => ({ getAs: () => 'blob', moveTo() { throw new Error('the Doc must not be kept in the folder'); }, setTrashed() { trashedDocs.push(id); } });
folder.getFilesByName = n => { const f = livePdfs.filter(x => x === n); let i = 0; return { hasNext: () => i < f.length, next: () => { const x = f[i++]; return { setTrashed() { trashedPdfs.push(x); livePdfs.splice(livePdfs.indexOf(x), 1); } }; } }; };
const createFile0 = folder.createFile; folder.createFile = b => { const f = createFile0(b); const sn = f.setName; f.setName = function (n) { livePdfs.push(n); return sn.call(this, n); }; return f; };
folder.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });   // sub-folders (דוחות / דפי עבודה / <month>) resolve to the same mock folder
const create0 = ctx.DocumentApp.create; ctx.DocumentApp.create = n => { docNames.push(n); return create0(n); };
ctx.setup();
triggers = []; created = 0;   // setup's onEdit trigger is not part of this test
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h);
const order = name => JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name, phone: '050-1234567', email: 'd@gmail.com', product: 'Bench', product_id: 'balcony-bench', delivery: 'delivery', assembly: 'yes', finish: 'f1', layers: '2' } }).s);
const a = order('A'), b = order('B'), c = order('C');
assert.ok(a.ok && b.ok && c.ok);
assert.ok(!('row' in a), 'no row number sent back to the browser');
const cell = (i) => O.rows[i][col('דף עבודה')];
assert.deepStrictEqual([cell(1), cell(2), cell(3)], ['בהכנה…', 'בהכנה…', 'בהכנה…'], 'new orders wait for their work plan');
assert.strictEqual(created, 1, 'one background trigger for several orders');
assert.strictEqual(docLog.filter(e => e.kind === 'table').length, 0, 'the customer does not wait for the PDF');
// C cancelled before the trigger runs
O.rows[3][col('סטטוס')] = 'בוטל';
const mails0 = log.filter(l => String(l).startsWith('MAIL') && /_workplan|דף עבודה/.test(l)).length;
assert.strictEqual(ctx.makePendingWorkplans(), 2);
assert.strictEqual(triggers.length, 0, 'trigger removes itself');
assert.strictEqual(cell(1), 'https://drive/' + a.id + '_workplan.pdf');
assert.strictEqual(cell(2), 'https://drive/' + b.id + '_workplan.pdf');
assert.strictEqual(cell(3), '', 'cancelled order: no work plan');
assert.ok(pdfNames.includes(a.id + '_workplan.pdf') && docNames.includes(a.id + '_workplan'), 'file named <order>_workplan');
assert.strictEqual(trashedDocs.length, 2, 'the temporary Doc of each plan is trashed (PDF only)');
assert.ok(!log.some(l => /לעריכה/.test(String(l))), 'email no longer points to an editable copy');
const wpMails = log.filter(l => String(l).startsWith('MAIL') && /with attachment/.test(l)).length;
assert.ok(wpMails >= 2, 'work plans emailed with the PDF');
// work plan content: finish (+coats), delivery, assembly
const info = docLog.filter(e => e.kind === 'table')[0].text;
assert.ok(/אופן קבלה \\| משלוח/.test(info) && /הרכבה \\| כן/.test(info) && /גימור \\| .*2 שכבות/.test(info), 'details in the work plan\\n' + info);
// 'שולם' afterwards: no second work plan
const n = pdfNames.length;
ctx.onStatusEdit({ range: O.getRange(2, col('סטטוס') + 1), value: 'שולם' });
assert.strictEqual(pdfNames.length, n, 'paid: not made again');
// trigger never ran (still 'בהכנה…') → 'שולם' makes it
const d = order('D'); const rowD = O.rows.length;
assert.strictEqual(cell(rowD - 1), 'בהכנה…');
ctx.onStatusEdit({ range: O.getRange(rowD, col('סטטוס') + 1), value: 'שולם' });
assert.strictEqual(cell(rowD - 1), 'https://drive/' + d.id + '_workplan.pdf', 'paid makes it when still pending');
// trigger can't be created (quota): the order is still saved
ctx.ScriptApp.newTrigger = () => { throw new Error('quota'); }; triggers = [];
assert.ok(order('E').ok, 'order saved even if the trigger fails');
// making the plan again for A: old PDF to trash, one PDF left
{ const n0 = livePdfs.filter(x => x === a.id + '_workplan.pdf').length; ctx.createWorkOrder_(2);
  assert.strictEqual(n0, 1); assert.strictEqual(livePdfs.filter(x => x === a.id + '_workplan.pdf').length, 1, 'still one PDF after re-making');
  assert.ok(trashedPdfs.includes(a.id + '_workplan.pdf'), 'older PDF trashed'); }
console.log('ALL WORKPLAN TESTS PASSED');
`);
