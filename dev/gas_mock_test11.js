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
assert.ok(H.slice(-4).join() === 'מחיר לפני הנחה (₪),הערת מבצע,הערת מבצע באנגלית,גיליון תכנון (קישור)', 'new columns at the end');
// stock or new (order form choice for 'מוכן במלאי' pieces)
const OH = vm.runInContext('ORDER_HEADERS', ctx);
ctx.doPost({ parameter: { 'form-name': 'order', name: 'דנה', phone: '0541234567', email: 'd@x.com', product: 'ספסל', product_id: 'balcony-bench', stock: 'stock', delivery: 'pickup', language: 'he' } });
const O = sheets['הזמנות'], last = O.rows[O.rows.length - 1];
assert.strictEqual(last[OH.indexOf('מלאי או ייצור')], 'מהמלאי');
assert.ok(/כבר לא מסומן "מוכן במלאי"/.test(last[OH.indexOf('הערות פנימיות')]), 'warns when the piece is no longer in stock');
console.log('gas_mock_test11: deals feed + stock choice OK');
`);
