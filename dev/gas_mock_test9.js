// Order status lookup (status.html) + "בייצור" email with workshop photos (Apps Script, mocked).
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.Session.getScriptTimeZone = () => 'Asia/Jerusalem';
ctx.Utilities.formatDate = (d, tz, f) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
let active = 2;
ctx.SpreadsheetApp.getActiveSheet = () => sheets['הזמנות'];
sheets['__'] = null;
const sent = []; const send0 = ctx.MailApp.sendEmail; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push([to, subj, (opts || {}).htmlBody || body]); return send0(to, subj, body, opts); };
ctx.setup();
const O = sheets['הזמנות'];
const H = vm.runInContext('ORDER_HEADERS', ctx);
assert.ok(H.includes('תמונות מהסדנה') && H.includes('מייל ייצור נשלח'), 'new columns at the end');
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
O.rows.push(
  row({ 'מספר הזמנה': 'SH-2026-0007', 'תאריך': new Date(2026, 10, 3, 9), 'סטטוס': 'ממתין לתשלום', 'שם': 'דנה', 'טלפון': "'054-123 4567", 'אימייל': 'dana@example.com', 'מוצר': 'ספסל מרפסת', 'שפה': 'he', 'תאריך אספקה': new Date(2026, 11, 20), 'אופן קבלה': 'משלוח' }),
  row({ 'מספר הזמנה': 'SH-2026-0008', 'תאריך': new Date(2026, 10, 4), 'סטטוס': 'נסגר', 'שם': 'Tom', 'טלפון': '+972 52 765 4321', 'אימייל': 'tom@example.com', 'מוצר': 'Oak bed', 'שפה': 'en', 'אופן קבלה': 'איסוף עצמי' })
);
const G = (id, phone) => JSON.parse(ctx.doGet({ parameter: { action: 'status', id, phone } }).s);
let r = G('sh-2026-0007', '0541234567');
assert.strictEqual(r.ok, true); assert.strictEqual(r.status, 'אושר', 'ממתין לתשלום shows as the approved step');
assert.strictEqual(r.due, '2026-12-20'); assert.strictEqual(r.date, '2026-11-03'); assert.strictEqual(r.pickup, false);
assert.ok(!JSON.stringify(r).includes('דנה') && !JSON.stringify(r).includes('dana@'), 'no personal details');
assert.strictEqual(G('2026-0007', '+972-54-1234567').ok, true, 'short id + international phone');
assert.strictEqual(G('SH-2026-0007', '0549999999').reason, 'notfound', 'wrong phone = not found');
assert.strictEqual(G('SH-2026-0099', '0541234567').reason, 'notfound');
assert.strictEqual(G('', '').reason, 'missing');
r = G('SH-2026-0008', '052-7654321'); assert.strictEqual(r.status, 'נמסר'); assert.strictEqual(r.pickup, true);
// delivery date typed as text by the owner (dd/MM/yyyy) still shows on the status page
O.rows[1][H.indexOf('תאריך אספקה')] = '24/12/2026';
r = G('SH-2026-0007', '0541234567'); assert.strictEqual(r.due, '2026-12-24', 'text delivery date');
O.rows[1][H.indexOf('תאריך אספקה')] = new Date(2026, 11, 20);
// "בייצור" without photos: no email, toast for the owner
const mails = () => sent.map(x => ['MAIL'].concat(x));
let before = mails().length;
const PH = H.indexOf('תמונות מהסדנה') + 1, SENT = H.indexOf('מייל ייצור נשלח') + 1;
const edit = (r, v) => { O.rows[r - 1][H.indexOf('סטטוס')] = v; ctx.onStatusEdit({ range: { getSheet: () => O, getColumn: () => H.indexOf('סטטוס') + 1, getRow: () => r }, value: v }); };
edit(2, 'בייצור');
assert.strictEqual(mails().length, before, 'no photos → no email');
// with photos (a Drive link + a direct link): one email, photos as images, marked as sent, not sent twice
O.rows[1][PH - 1] = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view?usp=sharing\\nhttps://example.com/p2.jpg';
edit(2, 'בייצור');
let m = mails().slice(before);
assert.strictEqual(m.length, 1, 'one email');
assert.strictEqual(m[0][1], 'dana@example.com'); assert.ok(/הרהיט שלך בעבודה/.test(m[0][2]), m[0][2]);
const html = JSON.stringify(m[0]);
assert.ok(html.includes('drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOp') && html.includes('https://example.com/p2.jpg'), 'both photos');
assert.ok(html.includes('status.html#SH-2026-0007'), 'status link');
assert.ok(O.rows[1][SENT - 1] instanceof Date, 'marked as sent');
edit(2, 'בייצור'); assert.strictEqual(mails().length, before + 1, 'not sent twice automatically');
// menu: resend on purpose
ctx.SpreadsheetApp.getActiveSheet = () => ({ getName: () => 'הזמנות', getActiveRange: () => ({ getRow: () => 2 }) });
ctx.productionUpdateForSelectedRow(); assert.strictEqual(mails().length, before + 2, 'menu sends again');
// English order
O.rows[2][PH - 1] = 'https://example.com/a.jpg'; edit(3, 'בייצור');
m = mails().slice(-1)[0]; assert.ok(/Your piece in the workshop/.test(m[2]) && JSON.stringify(m).includes('/en/status.html'), 'English email');
console.log('gas_mock_test9: order status + workshop photos OK');
`);
