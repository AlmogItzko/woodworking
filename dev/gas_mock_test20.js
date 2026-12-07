// Payment in customer emails: 'קישור לתשלום' link → button; plain text (e.g. Bit + phone) → 'לתשלום:' line with the amount;
// empty → the default from הגדרות 'אמצעי תשלום ברירת מחדל'; nothing at all → the usual note. Confirmation email + payment reminder.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
ctx.setup();
const O = sheets['הזמנות'], S = sheets['הגדרות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h);
assert.ok(S.rows.some(r => r[0] === 'אמצעי תשלום ברירת מחדל'), 'new settings row');
const setDefault = v => { S.rows.forEach(r => { if (r[0] === 'אמצעי תשלום ברירת מחדל') r[1] = v; }); };
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
let n = 0;
const order = pay => { n++; O.rows.push(row({ 'מספר הזמנה': 'SH-2026-01' + n, 'תאריך': new Date(), 'סטטוס': 'חדש', 'שם': 'דנה', 'אימייל': 'dana@gmail.com', 'מוצר': 'ספסל', 'שפה': 'he', 'מחיר (₪)': 2400, 'דמי משלוח (₪)': 49, 'קישור לתשלום': pay, 'אופן קבלה': 'משלוח' })); return O.rows.length; };
const approve = r => { sent.length = 0; O.rows[r - 1][col('סטטוס')] = 'אושר'; ctx.onStatusEdit({ range: O.getRange(r, col('סטטוס') + 1), value: 'אושר' }); return sent.filter(m => m.to === 'dana@gmail.com')[0]; };
// 1. link → button
let m = approve(order('https://pay.example/abc'));
assert.ok(m && m.html.includes('href="https://pay.example/abc"') && m.html.includes('לתשלום מאובטח'), 'link → button');
// 2. text in the row → line with the amount, no broken button
m = approve(order('בביט למספר 054-5410844'));
assert.ok(m.html.includes('לתשלום:') && m.html.includes('בביט למספר 054-5410844') && m.html.includes('₪2,449'), m.html);
assert.ok(!/href="בביט/.test(m.html), 'no broken link');
// 3. empty row + default text in הגדרות
setDefault('בביט או פייבוקס למספר 054-5410844');
m = approve(order(''));
assert.ok(m.html.includes('בביט או פייבוקס למספר 054-5410844') && m.html.includes('₪2,449'), 'default from settings');
// 4. empty row + default link in הגדרות → button with that link
setDefault('https://pay.example/open');
m = approve(order(''));
assert.ok(m.html.includes('href="https://pay.example/open"'), 'default link');
// 5. nothing anywhere → usual note
setDefault('');
m = approve(order(''));
assert.ok(!m.html.includes('לתשלום:') && !m.html.includes('href="https://pay'), 'usual note');
// 6. payment reminder uses the same rule
setDefault('בביט למספר 054-5410844');
const r = order(''); approve(r); sent.length = 0;
ctx.paymentReminder_(r, true);
const rem = sent.filter(x => x.to === 'dana@gmail.com')[0];
assert.ok(rem && rem.html.includes('בביט למספר 054-5410844') && rem.html.includes('₪2,449'), 'reminder: default text + amount');
console.log('gas_mock_test20: payment line in emails OK');
`);
