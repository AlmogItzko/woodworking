// Extends the first mock test: coupons, shipping, approval email, cancel release.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const C = sheets['קופונים'];
assert.ok(C && C.rows.length === 4, 'coupon examples created');
// activate WELCOME10 and BALCONY200, set BALCONY200 max to 1
C.rows[1][1] = 'כן'; C.rows[2][1] = 'כן'; C.rows[2][6] = 1;
const get = q => JSON.parse(ctx.doGet({ parameter: Object.assign({ action: 'coupon' }, q) }).s);
console.log('check WELCOME10:', JSON.stringify(get({ code: 'welcome10', product: 'oak-bed', room: 'bedroom' })));
console.log('check FREESHIP (inactive):', JSON.stringify(get({ code: 'FREESHIP' })));
console.log('check NOPE:', JSON.stringify(get({ code: 'NOPE' })));
console.log('BALCONY200 on bedroom:', JSON.stringify(get({ code: 'BALCONY200', product: 'oak-bed', room: 'bedroom' })));
console.log('BALCONY200 subtotal 900:', JSON.stringify(get({ code: 'BALCONY200', product: 'balcony-bench', room: 'outdoor', subtotal: '900' })));
// expired
C.rows[1][5] = new Date(2020, 0, 1);
console.log('expired WELCOME10:', JSON.stringify(get({ code: 'WELCOME10' })));
C.rows[1][5] = new Date(2099, 0, 1);
// order using BALCONY200 (max 1)
let r = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'Dana', phone: '0501234567', email: 'dana@x.co', product: 'ספסל מרפסת עם אחסון', product_id: 'balcony-bench', room: 'outdoor', subtotal: '2400', coupon: 'balcony200', shipping_zone: 'center', shipping_name: 'מרכז וגוש דן · מחיר יאושר מולכם', shipping_price: '', language: 'he' } }).s);
assert.ok(r.ok);
const O = sheets['הזמנות'], H = O.rows[0];
const col = n => H.indexOf(n);
const row1 = O.rows[1];
console.log('order row: coupon=', row1[col('קופון')], '| discount=', row1[col('הנחה')], '| zone=', row1[col('אזור משלוח')], '| used now=', C.rows[2][7]);
assert.strictEqual(C.rows[2][7], 0, 'not counted at order time (security 28/12)');
ctx.countCouponUse_(2); ctx.countCouponUse_(2); assert.strictEqual(C.rows[2][7], 1, 'counted once when paid');
// second order: coupon used up -> not applied, noted internally
r = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'Avi', phone: '0521111111', product_id: 'balcony-bench', room: 'outdoor', subtotal: '2400', coupon: 'BALCONY200' } }).s);
console.log('2nd order internal note:', O.rows[2][col('הערות פנימיות')]);
assert.strictEqual(O.rows[2][col('קופון')], '');
// approve without price -> owner warned, no customer mail
log.length = 0;
ctx.onStatusEdit({ range: O.getRange(2, 3), value: 'אושר' });
console.log('approve w/o price ->', log.join(' || '));
// set price + shipping and approve
O.rows[1][col('מחיר (₪)')] = 2400; O.rows[1][col('דמי משלוח (₪)')] = 150; O.rows[1][col('קישור לתשלום')] = 'https://pay.example/abc';
log.length = 0;
ctx.onStatusEdit({ range: O.getRange(2, 3), value: 'אושר' });
console.log('approve ->', log.join(' || '), '| total=', O.rows[1][col('סה"כ לתשלום (₪)')]);
assert.strictEqual(O.rows[1][col('סה"כ לתשלום (₪)')], 2400 - 200 + 150);
// approve again: no second email
log.length = 0; ctx.onStatusEdit({ range: O.getRange(2, 3), value: 'אושר' });
assert.strictEqual(log.length, 0);
// cancel -> coupon released once
ctx.onStatusEdit({ range: O.getRange(2, 3), value: 'בוטל' });
ctx.onStatusEdit({ range: O.getRange(2, 3), value: 'בוטל' });
console.log('after cancel, used =', C.rows[2][7]);
assert.strictEqual(C.rows[2][7], 0);
// totals helper
assert.strictEqual(JSON.stringify(ctx.computeTotal(1000, '10%', 100)), JSON.stringify({ price: 1000, discount: 100, shipping: 100, assembly: 0, finish: 0, total: 1000 }));
assert.strictEqual(JSON.stringify(ctx.computeTotal(1000, 'משלוח חינם', 100)), JSON.stringify({ price: 1000, discount: 0, shipping: 0, assembly: 0, finish: 0, total: 1000 }));
assert.strictEqual(JSON.stringify(ctx.computeTotal(150, '₪200', 0)), JSON.stringify({ price: 150, discount: 150, shipping: 0, assembly: 0, finish: 0, total: 0 }));
// assembly is added after the discount (coupon applies to the product price only)
assert.strictEqual(JSON.stringify(ctx.computeTotal(1000, '10%', 100, 250)), JSON.stringify({ price: 1000, discount: 100, shipping: 100, assembly: 250, finish: 0, total: 1250 }));
console.log('ALL COUPON/APPROVAL TESTS PASSED');
`);
