// Phone check in the Sheet (Apps Script saveOrder_): same rules as the website; wrong phones are refused with field 'phone'.
const fs = require('fs'), assert = require('assert');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const post = (phone) => JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'דנה', phone: phone, email: 'd@x.co', product_id: 'balcony-bench', product: 'ספסל' } }).s);
const before = sheets['הזמנות'].rows.length;
for (const [ph, why] of [['050-123', 'short'], ['050-12345678', 'long'], ['05O-1234567', 'chars'], ['1234567890', 'bad'], ['06-1234567', 'bad'], ['+1 23', 'short'], ['abc', 'chars']]) {
  const r = post(ph);
  assert.strictEqual(r.ok, false, ph); assert.strictEqual(r.field, 'phone', ph); assert.strictEqual(r.reason, why, ph + ' → ' + r.reason);
}
assert.strictEqual(sheets['הזמנות'].rows.length, before, 'no row added for wrong phones');
for (const ph of ['050-1234567', '0501234567', '+972 50 123 4567', '00972501234567', '972-50-1234567', '03-1234567', '077-1234567', '+44 20 7946 0958', '\\u200e050-1234567']) {
  const r = post(ph);
  assert.strictEqual(r.ok, true, ph + ' should be accepted: ' + JSON.stringify(r));
}
console.log('gas_mock_test12: phone check in the Sheet OK');
`);
