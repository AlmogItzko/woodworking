// Per-order photo folders: a folder "<order> · <product> · <name>" inside "תמונות מהסדנה" (CONFIG.ORDER_PHOTOS_FOLDER_ID),
// link written in 'תמונות מהסדנה'; status 'בייצור' sends the photos from that folder inside the email (inline images);
// empty folder → no email; the folder link itself is never shown as an image; closed orders get no folder; no duplicates.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body, opts: opts || {} }); };
let n = 0;
function mkFolder(name) {
  const f = { name, id: 'F' + (++n), files: [], folders: [],
    getName() { return this.name; }, getUrl() { return 'https://drive.google.com/drive/folders/' + this.id; },
    getFolders() { const a = this.folders.slice(); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    getFiles() { const a = this.files.slice(); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    createFolder(nm) { const c = mkFolder(nm); this.folders.push(c); return c; } };
  return f;
}
const root = mkFolder('תמונות מהסדנה');
let asked = '';
ctx.DriveApp.getFolderById = id => { asked = id; return root; };
const file = (name, mime, mb) => ({ getName: () => name, getMimeType: () => mime, getSize: () => mb * 1048576, getBlob: () => 'blob:' + name });
ctx.setup();
const O = sheets['הזמנות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-2026-0021', 'תאריך': new Date(), 'סטטוס': 'חדש', 'שם': 'דנה', 'אימייל': 'dana@gmail.com', 'מוצר': 'ספסל מרפסת', 'שפה': 'he', 'דף עבודה': 'בהכנה…' }),
  row({ 'מספר הזמנה': 'SH-2026-0022', 'תאריך': new Date(), 'סטטוס': 'שולם', 'שם': 'Tom', 'אימייל': 'tom@gmail.com', 'מוצר': 'Oak bed', 'שפה': 'en' }),
  row({ 'מספר הזמנה': 'SH-2026-0023', 'תאריך': new Date(), 'סטטוס': 'נמסר', 'שם': 'Old', 'אימייל': 'old@gmail.com', 'מוצר': 'שולחן' })
);
// 1. folders are opened for open orders (setup / after a new order), link written, closed order skipped
assert.strictEqual(ctx.ensureOrderPhotoFolders_(), 2);
assert.strictEqual(asked, '1Be64fVZ6gpJxpwxcryqWVsyI60v-IsxS', 'the owner folder');
assert.deepStrictEqual(root.folders.map(f => f.name), ['SH-2026-0021 · ספסל מרפסת · דנה', 'SH-2026-0022 · Oak bed · Tom']);
assert.ok(/drive\\.google\\.com\\/drive\\/folders\\/F\\d+/.test(O.rows[1][col('תמונות מהסדנה')]), 'link in the row');
assert.strictEqual(O.rows[3][col('תמונות מהסדנה')], '', 'closed order: no folder');
assert.strictEqual(ctx.ensureOrderPhotoFolders_(), 0, 'no duplicates on a second run');
// renamed folder is still found by the order number
root.folders[0].name = 'SH-2026-0021 הספסל של דנה';
// 2. 'בייצור' with an empty folder → no email
const edit = (r, v) => { O.rows[r - 1][col('סטטוס')] = v; ctx.onStatusEdit({ range: { getSheet: () => O, getColumn: () => col('סטטוס') + 1, getRow: () => r }, value: v }); };
edit(2, 'בייצור');
assert.strictEqual(sent.filter(m => /בעבודה/.test(m.subj)).length, 0, 'empty folder → no email');
// 3. photos uploaded (+ a PDF and a huge file that are skipped) → email with inline photos, folder link not shown as an image
root.folders[0].files.push(file('2.jpg', 'image/jpeg', 3), file('1.jpg', 'image/jpeg', 2), file('notes.pdf', 'application/pdf', 1), file('huge.jpg', 'image/jpeg', 30));
edit(2, 'בייצור');
const m = sent.filter(x => /בעבודה/.test(x.subj));
assert.strictEqual(m.length, 1, 'one email');
assert.strictEqual(m[0].to, 'dana@gmail.com');
assert.deepStrictEqual(Object.keys(m[0].opts.inlineImages || {}), ['photo1', 'photo2'], 'two photos attached inline');
assert.strictEqual(m[0].opts.inlineImages.photo1, 'blob:1.jpg', 'sorted by name');
assert.ok(m[0].html.includes('cid:photo1') && m[0].html.includes('cid:photo2'));
assert.ok(/הרהיט שלך עצמו/.test(m[0].html), 'says it is their own piece');
assert.ok(!/drive\\/folders/.test(m[0].html), 'folder link not used as an image');
assert.ok(O.rows[1][col('מייל ייצור נשלח')] instanceof Date);
edit(2, 'בייצור'); assert.strictEqual(sent.filter(x => /בעבודה/.test(x.subj)).length, 1, 'not sent twice automatically');
// 4. English order, folder photo + a pasted photo link → both, English text
root.folders[1].files.push(file('a.png', 'image/png', 1));
O.rows[2][col('תמונות מהסדנה')] += '\\nhttps://example.com/b.jpg';
edit(3, 'בייצור');
const e = sent.filter(x => /Your piece in the workshop/.test(x.subj))[0];
assert.ok(e && e.html.includes('cid:photo1') && e.html.includes('https://example.com/b.jpg') && /your own piece/.test(e.html), 'English email with both');
// menu: reports what happened
const alerts = []; ctx.SpreadsheetApp.getUi = () => ({ alert: (m) => alerts.push(String(m)), ButtonSet: {}, createMenu: () => ({}) });
ctx.photoFoldersNow(); assert.ok(alerts.length && /כבר יש תיקייה|נפתחו|אין הזמנות/.test(alerts.join(' ')), alerts.join(' | '));
// no access to the folder → clear message
ctx.DriveApp.getFolderById = () => { throw new Error('No item with the given ID could be found.'); };
alerts.length = 0; ctx.photoFoldersNow(); assert.ok(/אין גישה/.test(alerts.join(' ')) && /No item/.test(alerts.join(' ')), alerts.join(' | '));
// 5. no folder ID set → nothing breaks, no folders
vm.runInContext("CONFIG.ORDER_PHOTOS_FOLDER_ID = ''", ctx);
assert.strictEqual(ctx.ensureOrderPhotoFolders_(), 0);
console.log('gas_mock_test18: order photo folders OK');
`);
