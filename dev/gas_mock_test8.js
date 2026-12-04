// Coupon rules (Apps Script validateCoupon): active values, text dates dd/MM/yyyy, 'חל על' in Hebrew or English, clearer 'not applicable'.
const fs = require('fs'), assert = require('assert');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const V = (c, x) => JSON.parse(JSON.stringify(ctx.validateCoupon(Object.assign({ code: 'BALCONY200', active: 'כן', type: 'סכום', value: 200, from: '', until: '', max: 20, used: 0, min: 1500, appliesTo: 'outdoor' }, c),
  Object.assign({ productId: 'balcony-bench', room: 'outdoor', subtotal: 2400, now: new Date(2026, 11, 4) }, x))));
assert.deepStrictEqual(V({}), { ok: true, type: 'amount', value: 200, label: '₪200' });
// 'חל על' written in Hebrew, with spaces, several values
assert.strictEqual(V({ appliesTo: 'מרפסת וגינה' }).ok, true, 'Hebrew category name');
assert.strictEqual(V({ appliesTo: ' Outdoor ' }).ok, true, 'English, any case');
assert.strictEqual(V({ appliesTo: 'dining-table, מרפסת וגינה' }).ok, true, 'list');
assert.strictEqual(V({ appliesTo: 'balcony-bench' }).ok, true, 'product id');
const na = V({ appliesTo: 'פינת אוכל ושבת, dining-table' }, { room: 'outdoor' });
assert.strictEqual(na.reason, 'notapplicable'); assert.strictEqual(na.scope, 'dining', 'scope lists the category id');
// active: checkbox / TRUE / 'כן ' ; inactive: 'לא', empty
assert.strictEqual(V({ active: true }).ok, true); assert.strictEqual(V({ active: 'TRUE' }).ok, true); assert.strictEqual(V({ active: 'כן ' }).ok, true);
assert.strictEqual(V({ active: 'לא' }).reason, 'inactive'); assert.strictEqual(V({ active: '' }).reason, 'inactive');
// type with stray spaces
assert.strictEqual(V({ type: 'סכום ' }).ok, true);
// dates as text dd/MM/yyyy (day first, not US month first)
assert.strictEqual(V({ from: '01/12/2026', until: '31/12/2027' }).ok, true);
assert.strictEqual(V({ until: '03/12/2026' }).reason, 'expired');
assert.strictEqual(V({ from: '05/12/2026' }).reason, 'notyet');
assert.strictEqual(V({ from: new Date(2026, 0, 1), until: new Date(2027, 11, 31) }).ok, true);
// minimum
assert.deepStrictEqual(V({}, { subtotal: 1000 }), { ok: false, reason: 'min', min: 1500 });
console.log('gas_mock_test8: coupon rules OK');
`);
