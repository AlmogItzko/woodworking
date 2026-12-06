// Work plan phase 2 ('plug and play'): every product has a ready template (cuts, hardware, materials), a buying list
// (standard boards with a cutting layout + panels), finish amount (litres per coat, what to buy) and sandpaper.
// Ready templates are added to the 'תבניות חיתוך' tab only for products that have none (owner's rows never change).
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const run = c => vm.runInContext(c, ctx);
// 1) every product on the site has a ready template, and it computes with its real size (no errors, every part > 0)
const win = {}; new Function('window', fs.readFileSync('/home/claude/site/assets/site-data.js', 'utf8'))(win);
assert.ok(win.PRODUCTS.length >= 14);
win.PRODUCTS.forEach(p => {
  const rows = ctx.defaultTemplateRows_(p.id, p.plan);
  assert.ok(rows && rows.length, 'ready template for ' + p.id);
  const [L, W, H] = p.size.map(x => (Number(x) || 0) * 10);
  const wp = ctx.workplanData(ctx.rowsToTemplate_(rows), L, W, H, p.wood_he, 'שמן טבעי', 2);
  assert.strictEqual(wp.cuts.errors.length, 0, p.id + ': ' + wp.cuts.errors.join(', '));
  assert.ok(wp.cuts.parts.length > 0, p.id + ' has parts');
  wp.cuts.parts.forEach(x => assert.ok(x.length > 0 && (x.width === '' || x.width > 0) && x.thickness > 0, p.id + ' ' + x.name + ' size'));
  assert.ok(wp.area > 0 && wp.finish.total > 0 && wp.finish.buy, p.id + ' finish amount');
  // every cut piece is on a board or a panel
  const pieces = wp.cuts.parts.reduce((s, x) => s + x.qty, 0);
  const placed = wp.buy.boards.reduce((s, g) => s + g.boards.reduce((t, b) => t + b.cuts.length, 0), 0) + wp.buy.panels.reduce((s, x) => s + x.qty, 0);
  assert.strictEqual(placed, pieces, p.id + ': all pieces placed');
  wp.buy.boards.forEach(g => g.boards.forEach(b => assert.ok(b.cuts.reduce((s, c) => s + c + 5, 0) <= b.length, p.id + ': board not over-filled')));
});
// 2) board packing: 4 × 1000 + 2 × 1400: 3 boards of 3 m, or 2 of 4 m (less wood, chosen); part longer than the board → own longer board
{ const pcs = [{ name: 'a', qty: 4, length: 1000, width: 45, thickness: 45, material: 'עץ' }, { name: 'b', qty: 2, length: 1400, width: 45, thickness: 45, material: 'עץ' }];
  const r3 = ctx.planBoards(pcs, 'אלון', [3000]);
  assert.strictEqual(r3.boards.length, 1); assert.strictEqual(r3.boards[0].count, 3, JSON.stringify(r3.boards[0].boards));
  const r = ctx.planBoards(pcs, 'אלון');   // 3 m or 4 m: 2 × 4 m (8 m) beats 3 × 3 m (9 m)
  assert.strictEqual(r.boards[0].count, 2); assert.ok(r.boards[0].boards.every(b => b.length === 4000), 'least wood bought');
  assert.strictEqual(r.boards[0].material, 'אלון', 'wood name of the order');
  const long = ctx.planBoards([{ name: 'beam', qty: 1, length: 3300, width: 180, thickness: 60, material: 'עץ' }], 'איורוקו', [3000]);
  assert.strictEqual(long.boards[0].boards[0].length, 3600, 'longer beam rounded up to 30 cm');
  const pn = ctx.planBoards([{ name: 'top', qty: 1, length: 2000, width: 950, thickness: 30, material: 'עץ' }, { name: 'bottom', qty: 1, length: 300, width: 150, thickness: 6, material: 'דיקט' }], 'אלון');
  assert.strictEqual(pn.boards.length, 0); assert.strictEqual(pn.panels.length, 2, 'wide parts and plywood are panels');
  assert.strictEqual(pn.panels[1].material, 'דיקט');
  assert.strictEqual(pn.panelArea, Math.round((2 * 0.95 + 0.3 * 0.15) * 1.1 * 100) / 100); }
// 3) finish amount: coverage by finish kind, coats, can to buy
{ const a = ctx.finishAmount(2, 'צבע אטום', 2), b = ctx.finishAmount(2, 'שמן־שעווה קשה', 1), c = ctx.finishAmount(2, 'לכה שקופה', 1), d = ctx.finishAmount(40, 'צבע חצי שקוף', 2);
  assert.strictEqual(a.coverage, 8); assert.strictEqual(a.coats, 2); assert.strictEqual(a.perCoat, 0.3); assert.strictEqual(a.total, 0.6); assert.strictEqual(a.buy, '750 מ"ל');
  assert.strictEqual(b.coverage, 24, 'hard-wax oil spreads thin'); assert.strictEqual(c.coverage, 10);
  assert.ok(/× 2.5 ליטר$/.test(d.buy) || /ליטר$/.test(d.buy), d.buy);
  assert.strictEqual(ctx.sandingList(0.3, false).length, 3); assert.strictEqual(ctx.sandingList(0.3, true).length, 4, 'boards also 240');
  assert.strictEqual(ctx.sandingList(3, false)[0].discs, 6); }
// 4) 'חומר' rows are listed with the hardware, not as parts
{ const r = ctx.computeCuts([{ type: 'חומר', name: 'יריעה', qty: 1 }, { type: 'פרזול', name: 'בורג', qty: 4 }, { type: 'חלק', name: 'x', qty: 1, lengthF: 'L', widthF: '40', thickness: 20 }], 500, 0, 0);
  assert.strictEqual(r.materials.length, 1); assert.strictEqual(r.hardware.length, 1); assert.strictEqual(r.parts.length, 1); }

// 5) setup adds ready templates for products without one, and never changes the owner's rows
const P = vm.runInContext('PRODUCT_HEADERS', ctx);
ctx.setup();
const C = sheets['תבניות חיתוך'], Pr = sheets['מוצרים'];
const ids = () => C.rows.slice(1).map(r => r[0]);
assert.ok(ids().includes('balcony-bench'), 'bench template after setup');
const n0 = C.rows.length;
// owner edits the bench template + adds 2 products (one with a plan id only, one unknown)
C.rows.find(r => r[0] === 'balcony-bench' && r[2] === 'רגל')[4] = 'H-30';
const prow = (id, plan) => { const r = P.map(() => ''); r[P.indexOf('מזהה מוצר')] = id; r[P.indexOf('שם')] = id; r[P.indexOf('אורך (ס"מ)')] = 200; r[P.indexOf('עומק (ס"מ)')] = 95; r[P.indexOf('גובה (ס"מ)')] = 75; r[P.indexOf('עץ')] = 'אלון'; r[P.indexOf('תוכנית בנייה')] = plan; return r; };
Pr.rows.push(prow('my-table', 'dining-table')); Pr.rows.push(prow('mystery', ''));
assert.strictEqual(ctx.addDefaultTemplates(), 1, 'one product added (my-table via its plan)');
assert.ok(ids().includes('my-table') && !ids().includes('mystery'));
assert.strictEqual(C.rows.find(r => r[0] === 'balcony-bench' && r[2] === 'רגל')[4], 'H-30', "owner's row unchanged");
assert.strictEqual(ids().filter(x => x === 'balcony-bench').length, n0 - 1, 'bench not added twice');
assert.strictEqual(ctx.addDefaultTemplates(), 0, 'running again adds nothing');

// 6) the work plan PDF: buying list, panels, hardware + materials + sandpaper, finish amounts
const folder = { getName: () => 'f', createFile: () => ({ setName(n) { this.n = n; return this; }, getUrl() { return 'https://drive/' + this.n; }, getBlob: () => 'pdfblob' }),
  getFoldersByName: () => ({ hasNext: () => true, next: () => folder }), getFilesByName: () => ({ hasNext: () => false }) };
ctx.DriveApp.getFoldersByName = () => ({ hasNext: () => true, next: () => folder });
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', setTrashed() {} });
const O = sheets['הזמנות'];
const res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'Dana', phone: '050-1234567', email: 'd@gmail.com', product: 'Table', product_id: 'my-table', delivery: 'delivery', finish: 'לכה שקופה', layers: '2' } }).s);
assert.ok(res.ok, JSON.stringify(res));
docLog.length = 0;
ctx.createWorkOrder_(O.rows.length);
const text = docLog.map(e => e.kind + ': ' + e.text).join('\\n');
console.log(text);
assert.ok(/p: עץ לקנייה/.test(text), 'buying section');
assert.ok(/קרש 1: /.test(text) && /שארית/.test(text), 'cutting layout per board');
assert.ok(/פלטה \\/ לוח/.test(text) && /2000 × 950/.test(text), 'tabletop listed as a panel');
assert.ok(/סה"כ פלטות: [\\d.]+ מ"ר/.test(text));
assert.ok(/li: ☐ 14 × אוזני חיבור למשטח/.test(text) && /li: ☐ 1 × דבק עץ לפנים/.test(text), 'hardware + materials');
assert.ok(/נייר שיוף: \\d+ × גריט 80/.test(text), 'sandpaper');
assert.ok(/p: גימור: כמויות/.test(text) && /לשכבה \\| [\\d.]+ ליטר \\(כיסוי משוער 10 /.test(text) && /לקנות \\| /.test(text), 'finish amounts (lacquer, 2 coats)');
assert.ok(/תבנית מוכנה מראש/.test(text) === false, 'template now comes from the tab');
// a product with no tab rows but a known id → built-in template, with a note to check it
C.rows = C.rows.filter(r => r[0] !== 'my-table');
docLog.length = 0; ctx.createWorkOrder_(O.rows.length);
assert.ok(docLog.some(e => /תבנית מוכנה מראש/.test(e.text)), 'note when the built-in template is used');
// unknown product → the old warning, no crash, no finish/buying sections
O.rows[O.rows.length - 1][vm.runInContext('ORDER_HEADERS', ctx).indexOf('מזהה מוצר')] = 'mystery';
docLog.length = 0; ctx.createWorkOrder_(O.rows.length);
const t2 = docLog.map(e => e.text).join('\\n');
assert.ok(/אין תבנית חיתוך/.test(t2) && !/עץ לקנייה/.test(t2) && !/גימור: כמויות/.test(t2));
console.log('ALL WORKPLAN PHASE 2 TESTS PASSED');
`);
