// Quantity: 'כמות' column; price, assembly and finish in the row are for all items (per item × qty); delivery once;
// coupon minimum uses the full price; emails show '× qty'; bad values → 1, above CONFIG.MAX_QUANTITY → max; 'from stock' × 2 → note.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const mails = []; ctx.MailApp.sendEmail = (to, sj, b, o) => { mails.push({ to, sj, html: (o && o.htmlBody) || b }); };
ctx.setup();
const P = sheets['מוצרים'], O = sheets['הזמנות'];
const PH = vm.runInContext('PRODUCT_HEADERS', ctx), H = vm.runInContext('ORDER_HEADERS', ctx);
const pcol = h => PH.indexOf(h), col = h => H.indexOf(h);
assert.strictEqual(H[H.indexOf('מחיר (₪)') + 1], 'כמות', 'כמות right after the price');
assert.strictEqual(H[H.length - 1], 'תאריך אספקה', 'תאריך אספקה at the end (swapped with כמות)');
// existing Sheets: setup moves the columns with their data (a) layout before כמות existed, (b) כמות at the end
{
  const old = H.filter(h => h !== 'כמות'); old.splice(old.indexOf('תאריך אספקה'), 1); old.splice(H.indexOf('כמות'), 0, 'תאריך אספקה');
  const mk = hdr => hdr.map(h => h === 'מספר הזמנה' ? 'SH-9' : h === 'תאריך אספקה' ? 'DUE' : h === 'דף עבודה' ? 'WP' : h === 'כמות' ? 2 : h === 'מחיר (₪)' ? 500 : '');
  for (const hdr of [old, old.concat(['כמות'])]) {
    const keep = O.rows; O.rows = [hdr.slice(), mk(hdr)];
    ctx.setup();
    assert.deepStrictEqual(O.rows[0].slice(0, H.length), H, 'headers in the new order');
    const v = h => O.rows[1][H.indexOf(h)];
    assert.strictEqual(v('תאריך אספקה'), 'DUE'); assert.strictEqual(v('דף עבודה'), 'WP'); assert.strictEqual(v('מחיר (₪)'), 500);
    assert.strictEqual(v('כמות'), hdr.includes('כמות') ? 2 : '', 'quantity moved with its data (or empty when new)');
    ctx.setup(); assert.deepStrictEqual(O.rows[0].slice(0, H.length), H, 'second setup changes nothing');
    O.rows = keep;
  }
}
const pr = P.rows[1];
pr[pcol('מחיר (₪)')] = 1200; pr[pcol('מחיר הרכבה (₪)')] = 200; pr[pcol('גימורים')] = 'לכה שקופה'; pr[pcol('מחיר לשכבה (₪)')] = 100;
ctx.clearProductsCache_();
const send = extra => { mails.length = 0; ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'Dana', phone: '0501234567', email: 'dana@gmail.com', product: 'ספסל', product_id: 'balcony-bench', subtotal: '1200', language: 'he', delivery: 'delivery', shipping_zone: 'center', shipping_name: 'מרכז', shipping_price: '49', finish: 'f1', layers: '1', assembly: 'yes', assembly_price: '200' }, extra) }); return O.rows[O.rows.length - 1]; };
// 1. three items
let r = send({ quantity: '3' });
assert.strictEqual(r[col('כמות')], 3);
assert.strictEqual(r[col('מחיר (₪)')], 3600, 'price × 3');
assert.strictEqual(r[col('מחיר הרכבה (₪)')], 600, 'assembly × 3');
assert.strictEqual(r[col('תוספת גימור (₪)')], 300, 'finish × 3');
assert.strictEqual(r[col('דמי משלוח (₪)')], 49, 'delivery once');
assert.ok(!/באתר הוצג מחיר/.test(r[col('הערות פנימיות')] || ''), 'unit price check still matches');
assert.ok(mails.some(m => /ספסל × 3/.test(m.sj)), 'owner email subject shows × 3');
const receipt = mails.filter(m => m.to === 'dana@gmail.com')[0];
assert.ok(receipt && /ספסל × 3/.test(receipt.html) && /3 יחידות/.test(receipt.html), 'receipt shows the quantity');
// approve → total = 3600 + 600 + 300 + 49
const n = O.rows.length; O.rows[n - 1][col('סטטוס')] = 'אושר';
ctx.onStatusEdit({ range: O.getRange(n, col('סטטוס') + 1), value: 'אושר' });
assert.strictEqual(O.rows[n - 1][col('סה"כ לתשלום (₪)')], 3600 + 600 + 300 + 49);
// 2. missing / bad / too many
assert.strictEqual(send({})[col('כמות')], 1);
assert.strictEqual(send({ quantity: 'abc' })[col('כמות')], 1);
r = send({ quantity: '99' });
assert.strictEqual(r[col('כמות')], 10, 'capped at MAX_QUANTITY'); assert.strictEqual(r[col('מחיר (₪)')], 12000);
// decimals and signs are not read as bigger numbers ('2.0' was 20 → 10 items)
for (const [v, want] of [['2.0', 2], ['2,0', 2], ['1.5', 1], [' 3 ', 3], ['-2', 1], ['0', 1], ['+4', 4], [4, 4], ['10', 10], ['11', 10]])
  assert.strictEqual(ctx.orderQty_(v), want, 'orderQty_(' + JSON.stringify(v) + ')');
// 3. from stock × 2 → note
pr[pcol('מוכן במלאי')] = 'כן'; ctx.clearProductsCache_();
r = send({ quantity: '2', stock: 'stock' });
assert.ok(/2 יחידות מהמלאי/.test(r[col('הערות פנימיות')]), r[col('הערות פנימיות')]);
// morning email shows the quantity ('ספסל × 3'), quantity 1 / empty shows only the name
{
  const rowOf = q => { const x = H.map(() => ''); x[col('מספר הזמנה')] = 'SH-Q' + q; x[col('שם')] = 'Dana'; x[col('מוצר')] = 'ספסל'; x[col('סטטוס')] = 'חדש'; x[col('תאריך')] = new Date(); x[col('כמות')] = q; return x; };
  const m = ctx.morningSummary([rowOf(3), rowOf(1), rowOf('')], new Date(), 0, '', []);
  assert.ok(/ספסל × 3/.test(m.html), 'morning email: × 3');
  assert.strictEqual((m.html.match(/ספסל × /g) || []).length, 1, 'morning email: no × for 1 / empty');
}
// 'Where is my order?' page shows the quantity too
{
  const rq = send({ quantity: '3' }), st = ctx.orderStatus(rq[col('מספר הזמנה')], '050-1234567');
  assert.ok(st.ok && st.product === 'ספסל × 3', 'status page product: ' + JSON.stringify(st.product));
  const r1 = send({}), s1 = ctx.orderStatus(r1[col('מספר הזמנה')], '0501234567');
  assert.strictEqual(s1.product, 'ספסל', 'quantity 1: name only');
}
// 4. helpers
assert.strictEqual(ctx.withQty_('ספסל', 1), 'ספסל'); assert.strictEqual(ctx.withQty_('ספסל', 2), 'ספסל × 2'); assert.strictEqual(ctx.withQty_('ספסל', ''), 'ספסל');
// repair: quantity shown as a date (1 → 31/12/1899) and a real delivery date that fell into כמות
{
  const n = O.rows.length; const iq = col('כמות'), id = col('תאריך אספקה');
  O.rows.push(H.map(() => ''), H.map(() => ''));
  O.rows[n][0] = 'SH-R1'; O.rows[n][iq] = new Date(Date.UTC(1899, 11, 31, 22)); // serial 2 shown as a date
  O.rows[n + 1][0] = 'SH-R2'; O.rows[n + 1][iq] = new Date(2026, 11, 20); O.rows[n + 1][id] = '';
  assert.strictEqual(ctx.fixQtyColumn_(O), 2);
  assert.strictEqual(O.rows[n][iq], 2, 'date-looking number back to 2');
  assert.strictEqual(O.rows[n + 1][iq], 1); assert.ok(O.rows[n + 1][id] instanceof Date && O.rows[n + 1][id].getDate() === 20, 'real date moved to תאריך אספקה');
}
// self-heal: new code pasted, setup not run (old layout) → the next order arranges the columns first
{
  const old = H.filter(h => h !== 'כמות'); old.splice(old.indexOf('תאריך אספקה'), 1); old.splice(H.indexOf('כמות'), 0, 'תאריך אספקה'); old.push('כמות');
  const keep = O.rows; O.rows = [old.slice()];
  const r2 = send({ quantity: '2' });
  assert.deepStrictEqual(O.rows[0].slice(0, H.length), H, 'columns arranged before writing');
  assert.strictEqual(r2[col('כמות')], 2, 'quantity in the right column');
  O.rows = keep;
}
console.log('gas_mock_test21: quantity OK');
`);
