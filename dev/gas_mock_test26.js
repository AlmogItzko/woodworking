// planBlocks: Cut List / Buy List from the owner's planning sheet ("מידות ועלויות"), real tab data
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const code = fs.readFileSync(__dirname + '/../google-sheets/Code.gs', 'utf8');
const ctx = { console, Logger: { log() {} } }; vm.createContext(ctx); vm.runInContext(code, ctx);
const load = n => JSON.parse(fs.readFileSync(__dirname + '/fixtures/' + n, 'utf8'));
const plain = x => JSON.parse(JSON.stringify(x));

// bed: 10 real cut rows, 5 beam types, Total row; Area Factor dropped
let b = plain(ctx.planBlocks(load('plan_bed.json'), 1));
assert.deepStrictEqual(b.cut.header, ['Item', 'Cut Length [mm]', 'Amount', 'Type', 'Description', 'Cost per item']);
assert.strictEqual(b.cut.rows.length, 10, 'placeholder "0 · N/A" row skipped');
assert.deepStrictEqual(b.cut.rows[0], ['1', '750', '2', '5x7', 'Base frame', '₪10.41']);
assert.strictEqual(b.cut.rows[2][4], 'Head and legs Fence top', 'line breaks inside a cell → space');
assert.deepStrictEqual(b.buy.header, ['Item', 'Type', 'Total Length Needed [mm]', 'Beams to Buy', 'Beam Cost', 'Total Cost']);
assert.deepStrictEqual(b.buy.rows.map(r => r[1] || r[0]), ['5x7', '2x7', '2x5', '5x5', 'Total'], 'beams with 0 to buy skipped, Total kept');
assert.strictEqual(b.boards, null);
// 3 beds: extra column
b = plain(ctx.planBlocks(load('plan_bed.json'), 3));
assert.strictEqual(b.cut.header[b.cut.header.length - 1], 'סה״כ ל-3 יחידות');
assert.strictEqual(b.cut.rows[3][6], '33', '11 slats × 3');
assert.strictEqual(b.buy.rows[1][6], '12', '4 beams × 3'); assert.ok(b.buy.note.includes('לכל היותר'));

// shelves: board cut, a Width column, boards buy list; empty Buy List (all 0) → only the 0-total row is skipped
const s = plain(ctx.planBlocks(load('plan_shelves.json'), 1));
assert.deepStrictEqual(s.cut.rows, [['B1', '2,170', '220', '1', '18mm (122x244)', '₪68.96']], 'empty Description column dropped');
assert.strictEqual(s.buy.rows.length, 0, 'no beams to buy');
assert.deepStrictEqual(s.boards.rows.map(r => r[0]), ['B1', 'Total']);

// stand: different column order
const t = plain(ctx.planBlocks(load('plan_stand.json'), 2));
assert.deepStrictEqual(t.cut.rows, [['1', '600', '1', 'Pine Board', '₪35.71', '2,440', '2']]);
assert.deepStrictEqual(t.buy.rows.map(r => r[0]), ['1', 'Total']);

// no blocks
assert.deepStrictEqual(plain(ctx.planBlocks([['a', 'b'], ['c']], 1)), { cut: null, buy: null, boards: null, opt: null });
// 1D cutting plan: 8 beams + Total (after blank rows), empty 'Cutting Diagram' column dropped; empty plan → no rows
const o1 = plain(ctx.planBlocks(load('plan_bed.json'), 2));
assert.strictEqual(o1.opt.header.length, 9, o1.opt.header.join('|'));
assert.ok(!o1.opt.header.some(h => /diagram/i.test(h)));
assert.deepStrictEqual(o1.opt.rows.map(r => r[0]), ['Beam 1', 'Beam 2', 'Beam 3', 'Beam 4', 'Beam 5', 'Beam 6', 'Beam 7', 'Beam 8', 'Total']);
assert.deepStrictEqual(o1.opt.rows[2], ['Beam 3', '2x7 (20x70 mm)', '4,200', '2x797, 2x750, 706, 234', '6', '4,034', '3', '163', '96.0%']);
assert.ok(o1.opt.note.includes('2 פעמים'));
assert.strictEqual(o1.opt.header.map(ctx.planHeaderHe).join('|'), 'קורה|פרופיל|אורך הקורה (מ"מ)|חיתוכים (מ"מ)|מס׳ חיתוכים|בשימוש (מ"מ)|עובי מסור (מ"מ)|שארית (מ"מ)|ניצול');
assert.strictEqual(plain(ctx.planBlocks(load('plan_shelves.json'), 1)).opt.rows.length, 0, 'shelves: no beams → no table');
console.log('gas_mock_test26: all OK');
// Hebrew headers + LTR detection
const bb = plain(ctx.planBlocks(load('plan_bed.json'), 1));
assert.deepStrictEqual(bb.cut.header.map(ctx.planHeaderHe), ['פריט', 'אורך חיתוך (מ"מ)', 'כמות', 'סוג', 'תיאור', 'עלות לפריט']);
assert.deepStrictEqual(bb.buy.header.map(ctx.planHeaderHe), ['פריט', 'סוג', 'אורך נדרש (מ"מ)', 'קורות לקנייה', 'מחיר קורה', 'עלות כוללת']);
const ss = plain(ctx.planBlocks(load('plan_shelves.json'), 1));
assert.ok(ss.boards.header.map(ctx.planHeaderHe).includes('שטח נדרש (מ"ר)') && ss.boards.header.map(ctx.planHeaderHe).includes('לוחות לקנייה'));
assert.strictEqual(ctx.planHeaderHe('Something new'), 'Something new');
assert.ok(ctx.isLatinOnly('Base frame') && ctx.isLatinOnly('5x7 (50x70 mm)') && !ctx.isLatinOnly('מסגרת base') && !ctx.isLatinOnly('2,170') && !ctx.isLatinOnly(''));
console.log('gas_mock_test26: headers OK');
