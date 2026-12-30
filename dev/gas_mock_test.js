// Minimal Google Apps Script mocks to exercise Code.gs end to end in Node.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const log = [];
function Sheet(name) {
  this.name = name; this.rows = []; this.id = Math.floor(Math.random() * 1e6);
}
Sheet.prototype = {
  getName() { return this.name; }, getSheetId() { return this.id; },
  setRightToLeft() { return this; }, clear() { this.rows = []; return this; }, setFrozenRows() { return this; }, setConditionalFormatRules() { return this; }, setColumnWidth() { return this; },
  getLastRow() { return this.rows.length; }, getLastColumn() { return Math.max(0, ...this.rows.map(r => r.length)); },
  appendRow(r) { this.rows.push(r.slice()); return this; }, deleteColumn(c) { this.rows.forEach(r => r.splice(c - 1, 1)); return this; },
  // Apps Script semantics: destination = insert-before position, counted before the move
  moveRows(range, dest) { const r0 = range.getRow(), n = range.getNumRows(); const cut = this.rows.splice(r0 - 1, n); this.rows.splice(dest > r0 ? dest - 1 - n : dest - 1, 0, ...cut); return this; },
  moveColumns(range, dest) { const c = range.getColumn(), n = range.getNumColumns(), w = this.getLastColumn(); this.rows.forEach(r => { while (r.length < w) r.push(''); const cut = r.splice(c - 1, n); r.splice(dest > c ? dest - 1 - n : dest - 1, 0, ...cut); }); return this; },
  // column groups (compact view): depth per column, collapsed flag
  setFrozenColumns(n) { this.frozenCols = n; return this; },
  getColumnGroupDepth(c) { return (this.groups || {})[c] || 0; },
  collapseAllColumnGroups() { this.collapsed = true; return this; }, expandAllColumnGroups() { this.collapsed = false; return this; },
  insertColumnBefore(c) { const w = this.getLastColumn(); this.rows.forEach(r => { while (r.length < w) r.push(''); r.splice(c - 1, 0, ''); }); return this; },
  getRange(a, b, c, d) {
    const sh = this;
    if (typeof a === 'string') return rangeObj(sh, 2, 1, 999, 20);
    return rangeObj(sh, a, b, c || 1, d || 1);
  }
};
function rangeObj(sh, r, c, nr, nc) {
  return {
    getSheet: () => sh, getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc,
    shiftColumnGroupDepth(dlt) { sh.groups = sh.groups || {}; for (let j = c; j < c + nc; j++) sh.groups[j] = Math.max(0, (sh.groups[j] || 0) + dlt); return this; },
    setDataValidation() { return this; }, setNumberFormat() { return this; }, setValueKeep() {}, setFontWeight() { return this; }, setBackground() { return this; }, setWrap() { return this; }, setFontColor() { return this; }, setHorizontalAlignment() { return this; }, setNote() { return this; },
    getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = sh.rows[r - 1 + i] || []; const o = []; for (let j = 0; j < nc; j++) o.push(row[c - 1 + j] === undefined ? '' : row[c - 1 + j]); out.push(o); } return out; },
    getValue() { return this.getValues()[0][0]; },
    setValue(v) { while (sh.rows.length < r) sh.rows.push([]); sh.rows[r - 1][c - 1] = v; return this; },
    setValues(vals) { vals.forEach((row, i) => row.forEach((v, j) => { while (sh.rows.length < r + i) sh.rows.push([]); sh.rows[r - 1 + i][c - 1 + j] = v; })); return this; }
  };
}
const sheets = {};
const ss = {
  setSpreadsheetLocale() {}, getUrl: () => 'https://sheet', getSheetByName: n => sheets[n] || null,
  insertSheet: n => (sheets[n] = new Sheet(n)), setActiveSheet() {}
};
const chain = new Proxy({}, { get: (t, k) => k === 'build' ? () => ({}) : () => chain });
const docLog = [];
// el.rtl / el.align record the direction; tables: el.raw = rows as Docs gets them (left → right),
// el.text = reading order right → left (first column = rightmost), so content checks read naturally.
function makeEl(kind, text) { const el = { kind, text, setLeftToRight(v) { el.rtl = v === false; return el; }, setHeading() { el.align = undefined; return el; }, setAlignment(a) { el.align = a; return el; } }; docLog.push(el); return el; }
const ctx = {
  console, Math, JSON, String, Number, Date, Object, Array, parseFloat, parseInt, isFinite, RegExp, Error,
  SpreadsheetApp: { getActive: () => ss, getUi: () => ({ alert: m => log.push('ALERT ' + m), createMenu: () => chain }), newDataValidation: () => chain, newConditionalFormatRule: () => chain },
  ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => chain },
  MailApp: { sendEmail: (to, subj, body, opts) => { if (/קיבלנו/.test(subj)) console.log('RECEIPT:', (opts.htmlBody||'').replace(/<\/?(tr|p|h2)[^>]*>/g,'\n').replace(/<[^>]+>/g,' ').replace(/\n\s*\n/g,'\n')); log.push(['MAIL', to, subj, opts && opts.attachments ? 'with attachment' : '', opts && opts.replyTo || ''].join(' | ')); } },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  PropertiesService: (() => { const P = {}; const sp = { getProperty: k => P[k] === undefined ? null : P[k], setProperty: (k, v) => { P[k] = String(v); return sp; }, deleteProperty: k => { delete P[k]; return sp; }, getProperties: () => Object.assign({}, P) }; return { getScriptProperties: () => sp, _store: P }; })(),
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }), getScriptTimeZone: () => 'Asia/Jerusalem' },
  Utilities: { formatDate: d => d.toISOString().slice(0, 10) },
  MimeType: { PDF: 'pdf' },
  DriveApp: {
    getFoldersByName: () => ({ hasNext: () => false }),
    createFolder: () => { const f = { getName: () => 'folder', createFile: blob => ({ setName() { return this; }, getUrl: () => 'https://drive/pdf', getBlob: () => 'pdfblob' }),
      getFoldersByName: () => ({ hasNext: () => false }), createFolder: () => f, getFiles: () => ({ hasNext: () => false }), getFilesByName: () => ({ hasNext: () => true, next: () => ({ setTrashed() {} }) }) }; return f; },
    getFileById: () => ({ moveTo() {}, getAs: () => 'blob' })
  },
  DocumentApp: {
    ParagraphHeading: { TITLE: 'T', HEADING2: 'H2' }, ElementType: { PARAGRAPH: 'P' }, HorizontalAlignment: { RIGHT: 'RIGHT', LEFT: 'LEFT' },
    create: name => ({ getId: () => 'doc1', getUrl: () => 'https://doc', saveAndClose() {}, getBody: () => {
      const body = {
        setMarginTop() { return body; }, setMarginBottom() { return body; }, setMarginLeft() { return body; }, setMarginRight() { return body; }, clear() {},
        appendParagraph: t => makeEl('p', t), appendListItem: t => makeEl('li', t),
        appendTable: rows => { const el = makeEl('table', rows.map(r => r.slice().reverse().join(' | ')).join('\n')); el.raw = rows; el.cells = rows.map(r => r.map(() => ({})));
          const cellAt = (r, c) => { const st = el.cells[r][c]; const cell = { getNumChildren: () => 1, getChild: () => ({ getType: () => 'P', asParagraph: () => ({ setLeftToRight(v) { st.rtl = v === false; return this; }, setAlignment(a) { st.align = a; return this; } }) }),
            setBackgroundColor() { st.bg = 1; return cell; }, editAsText: () => ({ setBold() { st.bold = true; } }) }; return cell; };
          return { setBorderWidth() {}, getNumRows: () => rows.length, getRow: i => ({ getNumCells: () => rows[i].length }), getCell: cellAt }; }
      };
      return body; } })
  }
};
ctx.CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('/home/claude/site/google-sheets/Code.gs', 'utf8'), ctx);

ctx.setup();
{ const out = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s);
  console.log('products feed:', JSON.stringify(out.products));
  assert.ok(out.ok && out.products.length === 1 && out.products[0].room === 'outdoor' && out.products[0].care === 'outdoor');
  assert.ok(!('notes' in out.products[0]) && !JSON.stringify(out).includes('לבדוק ישרות'), 'production notes must stay private');
  sheets['מוצרים'].rows.push(['hidden-one', 'מוסתר', 1, 1, 1, '', '', 100, 'לא']);
  sheets['מוצרים'].rows.push(['oak-shelf', 'מדף אלון', 90, 22, 4, 'אלון', '', 450]);
  const out2 = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s);
  console.log('ids:', out2.products.map(p => p.id).join(','), '| shelf:', JSON.stringify(out2.products[1]));
  assert.strictEqual(out2.products.map(p => p.id).join(','), 'balcony-bench,oak-shelf');
  assert.strictEqual(out2.products[0].ready, false, 'not ready by default');
  { const row = sheets['מוצרים'].rows[3], PH = vm.runInContext('PRODUCT_HEADERS', ctx); while (row.length < PH.length) row.push('');
    row[PH.indexOf('מוכן במלאי')] = 'כן'; row[PH.indexOf('הערת מלאי')] = 'דגם תצוגה, 10% הנחה'; row[PH.indexOf('הערת מלאי באנגלית')] = 'Display piece, 10% off'; }
  const out3 = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).products[1];
  console.log('ready piece:', out3.ready, out3.readyNote_he, '|', out3.readyNote);
  assert.ok(out3.ready === true && out3.readyNote_he === 'דגם תצוגה, 10% הנחה' && out3.readyNote === 'Display piece, 10% off', 'ready-now columns');
  sheets['מוצרים'].rows.splice(2, 2); }
{ // settings tab: close ordering
  const st = sheets['הגדרות'];
  console.log('settings rows:', JSON.stringify(st.rows.map(r => r.slice(0, 2))));
  let g = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s).settings;
  assert.strictEqual(g.ordersOpen, true);
  st.rows[1][1] = 'לא'; st.rows[4][1] = '2027-01-05';
  g = JSON.parse(ctx.doGet({ parameter: { action: 'settings' } }).s).settings;
  console.log('closed settings:', JSON.stringify(g));
  assert.strictEqual(g.ordersOpen, false); assert.strictEqual(g.closedUntil, '2027-01-05');
  const before = sheets['הזמנות'].rows.length;
  const r = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'X', phone: '0501111111' } }).s);
  console.log('order while closed:', JSON.stringify(r));
  assert.ok(r.closed && sheets['הזמנות'].rows.length === before);
  const n = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'n@x.co', consent: 'yes' } }).s);
  assert.ok(n.ok, 'newsletter still works while closed'); sheets['ניוזלטר'].rows.pop();
  ctx.setup(); assert.strictEqual(st.rows[1][1], 'לא', 'setup must not overwrite the switch');
  st.rows[1][1] = 'כן'; st.rows[4][1] = ''; }
assert.ok(sheets['הזמנות'] && sheets['תבניות חיתוך'] && sheets['מוצרים'] && sheets['ניוזלטר']);
// order with custom length 140 cm
let res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'דנה', phone: '050-1234567', email: 'd@x.co', city: 'חיפה', product: 'Balcony bench with storage (balcony-bench)', product_id: 'balcony-bench', length: '140', message: 'בלי ידיות', language: 'he' } }).s);
assert.ok(res.ok, JSON.stringify(res)); console.log('order saved:', res.id);
// order with no dims -> defaults from products sheet
res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'Avi', phone: '0521111111', product: 'Bench', product_id: 'balcony-bench' } }).s);
assert.strictEqual(res.id.slice(-4), '0002');
// spam + bad
assert.ok(JSON.parse(ctx.doPost({ parameter: { 'bot-field': 'x', name: 'spam' } }).s).ok);
assert.ok(!JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: '' } }).s).ok);
// newsletter, duplicate, no consent
assert.ok(JSON.parse(ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'a@b.co', consent: 'yes' } }).s).ok);
ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'a@b.co', consent: 'yes' } });
assert.strictEqual(sheets['ניוזלטר'].rows.length, 2);
assert.ok(!JSON.parse(ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'c@b.co' } }).s).ok);
const orders = sheets['הזמנות'];
const OH = vm.runInContext('ORDER_HEADERS', ctx), oi = h => OH.indexOf(h), L0 = oi('אורך (ס"מ)');
console.log('row 3 dims (defaults):', orders.rows[2].slice(L0, L0 + 3));
// mark paid -> work order
const statusCol = 3;
ctx.onStatusEdit({ range: orders.getRange(2, statusCol), value: 'שולם' });
const cutTable = docLog.filter(e => e.kind === 'table')[1].text;
console.log('work order cut table:\n' + cutTable);
assert.ok(cutTable.includes('1110') && !cutTable.includes('1310'), 'fixed size from products tab wins over a size sent by the site');
assert.strictEqual(JSON.stringify(orders.rows[1].slice(L0, L0 + 3).map(Number)), '[120,45,46]');
// price: products tab has none -> site price used with a note
res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'P1', phone: '0521111111', product_id: 'balcony-bench', subtotal: '2400' } }).s);
let r = orders.rows[orders.rows.length - 1];
console.log('price from site:', r[oi('מחיר (₪)')], '| note:', r[oi('הערות פנימיות')]);
assert.strictEqual(r[oi('מחיר (₪)')], '', 'no price in the Sheet → empty, not the browser price (security 30/12)'); assert.ok(/לתמחר ידנית/.test(r[oi('הערות פנימיות')]) && /2400/.test(r[oi('הערות פנימיות')]));
// products tab price set -> sheet price wins, mismatch noted
sheets['מוצרים'].rows[1][vm.runInContext('PRODUCT_HEADERS', ctx).indexOf('מחיר (₪)')] = 2600;
res = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'P2', phone: '0521111111', product_id: 'balcony-bench', subtotal: '1' } }).s);
r = orders.rows[orders.rows.length - 1];
console.log('price from sheet:', r[oi('מחיר (₪)')], '| note:', r[oi('הערות פנימיות')]);
assert.strictEqual(r[oi('מחיר (₪)')], 2600); assert.ok(/₪1, בגיליון ₪2600/.test(r[oi('הערות פנימיות')]));
// unknown product -> note
ctx.doPost({ parameter: { 'form-name': 'order', name: 'P3', phone: '0521111111', product_id: 'oak-bed', subtotal: '5000', length: '210', width: '170', height: '35' } });
r = orders.rows[orders.rows.length - 1];
console.log('unknown product:', r.slice(L0, L0 + 3), r[oi('מחיר (₪)')], '|', r[oi('הערות פנימיות')]);
assert.ok(/לא מופיע/.test(r[oi('הערות פנימיות')])); assert.strictEqual(r[L0], 210);
assert.strictEqual(orders.rows[1][oi('דף עבודה')], 'https://drive/pdf');
// editing again doesn't duplicate
const mailsBefore = log.filter(l => String(l).startsWith('MAIL')).length;
ctx.onStatusEdit({ range: orders.getRange(2, statusCol), value: 'שולם' });
assert.strictEqual(log.filter(l => String(l).startsWith('MAIL')).length, mailsBefore);
// provider hook rejected without token
assert.ok(!JSON.parse(ctx.doPost({ parameter: { action: 'paid', order: 'SH-x', token: '' } }).s).ok);
console.log(log.filter(l => String(l).startsWith('MAIL')).join('\n'));
console.log('ALL MOCK TESTS PASSED');
