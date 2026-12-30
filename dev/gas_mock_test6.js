// Finish choice (up to 2 finishes, each with a price) + number of coats: product feed, trusted prices, totals, emails.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
Sheet.prototype.deleteColumn = function (c) { this.rows.forEach(r => r.splice(c - 1, 1)); return this; };
const mails = []; const _send = ctx.MailApp.sendEmail; ctx.MailApp.sendEmail = (to, sj, b, o) => { mails.push(sj + ' ' + ((o && o.htmlBody) || b)); };
const P = sheets['מוצרים'], O = sheets['הזמנות'];
const PH = vm.runInContext('PRODUCT_HEADERS', ctx), H = vm.runInContext('ORDER_HEADERS', ctx);
const pcol = h => PH.indexOf(h), col = h => H.indexOf(h);
assert.ok(PH.indexOf('גימורים') >= 0 && PH.indexOf('מחיר לשכבה (₪)') >= 0 && PH.indexOf('גימור ב') < 0 && PH.indexOf('מחיר שכבה שנייה (₪)') < 0, 'new finish columns');
// 0. migration: a Sheet still in the old layout (גימור א/ב/ג + prices + second coat) → one list + price per coat, old columns removed, other data kept
const OLD = PH.slice(0, pcol('גימורים')).concat(['גימור א', 'גימור א באנגלית', 'מחיר גימור א (₪)', 'גימור ב', 'גימור ב באנגלית', 'מחיר גימור ב (₪)', 'מחיר שכבה שנייה (₪)', 'גימור ג', 'גימור ג באנגלית', 'מחיר גימור ג (₪)'], PH.slice(pcol('מחיר לשכבה (₪)') + 1));
const oldRow = OLD.map(() => ''); oldRow[0] = 'balcony-bench'; oldRow[1] = 'ספסל'; oldRow[OLD.indexOf('גימור א')] = 'שמן שקוף'; oldRow[OLD.indexOf('גימור א באנגלית')] = 'Clear oil';
oldRow[OLD.indexOf('גימור ב')] = 'שמן גוון'; oldRow[OLD.indexOf('גימור ג')] = 'לכה'; oldRow[OLD.indexOf('גימור ג באנגלית')] = 'Lacquer'; oldRow[OLD.indexOf('מחיר שכבה שנייה (₪)')] = 120;
oldRow[OLD.indexOf('מחיר לפני הנחה (₪)')] = 3000;
const keep = P.rows; P.rows = [OLD.slice(), oldRow];
ctx.setup();
console.log('migrated:', JSON.stringify(P.rows[0].slice(pcol('גימורים'))), JSON.stringify(P.rows[1].slice(pcol('גימורים'))));
assert.deepStrictEqual(P.rows[0].slice(0, PH.length), PH, 'headers = new layout');
assert.strictEqual(P.rows[1][pcol('גימורים')], 'שמן שקוף, שמן גוון, לכה');
assert.strictEqual(P.rows[1][pcol('גימורים באנגלית')], 'Clear oil, שמן גוון, Lacquer');
assert.strictEqual(String(P.rows[1][pcol('מחיר לשכבה (₪)')]), '120');
assert.strictEqual(P.rows[1][pcol('מחיר לפני הנחה (₪)')], 3000, 'deal column moved with its data');
ctx.setup(); assert.strictEqual(P.rows[1][pcol('גימורים')], 'שמן שקוף, שמן גוון, לכה', 'second setup changes nothing');
P.rows = keep; ctx.clearProductsCache_();
const pr = P.rows[1];
pr[pcol('מחיר (₪)')] = 2400;
pr[pcol('גימורים')] = 'צבע אטום, צבע חצי שקוף;לכה שקופה'; pr[pcol('גימורים באנגלית')] = 'Solid colour, Semi-transparent stain, Clear lacquer'; pr[pcol('מחיר לשכבה (₪)')] = 150;
const feed = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products;
console.log('feed:', JSON.stringify(feed[0].finishes), feed[0].layer2Price, feed[0].perCoat);
assert.strictEqual(feed[0].finishes.length, 3); assert.strictEqual(feed[0].finishes[2].key, 'f3'); assert.strictEqual(feed[0].finishes[2].name_he, 'לכה שקופה');
assert.strictEqual(feed[0].finishes[1].name, 'Semi-transparent stain'); assert.ok(feed[0].finishes.every(f => f.price === 150));
assert.strictEqual(feed[0].layer2Price, 150); assert.strictEqual(feed[0].perCoat, true);
const send = extra => { ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'Dana', phone: '0501234567', email: 'd@x.co', product: 'ספסל', product_id: 'balcony-bench', subtotal: '2400', language: 'he', delivery: 'delivery', shipping_zone: 'center', shipping_name: 'מרכז', shipping_price: '150' }, extra) }); return O.rows[O.rows.length - 1]; };
// 1. 2 coats of the same finish = twice the price per coat; the site claims a wrong extra -> Sheet prices win, note added
let r = send({ finish: 'f3', finish_name: 'לכה שקופה', finish_price: '1', layers: '2', layer_price: '1', finish_extra: '2' });
console.log('1:', r[col('גימור')], r[col('שכבות גימור')], r[col('תוספת גימור (₪)')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('גימור')], 'לכה שקופה'); assert.strictEqual(r[col('שכבות גימור')], 2); assert.strictEqual(r[col('תוספת גימור (₪)')], 300);
assert.ok(/תוספת גימור ₪2, בגיליון ₪300/.test(r[col('הערות פנימיות')]));
const n1 = O.rows.length;
O.rows[n1 - 1][col('סטטוס')] = 'אושר';
ctx.onStatusEdit({ range: O.getRange(n1, col('סטטוס') + 1), value: 'אושר' });
assert.strictEqual(O.rows[n1 - 1][col('סה"כ לתשלום (₪)')], 2400 + 300 + 150);
assert.ok(mails.some(l => /לכה שקופה · 2 שכבות/.test(l)), 'finish line in an email');
// 2. one coat = price per coat
r = send({ finish: 'f1', finish_name: 'צבע אטום', layers: '1', finish_extra: '150' });
assert.strictEqual(r[col('גימור')], 'צבע אטום'); assert.strictEqual(r[col('שכבות גימור')], 1); assert.strictEqual(r[col('תוספת גימור (₪)')], 150);
assert.ok(!/גימור/.test(r[col('הערות פנימיות')] || ''));
// 3. unknown key -> first finish, note
r = send({ finish: 'z', finish_name: 'משהו' });
assert.strictEqual(r[col('גימור')], 'צבע אטום'); assert.ok(/לא נמצא/.test(r[col('הערות פנימיות')]));
// 4. English customer gets the English finish name
r = send({ finish: 'f2', layers: '1', language: 'en', finish_extra: '150' });
assert.ok(mails.some(l => /Semi-transparent stain/.test(l)), 'English finish name in the receipt');
// 4a. colour from the colour chart: saved after the finish name, shown in the emails; English name + colour for English orders;
//     work plan still finds the finish (coverage); a long / multi-line / formula-like colour is cleaned
mails.length = 0;
r = send({ finish: 'f1', layers: '1', finish_extra: '150', finish_color: '  RAL 7016\\nאפור  ' });
assert.strictEqual(r[col('גימור')], 'צבע אטום · גוון: RAL 7016 אפור', r[col('גימור')]);
assert.strictEqual(r[col('תוספת גימור (₪)')], 150, 'price unchanged by the colour');
assert.ok(mails.some(l => /צבע אטום · גוון: RAL 7016 אפור/.test(l)), 'colour in the emails');
assert.strictEqual(vm.runInContext('FINISH_COVERAGE', ctx).filter(x => x[0].test(r[col('גימור')]))[0][2], 'צבע אטום', 'work plan: still a solid colour');
mails.length = 0;
r = send({ finish: 'f2', layers: '1', language: 'en', finish_extra: '150', finish_color: 'Tambour 1234' });
assert.ok(mails.some(l => /Semi-transparent stain · colour: Tambour 1234/.test(l)), 'English receipt: English finish + colour');
r = send({ finish: 'f3', layers: '1', finish_extra: '150', finish_color: '' });
assert.strictEqual(r[col('גימור')], 'לכה שקופה', 'no colour → finish name only');
r = send({ finish: 'f1', layers: '1', finish_extra: '150', finish_color: 'x'.repeat(200) });
assert.strictEqual(r[col('גימור')].length, 'צבע אטום · גוון: '.length + 60, 'colour cut at 60 characters');
r = send({ finish: 'f1', layers: '1', finish_extra: '150', finish_color: '=HYPERLINK("x")' });
assert.ok(!/^=/.test(r[col('גימור')]), 'never a formula');
// 4b. price per coat 0 = included
pr[pcol('מחיר לשכבה (₪)')] = 0; ctx.clearProductsCache_();
r = send({ finish: 'f2', layers: '2', finish_extra: '0' });
assert.strictEqual(r[col('תוספת גימור (₪)')], 0); assert.ok(!/גימור/.test(r[col('הערות פנימיות')] || ''));
// 4c. price per coat empty = confirmed with the customer: site price kept + note
pr[pcol('מחיר לשכבה (₪)')] = ''; ctx.clearProductsCache_();
assert.strictEqual(JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products[0].layer2Price, null);
r = send({ finish: 'f1', layers: '1', finish_price: '', finish_extra: '0' });
console.log('4c:', r[col('תוספת גימור (₪)')], '|', r[col('הערות פנימיות')]);
assert.ok(/מחיר לשכבה/.test(r[col('הערות פנימיות')]));
// 5b. no finishes in the Sheet, customer picked a site default finish (price unknown) -> name kept, note to check
pr[pcol('גימורים')] = ''; ctx.clearProductsCache_();
r = send({ finish: 'semi', finish_name: 'צבע חצי שקוף', finish_price: '', layers: '1', finish_extra: '0' });
assert.strictEqual(r[col('גימור')], 'צבע חצי שקוף'); assert.ok(/לבדוק/.test(r[col('הערות פנימיות')]));
// 5. product without finishes in the Sheet: no finish choice -> production finish kept, no extra
r = send({});
assert.strictEqual(r[col('תוספת גימור (₪)')], ''); assert.strictEqual(r[col('שכבות גימור')], '');
// 6. customer asks for 2 coats but no price per coat in the Sheet -> site price + note
r = send({ layers: '2', layer_price: '90', finish_extra: '90' });
assert.strictEqual(r[col('תוספת גימור (₪)')], '', 'no layer price in the Sheet → manual'); assert.ok(/2 שכבות גימור/.test(r[col('הערות פנימיות')]) && /לתמחר ידנית/.test(r[col('הערות פנימיות')]));
// totals helper and summary include the finish extra
const t = ctx.computeTotal(1000, '10%', 100, 200, 150);
assert.strictEqual(t.total, 1000 - 100 + 200 + 150 + 100);
const s = ctx.summarizeOrders([O.rows[1].map((v, i) => i === col('סה"כ לתשלום (₪)') ? '' : (i === col('סטטוס') ? 'חדש' : v))]);
console.log('summary open:', s.open); assert.strictEqual(s.open, 2400 + 150 + 300);
// removed columns 'גימור' + 'ימי עבודה משוערים' in an old Sheet: setup deletes them, the other data moves left
{ const OLD2 = PH.slice(0, pcol('עץ') + 1).concat(['גימור', 'ימי עבודה משוערים'], PH.slice(pcol('עץ') + 1));
  const row = OLD2.map(() => ''); row[0] = 'x-1'; row[1] = 'שם'; row[OLD2.indexOf('גימור')] = 'שמן'; row[OLD2.indexOf('ימי עבודה משוערים')] = 4; row[OLD2.indexOf('מחיר (₪)')] = 999; row[OLD2.indexOf('גימורים')] = 'לכה';
  P.rows = [OLD2, row]; ctx.setup();
  assert.deepStrictEqual(P.rows[0].slice(0, PH.length), PH, 'headers after removing columns');
  assert.strictEqual(P.rows[1][pcol('מחיר (₪)')], 999); assert.strictEqual(P.rows[1][pcol('גימורים')], 'לכה'); assert.ok(P.rows[1].indexOf('שמן') < 0 && P.rows[1].indexOf(4) < 0); }
console.log('ALL FINISH TESTS PASSED');
`);
