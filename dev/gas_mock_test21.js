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
assert.strictEqual(H[H.length - 1], 'כמות', 'new column at the end');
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
// 3. from stock × 2 → note
pr[pcol('מוכן במלאי')] = 'כן'; ctx.clearProductsCache_();
r = send({ quantity: '2', stock: 'stock' });
assert.ok(/2 יחידות מהמלאי/.test(r[col('הערות פנימיות')]), r[col('הערות פנימיות')]);
// 4. helpers
assert.strictEqual(ctx.withQty_('ספסל', 1), 'ספסל'); assert.strictEqual(ctx.withQty_('ספסל', 2), 'ספסל × 2'); assert.strictEqual(ctx.withQty_('ספסל', ''), 'ספסל');
console.log('gas_mock_test21: quantity OK');
`);
