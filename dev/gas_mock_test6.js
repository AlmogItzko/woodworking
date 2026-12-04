// Finish choice (up to 2 finishes, each with a price) + number of coats: product feed, trusted prices, totals, emails.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const mails = []; const _send = ctx.MailApp.sendEmail; ctx.MailApp.sendEmail = (to, sj, b, o) => { mails.push(sj + ' ' + ((o && o.htmlBody) || b)); };
const P = sheets['מוצרים'], O = sheets['הזמנות'];
const PH = vm.runInContext('PRODUCT_HEADERS', ctx), H = vm.runInContext('ORDER_HEADERS', ctx);
const pcol = h => PH.indexOf(h), col = h => H.indexOf(h);
assert.ok(O.rows[0].indexOf('שכבות גימור') >= 0 && O.rows[0].indexOf('תוספת גימור (₪)') >= 0, 'order columns added by setup');
const pr = P.rows[1];
pr[pcol('מחיר (₪)')] = 2400;
pr[pcol('גימור א')] = 'שמן חוץ שקוף'; pr[pcol('גימור א באנגלית')] = 'Clear outdoor oil'; pr[pcol('מחיר גימור א (₪)')] = '';
pr[pcol('גימור ב')] = 'שמן חוץ גוון'; pr[pcol('גימור ב באנגלית')] = 'Tinted outdoor oil'; pr[pcol('מחיר גימור ב (₪)')] = 150;
pr[pcol('מחיר שכבה שנייה (₪)')] = 120;
const feed = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products;
console.log('feed:', JSON.stringify(feed[0].finishes), feed[0].layer2Price);
assert.strictEqual(feed[0].finishes.length, 2); assert.strictEqual(feed[0].finishes[1].price, 150); assert.strictEqual(feed[0].finishes[1].key, 'b');
assert.strictEqual(feed[0].finishes[0].name, 'Clear outdoor oil'); assert.strictEqual(feed[0].layer2Price, 120);
const send = extra => { ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'Dana', phone: '0501234567', email: 'd@x.co', product: 'ספסל', product_id: 'balcony-bench', subtotal: '2400', language: 'he', delivery: 'delivery', shipping_zone: 'center', shipping_name: 'מרכז', shipping_price: '150' }, extra) }); return O.rows[O.rows.length - 1]; };
// 1. finish b + 2 coats; the site claims a wrong extra -> Sheet prices win, note added
let r = send({ finish: 'b', finish_name: 'שמן חוץ גוון', finish_price: '1', layers: '2', layer_price: '1', finish_extra: '2' });
console.log('1:', r[col('גימור')], r[col('שכבות גימור')], r[col('תוספת גימור (₪)')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('גימור')], 'שמן חוץ גוון'); assert.strictEqual(r[col('שכבות גימור')], 2); assert.strictEqual(r[col('תוספת גימור (₪)')], 270);
assert.ok(/תוספת גימור ₪2, בגיליון ₪270/.test(r[col('הערות פנימיות')]));
const n1 = O.rows.length;
O.rows[n1 - 1][col('סטטוס')] = 'אושר';
ctx.onStatusEdit({ range: O.getRange(n1, col('סטטוס') + 1), value: 'אושר' });
console.log('approved total:', O.rows[n1 - 1][col('סה"כ לתשלום (₪)')]);
assert.strictEqual(O.rows[n1 - 1][col('סה"כ לתשלום (₪)')], 2400 + 270 + 150);
assert.ok(mails.some(l => /שמן חוץ גוון · 2 שכבות/.test(l)), 'finish line in an email');
// 2. finish a, one coat -> included, extra 0
r = send({ finish: 'a', finish_name: 'שמן חוץ שקוף', layers: '1', finish_extra: '0' });
assert.strictEqual(r[col('גימור')], 'שמן חוץ שקוף'); assert.strictEqual(r[col('שכבות גימור')], 1); assert.strictEqual(r[col('תוספת גימור (₪)')], 0);
assert.ok(!/גימור/.test(r[col('הערות פנימיות')] || ''));
// 3. unknown key -> first finish, note
r = send({ finish: 'z', finish_name: 'משהו' });
console.log('3:', r[col('גימור')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('גימור')], 'שמן חוץ שקוף'); assert.ok(/לא נמצא/.test(r[col('הערות פנימיות')]));
// 4. English customer gets the English finish name
r = send({ finish: 'b', layers: '1', language: 'en', finish_extra: '150' });
assert.ok(mails.some(l => /Tinted outdoor oil/.test(l)), 'English finish name in the receipt');
// 4b. third finish (ג, key c) with its own price
pr[pcol('גימור ג')] = 'לכה שקופה'; pr[pcol('גימור ג באנגלית')] = 'Clear lacquer'; pr[pcol('מחיר גימור ג (₪)')] = 200;
const feed2 = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products;
assert.strictEqual(feed2[0].finishes.length, 3); assert.strictEqual(feed2[0].finishes[2].key, 'c'); assert.strictEqual(feed2[0].finishes[2].price, 200);
r = send({ finish: 'c', finish_name: 'לכה שקופה', layers: '2', finish_extra: '320' });
console.log('4b:', r[col('גימור')], r[col('תוספת גימור (₪)')]);
assert.strictEqual(r[col('גימור')], 'לכה שקופה'); assert.strictEqual(r[col('תוספת גימור (₪)')], 320);
pr[pcol('גימור ג')] = '';
// 5b. no finishes in the Sheet, customer picked a site default finish (price unknown) -> name kept, note to check
['גימור א', 'גימור ב'].forEach(h => pr[pcol(h)] = '');
r = send({ finish: 'semi', finish_name: 'צבע חצי שקוף', finish_price: '', layers: '1', finish_extra: '0' });
console.log('5b:', r[col('גימור')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('גימור')], 'צבע חצי שקוף'); assert.ok(/לבדוק/.test(r[col('הערות פנימיות')]));
// 5. product without finishes in the Sheet: no finish choice -> production finish kept, no extra
['גימור א', 'גימור ב'].forEach(h => pr[pcol(h)] = ''); pr[pcol('מחיר שכבה שנייה (₪)')] = '';
r = send({});
assert.strictEqual(r[col('תוספת גימור (₪)')], ''); assert.strictEqual(r[col('שכבות גימור')], '');
// 6. customer asks for 2 coats but no second-coat price in the Sheet -> site price + note
r = send({ layers: '2', layer_price: '90', finish_extra: '90' });
console.log('6:', r[col('תוספת גימור (₪)')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('תוספת גימור (₪)')], 90); assert.ok(/2 שכבות גימור/.test(r[col('הערות פנימיות')]));
// totals helper and summary include the finish extra
const t = ctx.computeTotal(1000, '10%', 100, 200, 150);
assert.strictEqual(t.total, 1000 - 100 + 200 + 150 + 100);
const s = ctx.summarizeOrders([O.rows[1].map((v, i) => i === col('סה"כ לתשלום (₪)') ? '' : (i === col('סטטוס') ? 'חדש' : v))]);
console.log('summary open:', s.open); assert.strictEqual(s.open, 2400 + 150 + 270);
console.log('ALL FINISH TESTS PASSED');
`);
