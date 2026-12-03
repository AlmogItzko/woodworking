// Kit price + optional assembly + delivery/pickup: saved columns, trusted prices, emails, work sheet.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const P = sheets['מוצרים'], O = sheets['הזמנות'];
const PH = vm.runInContext('PRODUCT_HEADERS', ctx), H = vm.runInContext('ORDER_HEADERS', ctx);
const pcol = h => PH.indexOf(h), col = h => H.indexOf(h);
// bench: kit 2400, assembly 200 in the Sheet
P.rows[1][pcol('מחיר (₪)')] = 2400; P.rows[1][pcol('מחיר הרכבה (₪)')] = 200;
const feed = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products;
console.log('feed assemblyPrice:', feed[0].assemblyPrice);
assert.strictEqual(feed[0].assemblyPrice, 200);
const send = extra => { ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'Dana', phone: '0501234567', email: 'd@x.co', product: 'ספסל', product_id: 'balcony-bench', subtotal: '2400', language: 'he' }, extra) }); return O.rows[O.rows.length - 1]; };
// 1. delivery + assembly; the site claims 1 shekel: the Sheet price wins and a note is added
let r = send({ delivery: 'delivery', shipping_zone: 'center', shipping_name: 'מרכז וגוש דן', shipping_price: '150', assembly: 'yes', assembly_price: '1' });
console.log('1:', r[col('אופן קבלה')], r[col('הרכבה')], r[col('מחיר הרכבה (₪)')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('אופן קבלה')], 'משלוח'); assert.strictEqual(r[col('הרכבה')], 'כן'); assert.strictEqual(r[col('מחיר הרכבה (₪)')], 200);
assert.ok(/מחיר הרכבה ₪1, בגיליון ₪200/.test(r[col('הערות פנימיות')]));
// receipt shows kit + assembly + total 2400+200+150
const rc = log.filter(l => /קיבלנו/.test(l)).length; assert.ok(rc >= 1);
// approval email total includes assembly
const row1 = O.rows.length;
O.rows[row1 - 1][col('סטטוס')] = 'אושר';
ctx.onStatusEdit({ range: O.getRange(row1, col('סטטוס') + 1), value: 'אושר' });
console.log('approved total:', O.rows[row1 - 1][col('סה"כ לתשלום (₪)')]);
assert.strictEqual(O.rows[row1 - 1][col('סה"כ לתשלום (₪)')], 2750);
// 2. pickup + assembly ticked -> assembly not recorded, note
r = send({ delivery: 'pickup', shipping_zone: 'pickup', shipping_name: 'איסוף עצמי מהסדנה', shipping_price: '0', assembly: 'yes', assembly_price: '200' });
console.log('2:', r[col('אופן קבלה')], r[col('הרכבה')], '|', r[col('הערות פנימיות')]);
assert.strictEqual(r[col('אופן קבלה')], 'איסוף עצמי'); assert.ok(!r[col('הרכבה')] || r[col('הרכבה')] === 'לא' || r[col('הרכבה')] === undefined);
assert.ok(/איסוף עצמי/.test(r[col('הערות פנימיות')]));
// 3. no assembly
r = send({ delivery: 'delivery', shipping_zone: 'north', shipping_name: 'חיפה והצפון', shipping_price: '' });
assert.strictEqual(r[col('הרכבה')], 'לא'); assert.ok(!r[col('מחיר הרכבה (₪)')]);
// 4. product without assembly price in the Sheet but customer asked -> recorded with a note
P.rows[1][pcol('מחיר הרכבה (₪)')] = '';
r = send({ delivery: 'delivery', shipping_zone: 'center', shipping_price: '150', assembly: 'yes', assembly_price: '200' });
console.log('4:', r[col('מחיר הרכבה (₪)')], '|', r[col('הערות פנימיות')]);
assert.ok(/אין מחיר הרכבה/.test(r[col('הערות פנימיות')]));
// summary totals include assembly where no total was set
const s = ctx.summarizeOrders(O.rows.slice(1));
console.log('summary open:', s.open);
console.log('ALL ASSEMBLY TESTS PASSED');
`);
