// Deals: 'מחיר לפני הנחה' in the מוצרים tab → wasPrice in the products feed (only when higher than the price).
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.setup();
const P = sheets['מוצרים'], H = vm.runInContext('PRODUCT_HEADERS', ctx);
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
P.rows.push(row({ 'מזהה מוצר': 'sale-1', 'שם': 'שולחן במבצע', 'מחיר (₪)': 2400, 'מחיר לפני הנחה (₪)': 2900, 'הערת מבצע': 'עד סוף דצמבר' }));
P.rows.push(row({ 'מזהה מוצר': 'odd-1', 'שם': 'מחיר ישן נמוך', 'מחיר (₪)': 2400, 'מחיר לפני הנחה (₪)': 2000 }));
const out = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products;
const s = out.find(p => p.id === 'sale-1'), o = out.find(p => p.id === 'odd-1'), plain = out.find(p => p.id === 'balcony-bench');
assert.strictEqual(s.wasPrice, 2900); assert.strictEqual(s.dealNote_he, 'עד סוף דצמבר'); assert.strictEqual(s.dealNote, 'עד סוף דצמבר');
assert.strictEqual(o.wasPrice, null, 'old price lower than price = no deal');
assert.strictEqual(plain.wasPrice, null);
assert.ok(H.slice(-3).join() === 'מחיר לפני הנחה (₪),הערת מבצע,הערת מבצע באנגלית', 'new columns at the end');
console.log('gas_mock_test11: deals feed OK');
`);
