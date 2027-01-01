// Order handling (Apps Script, mocked): 'לבדוק:' box with every warning at the top of the new-order email;
// 'returning customer' note (orders tab + archive); archive also moves each order's work plan PDF and photo folder;
// 'stuck in a step' urgency (limits in הגדרות) + morning email section; pickup reminder email after N days.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
const props = {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) };
Sheet.prototype.deleteRow = function (r) { this.rows.splice(r - 1, 1); return this; };
// Drive: main folder (with sub-folders), photo root, files by id
let fid = 0;
function Folder(name) { this.name = name; this.id = 'F' + (++fid); this.sub = []; this.files = []; }
Folder.prototype = {
  getName() { return this.name; }, getUrl() { return 'https://drive.google.com/drive/folders/' + this.id; },
  getFoldersByName(n) { const f = this.sub.find(x => x.name === n); return { hasNext: () => !!f, next: () => f }; },
  getFolders() { const a = this.sub.slice(); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
  getFiles() { const a = this.files.slice(); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
  getFilesByName(n) { const a = this.files.filter(f => f.name === n); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
  createFolder(n) { const c = new Folder(n); c.parent = this; this.sub.push(c); return c; },
  createFile() { const folder = this; const f = { name: '', setName(n) { this.name = n; folder.files.push(this); return this; }, getUrl: () => 'https://drive/x', getBlob: () => 'b', setTrashed() {}, getMimeType: () => 'application/pdf' }; return f; },
  moveTo(dest) { if (this.parent) this.parent.sub = this.parent.sub.filter(x => x !== this); this.parent = dest; dest.sub.push(this); return this; }
};
const main = new Folder('שורש — דפי עבודה'), photoRoot = new Folder('תמונות מהסדנה');
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => main });
ctx.DriveApp.getFolderById = () => photoRoot;
const byId = {};
const moves = [];
ctx.DriveApp.getFileById = id => byId[id] || { moveTo() {}, getAs: () => 'blob', setTrashed() {} };
ctx.MimeType.GOOGLE_SHEETS = 'sheet';
ctx.SpreadsheetApp.create = name => { const t = new Sheet('Sheet1'); t.setName = function (n) { this.name = n; return this; }; return { getId: () => 'ss1', getUrl: () => 'https://sheet/a', getSheets: () => [t] }; };
ctx.SpreadsheetApp.getUi = () => ({ alert: m => log.push('ALERT ' + m), createMenu: () => chain, showModalDialog() {} });
let dialog = ''; ctx.HtmlService = { createHtmlOutput: h => { dialog = h; return { setWidth() { return this; }, setHeight() { return this; } }; } };
let fmt = null;
ctx.setup();
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
const st = sheets['הגדרות'];
const setS = (name, v) => { st.rows.find(r => r[0] === name)[1] = v; };

// --- setup: new column + settings rows
assert.ok(O.rows[0].includes('תזכורת איסוף נשלחה'), 'new column');
assert.ok(st.rows.some(r => r[0] === 'תקוע בשלב אחרי (ימים)' && r[1] === 'חדש 1, בבירור 3, שולם 3, בייצור 21'), 'stuck setting row');
assert.ok(st.rows.some(r => r[0] === 'תזכורת איסוף אחרי (ימים)' && r[1] === 4), 'pickup setting row');
assert.strictEqual(props.archivedPhones, '{}', 'setup: archive phone list started (empty archive)');

// === 1. 'לבדוק:' box: every note of the order, not only duplicates
const order = o => JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'דנה', phone: '050-1234567', email: 'dana@gmail.com', product: 'ספסל (balcony-bench)', product_id: 'balcony-bench', language: 'he' }, o) }).s);
sheets['מוצרים'].rows[1][vm.runInContext('PRODUCT_HEADERS', ctx).indexOf('מחיר (₪)')] = 1600;
sent.length = 0;
let a = order({ subtotal: '1450', coupon: 'NOPE' });
let mail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(/^⚠️/.test(mail.subj), 'warning sign in the subject: ' + mail.subj);
assert.ok(/<b>לבדוק:<\\/b>/.test(mail.html), 'box title');
assert.ok(mail.html.includes('באתר הוצג מחיר ₪1450, בגיליון ₪1600'), 'price difference in the email');
assert.ok(mail.html.includes('קופון NOPE לא הוחל'), 'coupon note in the email');
assert.ok(mail.html.indexOf('לבדוק:') < mail.html.indexOf('<table'), 'box above the details');
assert.ok(!/לקוח חוזר/.test(mail.html), 'first order: not returning');
// clean order: no box, no warning sign
sent.length = 0;
const clean = order({ phone: '052-7654321', subtotal: '1600' });
mail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(!/^⚠️/.test(mail.subj) && !/לבדוק:/.test(mail.html), 'no warnings → no box');
// duplicate still first in the box
sent.length = 0;
order({ subtotal: '1600' });
mail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(/<li>ייתכן שכפולה של /.test(mail.html), 'duplicate warning in the box');

// === 2. returning customer
// same phone, other product, earlier orders → note + blue line, not a warning
sent.length = 0;
const b = order({ product: 'מדף', product_id: 'oak-shelf', phone: '+972 50 123 4567' });
let r = O.rows[O.rows.length - 1];
assert.ok(/לקוח חוזר: 2 הזמנות קודמות \\(/.test(r[col('הערות פנימיות')]) && r[col('הערות פנימיות')].includes(a.id), 'note in the row: ' + r[col('הערות פנימיות')]);
mail = sent.find(m => /הזמנה חדשה/.test(m.subj));
assert.ok(/לקוח חוזר/.test(mail.html) && /#E3F0FB/.test(mail.html), 'returning line in the email');
assert.ok(!/<li>לקוח חוזר/.test(mail.html), 'returning is info, not a warning');
// pure functions: cancelled and duplicates are not counted
const rows = [row({ 'מספר הזמנה': 'SH-1', 'סטטוס': 'נמסר', 'טלפון': "'0501112222" }), row({ 'מספר הזמנה': 'SH-2', 'סטטוס': 'בוטל', 'טלפון': "'0501112222" }),
  row({ 'מספר הזמנה': 'SH-3', 'סטטוס': 'חדש', 'טלפון': "'0501112222" }), row({ 'מספר הזמנה': 'SH-4', 'סטטוס': 'חדש', 'טלפון': "'0529999999" })];
assert.deepStrictEqual(Array.from(ctx.previousOrders(rows, '050-111-2222', ['SH-3'])), ['SH-1'], 'no cancelled, no duplicate');
assert.strictEqual(ctx.returningText(['SH-1']), 'לקוח חוזר: הזמנה קודמת SH-1');
assert.strictEqual(ctx.returningText([]), '');
assert.strictEqual(ctx.previousOrders(rows, '', []).length, 0, 'no phone: nothing');

// === 3. archive: work plan PDF + photo folder move too; returning customer still found afterwards
O.rows.splice(1);
photoRoot.sub.length = 0;   // folders opened by the orders above (new orders now get their folder at once)
const wp = { name: 'SH-2026-0001_workplan.pdf', moveTo(d) { moves.push(['wp', d.name, d.parent && d.parent.name]); return this; } };
byId['abcdefghijklmnop'] = wp;
byId['brokenbrokenbroken'] = { moveTo() { throw new Error('no access'); } };
const pf = photoRoot.createFolder('SH-2026-0001 · ספסל · אבי');
photoRoot.createFolder('SH-2026-0002 · מיטה · בני');
O.rows.push(
  row({ 'מספר הזמנה': 'SH-2026-0001', 'תאריך': new Date(2026, 9, 1), 'סטטוס': 'נמסר', 'שם': 'אבי', 'טלפון': "'0543332211", 'מוצר': 'ספסל', 'דף עבודה': 'https://drive.google.com/file/d/abcdefghijklmnop/view' }),
  row({ 'מספר הזמנה': 'SH-2026-0002', 'תאריך': new Date(2026, 9, 2), 'סטטוס': 'בייצור', 'שם': 'בני', 'טלפון': "'0541110000", 'מוצר': 'מיטה' }),
  row({ 'מספר הזמנה': 'SH-2026-0003', 'תאריך': new Date(2026, 9, 3), 'סטטוס': 'בוטל', 'שם': 'גל', 'טלפון': "'0547770000", 'מוצר': 'שולחן', 'דף עבודה': 'https://drive.google.com/open?id=brokenbrokenbroken' })
);
ctx.showArchiveDialog();
assert.ok(/דף העבודה ותיקיית "תמונות מהסדנה"/.test(dialog), 'dialog says files move too');
const res = ctx.archiveOrders({});
assert.strictEqual(res.count, 2);
const arch = main.sub.find(f => f.name === 'ארכיון הזמנות');
assert.ok(moves.some(m => m[0] === 'wp' && m[1] === 'דפי עבודה' && m[2] === 'ארכיון הזמנות'), 'work plan → ארכיון הזמנות/דפי עבודה: ' + JSON.stringify(moves));
const archPhotos = arch.sub.find(f => f.name === 'תמונות מהסדנה');
assert.ok(archPhotos && archPhotos.sub.includes(pf), 'photo folder → ארכיון הזמנות/תמונות מהסדנה');
assert.ok(!photoRoot.sub.includes(pf) && photoRoot.sub.some(f => /^SH-2026-0002/.test(f.name)), 'open order keeps its folder');
assert.strictEqual(res.files, 2, 'two items moved');
assert.deepStrictEqual(Array.from(res.failed), ['SH-2026-0003 דף עבודה'], 'a failed move is reported, archive goes on');
assert.deepStrictEqual(O.rows.slice(1).map(x => x[0]), ['SH-2026-0002'], 'rows removed as before');
assert.ok(/abcdefghijklmnop/.test(JSON.stringify(ctx.driveId_('https://drive.google.com/file/d/abcdefghijklmnop/view'))));
// archive remembers phones (not cancelled ones) → returning customer from the archive
assert.deepStrictEqual(JSON.parse(props.archivedPhones), { '543332211': ['SH-2026-0001'] });
sent.length = 0;
order({ name: 'אבי', phone: '054-333-2211', email: 'avi@gmail.com' });
r = O.rows[O.rows.length - 1];
assert.ok(r[col('הערות פנימיות')].includes('לקוח חוזר: הזמנה קודמת SH-2026-0001'), 'returning from archive: ' + r[col('הערות פנימיות')]);
// backfill from old archive Sheets, only once
delete props.archivedPhones;
const oldTab = new Sheet('הזמנות'); oldTab.rows.push(['סטטוס', 'מספר הזמנה', 'טלפון'], ['נסגר', 'SH-2025-0042', "'0581234567"], ['בוטל', 'SH-2025-0043', "'0589999999"]);
arch.files.push({ getMimeType: () => 'sheet', getId: () => 'old1' }, { getMimeType: () => 'application/pdf', getId: () => 'pdf1' });
ctx.SpreadsheetApp.openById = id => ({ getSheetByName: n => (id === 'old1' && n === 'הזמנות' ? oldTab : null) });
assert.strictEqual(ctx.backfillArchivedPhones_(), 2, 'reads old archive rows (by column name)');
assert.deepStrictEqual(JSON.parse(props.archivedPhones), { '581234567': ['SH-2025-0042'] });
assert.strictEqual(ctx.backfillArchivedPhones_(), 0, 'only once');

// === 3b. work plans / photo folders left behind (no link in the row, or archived before this version) also move to the archive
assert.strictEqual(ctx.orderIdOfFile('SH-2026-0007_workplan.pdf'), 'SH-2026-0007');
assert.strictEqual(ctx.orderIdOfFile('SH-2026-0007_workplan'), 'SH-2026-0007');
assert.strictEqual(ctx.orderIdOfFile('דף עבודה SH-2026-0007 — ספסל'), 'SH-2026-0007');
assert.strictEqual(ctx.orderIdOfFile('SH-2026-0007 · ספסל · אבי'), 'SH-2026-0007');
assert.strictEqual(ctx.orderIdOfFile('SH-2026-0007'), 'SH-2026-0007');
assert.strictEqual(ctx.orderIdOfFile('SH-2026-00071_workplan.pdf'), 'SH-2026-00071');
['ארכיון הזמנות 2026-12-01 10-00', 'קרא אותי — מה יש בתיקייה', 'דוח הזמנות 2026', 'ספסל.jpg']
  .forEach(n => assert.strictEqual(ctx.orderIdOfFile(n), '', 'not an order file: ' + n));
function mkFile(folder, name) { const f = { name, parent: folder, getName() { return this.name; }, moveTo(d) { this.parent.files = this.parent.files.filter(x => x !== this); this.parent = d; d.files.push(this); return this; } }; folder.files.push(f); return f; }
const wroot = main.getFoldersByName('דפי עבודה').hasNext() ? main.getFoldersByName('דפי עבודה').next() : main.createFolder('דפי עבודה');
const m10 = wroot.getFoldersByName('2026-10').hasNext() ? wroot.getFoldersByName('2026-10').next() : wroot.createFolder('2026-10');
const m12 = wroot.getFoldersByName('2026-12').hasNext() ? wroot.getFoldersByName('2026-12').next() : wroot.createFolder('2026-12');
const oldWp = mkFile(m10, 'SH-2026-0005_workplan.pdf');            // archived earlier, link was never moved
const oldDoc = mkFile(main, 'דף עבודה SH-2026-0004');               // very old Google Doc, loose in the main folder
const openWp = mkFile(m12, 'SH-2026-0002_workplan.pdf');            // order still in the tab (בייצור): stays
const other = mkFile(m12, 'רשימת קניות.pdf');                       // not an order file: stays
const keepSheet = mkFile(main, 'ארכיון הזמנות 2026-11-01 10-00');   // stays
photoRoot.sub = photoRoot.sub.filter(f => !/^SH-20\\d\\d-0005(?!\\d)/.test(f.name));   // a folder opened by a test order above
const oldPhotos = photoRoot.createFolder('SH-2026-0005 · כיסא · דנה');
const openPhotos = photoRoot.sub.find(f => /^SH-2026-0002/.test(f.name));
O.rows.splice(1);
O.rows.push(row({ 'מספר הזמנה': 'SH-2026-0002', 'תאריך': new Date(2026, 9, 2), 'סטטוס': 'בייצור', 'שם': 'בני', 'טלפון': "'0541110000", 'מוצר': 'מיטה' }));
// nothing new to archive: the button still works and moves the leftovers
ctx.showArchiveDialog();
assert.ok(!/id="go" type="button" disabled/.test(dialog), 'button works with 0 finished orders');
assert.ok(/שנשארו מהזמנות שכבר בארכיון/.test(dialog), 'dialog explains leftovers');
let res2 = ctx.archiveOrders({});
const archWork = arch.sub.find(f => f.name === 'דפי עבודה');
assert.strictEqual(res2.count, 0);
assert.strictEqual(res2.files, 3, 'old work plan + old doc + old photo folder: ' + JSON.stringify(res2));
assert.ok(archWork.files.includes(oldWp) && archWork.files.includes(oldDoc), 'old work plans → ארכיון הזמנות/דפי עבודה');
assert.ok(archPhotos.sub.includes(oldPhotos) && !photoRoot.sub.includes(oldPhotos), 'old photo folder → archive');
assert.ok(m12.files.includes(openWp) && m12.files.includes(other) && main.files.includes(keepSheet), 'open order, other files and archive Sheets stay');
assert.ok(photoRoot.sub.includes(openPhotos), 'open order photo folder stays');
assert.strictEqual(O.rows.length, 2, 'no rows removed');
// a finished order without a link in the row: its work plan is found by name
const wp9 = mkFile(m12, 'SH-2026-0009_workplan.pdf');
const wp8 = mkFile(m12, 'SH-2026-0008_workplan.pdf');                // finished but still in the tab (date filter): stays
O.rows.push(row({ 'מספר הזמנה': 'SH-2026-0009', 'תאריך': new Date(2026, 9, 9), 'סטטוס': 'נמסר', 'שם': 'דני', 'טלפון': "'0542223344", 'מוצר': 'ספסל' }),
  row({ 'מספר הזמנה': 'SH-2026-0008', 'תאריך': new Date(2026, 11, 5), 'סטטוס': 'נמסר', 'שם': 'רון', 'טלפון': "'0542223355", 'מוצר': 'ספסל' }));
res2 = ctx.archiveOrders({ before: '2026-11-01' });
assert.strictEqual(res2.count, 1);
assert.ok(archWork.files.includes(wp9), 'work plan found by name (no link in the row)');
assert.ok(m12.files.includes(wp8) && m12.files.includes(openWp), 'orders still in the tab keep their work plans');
assert.deepStrictEqual(O.rows.slice(1).map(x => x[0]), ['SH-2026-0002', 'SH-2026-0008']);

// === 4. stuck in a step
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.parseStuckLimits('חדש 1, בבירור: 3 ימים; שולם-3\\nבייצור 21, משהו 4, נמסר 2'))), { 'חדש': 1, 'בבירור': 3, 'שולם': 3, 'בייצור': 21 }, 'parse, ignore unknown');
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.parseStuckLimits(''))), {});
const now = new Date(2026, 11, 11, 8, 0);   // Friday
const day = n => new Date(2026, 11, 11 + n);
const L = ctx.orderSettings_().stuck;
const U = o => ctx.urgencyOf(row(Object.assign({ 'מספר הזמנה': 'SH-X' }, o)), now, L).label;
assert.strictEqual(U({ 'סטטוס': 'בבירור', 'תאריך': day(-4) }), '⏳ תקוע 4 ימים ב-בבירור', 'example from the task');
assert.strictEqual(U({ 'סטטוס': 'בבירור', 'תאריך': day(-3) }), '', 'exactly the limit: not stuck');
assert.strictEqual(U({ 'סטטוס': 'חדש', 'תאריך': day(-2) }), '⏳ תקוע יומיים ב-חדש');
assert.strictEqual(U({ 'סטטוס': 'חדש', 'תאריך': day(-1) }), '🔵 חדש');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך בייצור': day(-25), 'תאריך אספקה': day(-1) }), '🔴 באיחור יום', 'late beats stuck');
assert.strictEqual(U({ 'סטטוס': 'בייצור', 'תאריך בייצור': day(-25), 'תאריך אספקה': day(6) }), '⏳ תקוע 25 ימים ב-בייצור', 'stuck beats this week');
assert.strictEqual(U({ 'סטטוס': 'שולם' }), '📅 לקבוע תאריך אספקה', 'no step date: stuck never guessed (only the missing delivery date shows)');
assert.strictEqual(U({ 'סטטוס': 'אושר', 'תאריך אושר': day(-30) }), '⚪ ממתין לתשלום 30 ימים', 'step without a limit (days shown, not stuck)');
assert.strictEqual(ctx.urgencyOf(row({ 'סטטוס': 'בבירור', 'תאריך': day(-9) }), now).label, '', 'no limits passed: old behaviour');
setS('תקוע בשלב אחרי (ימים)', ''); assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.orderSettings_().stuck)), {}, 'empty = off');
setS('תקוע בשלב אחרי (ימים)', 'חדש 1, בבירור 3, שולם 3, בייצור 21');
// colour rule for ⏳ (orange), before the status colours
let rules = null; O.setConditionalFormatRules = x => { rules = x; return O; };
const fmtRules = []; ctx.SpreadsheetApp.newConditionalFormatRule = () => { const q = { calls: [] }; const bb = new Proxy({}, { get: (t, k) => k === 'build' ? () => q : (...x) => { q.calls.push([k, ...x]); return bb; } }); return bb; };
ctx.colorStatuses_(O);
const hg = rules.find(q => q.calls.some(c => c[0] === 'whenFormulaSatisfied' && c[1].includes('⏳')));
assert.ok(hg && hg.calls.some(c => c[0] === 'setBackground' && c[1] === '#FAD7A8'), 'stuck = orange');
// daily refresh writes it
O.rows.splice(1);
O.rows.push(row({ 'מספר הזמנה': 'SH-50', 'תאריך': new Date(Date.now() - 6 * 864e5), 'סטטוס': 'בבירור', 'שם': 'רון', 'מוצר': 'ספסל', 'אימייל': 'ron@gmail.com', 'טלפון': "'0501230000" }));
ctx.refreshOrders_();
assert.strictEqual(O.rows[1][col('דחיפות')], '⏳ תקוע 6 ימים ב-בבירור', 'daily refresh');

// === 5. pickup reminder
const ago = n => new Date(Date.now() - n * 864e5);
const add = o => O.rows.push(row(Object.assign({ 'תאריך': ago(10), 'טלפון': "'0501234567", 'אימייל': 'c@gmail.com', 'מוצר': 'ספסל (balcony-bench)', 'אופן קבלה': 'איסוף עצמי', 'סטטוס': 'מוכן למשלוח' }, o)));
add({ 'מספר הזמנה': 'SH-61', 'שם': 'אבי', 'תאריך מוכן למשלוח': ago(4) });                                  // due
add({ 'מספר הזמנה': 'SH-62', 'שם': 'בני', 'תאריך מוכן למשלוח': ago(2) });                                  // too soon
add({ 'מספר הזמנה': 'SH-63', 'שם': 'Gal', 'מייל מוכן נשלח': ago(5), 'שפה': 'en', 'מוצר': 'Oak bed' });       // older order: ready-email date, English
add({ 'מספר הזמנה': 'SH-64', 'שם': 'דן', 'תאריך מוכן למשלוח': ago(6), 'תזכורת איסוף נשלחה': ago(1) });     // already reminded
add({ 'מספר הזמנה': 'SH-65', 'שם': 'הדס', 'תאריך מוכן למשלוח': ago(6), 'אופן קבלה': 'משלוח' });            // delivery, not pickup
add({ 'מספר הזמנה': 'SH-66', 'שם': 'ורד', 'תאריך מוכן למשלוח': ago(6), 'אימייל': '' });                     // no email
add({ 'מספר הזמנה': 'SH-67', 'שם': 'זיו' });                                                                   // no date: never guessed
const vals = () => O.getRange(2, 1, O.rows.length - 1, H.length).getValues();
assert.deepStrictEqual(Array.from(ctx.pickupRemindersDue(vals(), new Date(), 4).map(x => x.id)), ['SH-61', 'SH-63']);
assert.strictEqual(ctx.pickupRemindersDue(vals(), new Date(), 0).length, 0, '0 = off');
sent.length = 0;
ctx.dailyOrders();
const pr = sent.filter(m => /מחכה לאיסוף|ready for pickup/.test(m.subj));
assert.strictEqual(pr.length, 2, 'two pickup reminders');
assert.ok(pr[0].to === 'c@gmail.com' && /^תזכורת: ספסל מחכה לאיסוף/.test(pr[0].subj) && /הספסל שלך מחכה לך בסדנה/.test(pr[0].html) && /וואטסאפ/.test(pr[0].html), 'Hebrew reminder: ' + pr[0].subj);
assert.ok(/^Reminder: your Oak bed is ready for pickup/.test(pr[1].subj) && /waiting for you at the workshop/.test(pr[1].html) && /en\\/status.html/.test(pr[1].html), 'English reminder');
assert.ok(O.rows.find(x => x[0] === 'SH-61')[col('תזכורת איסוף נשלחה')] instanceof Date, 'date saved');
// morning email: stuck section + pickup lines
const mm = sent.find(m => /^הזמנות היום/.test(m.subj));
assert.ok(mm && /1 תקועה/.test(mm.subj), 'stuck count in subject: ' + (mm && mm.subj));
assert.ok(/⏳ תקועות בשלב \\(1\\)/.test(mm.html) && /SH-50/.test(mm.html) && /6 ימים ב-בבירור/.test(mm.html), 'stuck section');
assert.ok(/תזכורות איסוף שנשלחו הבוקר: SH-61, SH-63/.test(mm.html), 'pickup reminders listed');
assert.ok(/4 ימים מוכן · תזכורת איסוף נשלחה/.test(mm.html), 'pickup line shows days ready + reminder');
// not twice
sent.length = 0; ctx.dailyOrders(); assert.strictEqual(sent.filter(m => /מחכה לאיסוף|ready for pickup/.test(m.subj)).length, 0, 'not sent twice');
// setting 0 = off
setS('תזכורת איסוף אחרי (ימים)', 0); O.rows.find(x => x[0] === 'SH-62')[col('תאריך מוכן למשלוח')] = ago(9);
sent.length = 0; ctx.dailyOrders(); assert.strictEqual(sent.filter(m => /מחכה לאיסוף/.test(m.subj)).length, 0, 'off');
// menu: selected row sends again on purpose; delivery order refused with a reason
const rowOf = id => O.rows.findIndex(x => x[0] === id) + 1;
let sel = rowOf('SH-61');
ctx.SpreadsheetApp.getActiveSheet = () => ({ getName: () => 'הזמנות', getActiveRange: () => ({ getRow: () => sel }) });
sent.length = 0; ctx.pickupReminderForSelectedRow(); assert.strictEqual(sent.length, 1, 'menu sends');
sel = rowOf('SH-65'); sent.length = 0; ctx.pickupReminderForSelectedRow(); assert.strictEqual(sent.length, 0);
assert.ok(log.some(l => /משלוח, לא איסוף עצמי/.test(String(l))), 'owner told why');
let items = []; ctx.SpreadsheetApp.getUi = () => ({ createMenu: () => { const m = { addItem: (t, f) => { items.push(f); return m; }, addSeparator: () => m, addToUi() {} }; return m; } });
ctx.onOpen(); assert.ok(items.includes('pickupReminderForSelectedRow'), 'menu item');
// === 6. filter views in הזמנות (Sheets API service)
log.length = 0; ctx.SpreadsheetApp.getUi = () => ({ alert: m => log.push('ALERT ' + m), createMenu: () => chain });
ctx.orderFilterViewsNow();
assert.ok(log.some(l => /Google Sheets API/.test(l) && /Services/.test(l)), 'service off: owner told how to turn it on');
const reqs = ctx.orderFilterViewRequests(77, [{ filterViewId: 5, title: 'חדשות' }, { filterViewId: 6, title: 'שלי' }]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(reqs[0])), { deleteFilterView: { filterId: 5 } }, 'old view with the same name replaced, others kept');
assert.strictEqual(reqs.length, 1 + 4);
const views = reqs.slice(1).map(q => q.addFilterView.filter);
assert.deepStrictEqual(Array.from(views.map(v => v.title)), ['חדשות', 'ממתינות לתשלום', 'בעבודה', 'לאיסוף או משלוח']);
const shown = v => Array.from(vm.runInContext('STATUSES', ctx)).filter(x => !v.filterSpecs[0].filterCriteria.hiddenValues.includes(x));
assert.deepStrictEqual(shown(views[1]), ['אושר', 'ממתין לתשלום']);
assert.deepStrictEqual(shown(views[2]), ['שולם', 'בייצור', 'מוכן למשלוח']);
assert.strictEqual(views[0].filterSpecs[0].columnIndex, col('סטטוס'));
assert.ok(views.every(v => v.range.sheetId === 77 && v.range.endColumnIndex === H.length && v.filterSpecs[1].filterCriteria.condition.type === 'NOT_BLANK'), 'whole tab, only real orders');
assert.strictEqual(views[3].sortSpecs[0].dimensionIndex, col('תאריך אספקה'), 'by delivery date');
assert.ok(views[3].filterSpecs.some(f => f.columnIndex === col('תאריך אספקה')), 'only orders with a delivery date');
// service on → batchUpdate sent
let batch = null; ss.getId = () => 'SSID';
ctx.Sheets = { Spreadsheets: { get: () => ({ sheets: [{ properties: { sheetId: O.getSheetId() }, filterViews: [] }] }), batchUpdate: (b, id) => { batch = [b, id]; } } };
log.length = 0; ctx.orderFilterViewsNow();
assert.ok(batch && batch[1] === 'SSID' && batch[0].requests.length === 4, 'views created');
assert.ok(log.some(l => /נוצרו 4 תצוגות סינון/.test(l)), 'owner told');
items = []; ctx.SpreadsheetApp.getUi = () => ({ createMenu: () => { const m = { addItem: (t, f) => { items.push(f); return m; }, addSeparator: () => m, addToUi() {} }; return m; } });
ctx.onOpen(); assert.ok(items.includes('orderFilterViewsNow'), 'menu item');
console.log('gas_mock_test19: order handling (warnings, returning customer, archive files, stuck, pickup reminder) OK');
`);
