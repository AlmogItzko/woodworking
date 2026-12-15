// Owner's to-do pass 2026-12-12 (Apps Script, mocked): 'לשלב הבא' menu (one step, same date/colour/email, message);
// date in front of every new line in 'הערות פנימיות' (newest on top, edits left alone); email the customer ~5 min after
// 'תאריך אספקה' is set or changed on a paid order (not for the automatic estimate, once per date, setting כן/לא);
// units next to orders in the summaries; 📞 + WhatsApp links in the morning email.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const iso = ctx.Utilities.formatDate; const p2 = n => ('0' + n).slice(-2);
ctx.Utilities.formatDate = (d, tz, f) => f === 'dd/MM' ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) : f === 'dd/MM/yyyy' ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() : iso(d);
const sent = []; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || body }); };
ctx.DriveApp.getFileById = () => ({ getAs: () => 'blob', moveTo() {}, setTrashed() {} });
const alerts = []; const UI = { alert: (t, m) => { alerts.push(m === undefined ? t : t + ' | ' + m); return 'NO'; }, createMenu: () => chain, ButtonSet: { YES_NO: 1 }, Button: { YES: 'YES' } };
ctx.SpreadsheetApp.getUi = () => UI;
let triggers = [];
const tchain = name => { const c = { timeBased: () => c, after: ms => { c.ms = ms; return c; }, everyDays: () => c, atHour: () => c, forSpreadsheet: () => c, onEdit: () => c, create: () => { triggers.push({ name, ms: c.ms, getHandlerFunction: () => name }); return c; } }; return c; };
ctx.ScriptApp = { getProjectTriggers: () => triggers, deleteTrigger: t => { triggers = triggers.filter(x => x !== t); }, newTrigger: tchain };
ctx.setup();
const O = sheets['הזמנות'], S = sheets['הגדרות'], H = vm.runInContext('ORDER_HEADERS', ctx), col = h => H.indexOf(h), C = h => H.indexOf(h) + 1;
const P = ctx.PropertiesService._store;
assert.ok(col('תאריך אספקה שנשלח ללקוח') !== -1 && col('תאריך אספקה שנשלח ללקוח') < col('הוחזר'), 'new column');
assert.ok(S.rows.some(r => r[0] === 'מייל תאריך אספקה ללקוח' && r[1] === 'כן'), 'new settings row, on by default');
assert.ok(vm.runInContext('COMPACT_HIDE', ctx).includes('תאריך אספקה שנשלח ללקוח'), 'folded in the compact view');
const order = o => { const a = JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'order', name: 'דנה', phone: '050-' + (1000000 + Math.floor(Math.random() * 8999999)), email: 'dana@gmail.com', product: 'ספסל (balcony-bench)', product_id: 'balcony-bench', language: 'he' }, o) }).s); assert.ok(a.ok); return O.rows.findIndex(q => q[0] === a.id) + 1; };
const cell = (rw, h) => O.rows[rw - 1][col(h)];
const set = (rw, h, v) => { O.rows[rw - 1][col(h)] = v; };
const editCell = (rw, h, value, oldValue) => { set(rw, h, value); ctx.onStatusEdit({ range: O.getRange(rw, C(h)), value, oldValue }); };

// === 1. 'לשלב הבא'
assert.strictEqual(ctx.nextStatus('חדש'), 'בבירור'); assert.strictEqual(ctx.nextStatus(''), 'בבירור'); assert.strictEqual(ctx.nextStatus('שולם'), 'בייצור');
assert.strictEqual(ctx.nextStatus('נמסר'), 'נסגר'); assert.strictEqual(ctx.nextStatus('נסגר'), null); assert.strictEqual(ctx.nextStatus('בוטל'), null);
const r1 = order({}); set(r1, 'מחיר (₪)', 900);
let m = ctx.nextStep_(O, r1); assert.ok(/: חדש → בבירור, בלי מייל ללקוח$/.test(m), m);
sent.length = 0; m = ctx.nextStep_(O, r1);
assert.strictEqual(cell(r1, 'סטטוס'), 'אושר'); assert.ok(/בבירור → אושר, נשלח ללקוח מייל אישור/.test(m), m);
assert.ok(cell(r1, 'תאריך אושר') instanceof Date, 'step date'); assert.ok(/ממתין לתשלום/.test(cell(r1, 'דחיפות')), 'urgency');
assert.ok(sent.some(x => x.to === 'dana@gmail.com'), 'approval email');
ctx.nextStep_(O, r1); ctx.nextStep_(O, r1);
assert.strictEqual(cell(r1, 'סטטוס'), 'שולם'); assert.ok(cell(r1, 'דף עבודה'), 'work plan queued / made');
set(r1, 'סטטוס', 'נסגר'); alerts.length = 0;
assert.strictEqual(ctx.nextStep_(O, r1), null); assert.ok(/סוף הדרך/.test(alerts.join()), 'end of the line message');
assert.strictEqual(cell(r1, 'סטטוס'), 'נסגר');
assert.ok(vm.runInContext('typeof nextStepForSelectedRow', ctx) === 'function');

// === 2. dated notes
const now = new Date(2026, 11, 12, 10);
assert.strictEqual(ctx.datedNote('', 'ביקש לדחות', now), '12/12: ביקש לדחות', 'first note');
assert.strictEqual(ctx.datedNote('07/12: אישר לכה', '07/12: אישר לכה\\nביקש לדחות', now), '12/12: ביקש לדחות\\n07/12: אישר לכה', 'new line on top');
assert.strictEqual(ctx.datedNote('07/12: אישר לכה', '07/12: אישר לכה ביקש', now), '12/12: ביקש\\n07/12: אישר לכה', 'typed on the same line');
assert.strictEqual(ctx.datedNote('07/12: אישר לכה', '07/12: אישר לכה שקופה'.replace('לכה שקופה', 'לכא'), now), null, 'typo fix inside → untouched');
assert.strictEqual(ctx.datedNote('07/12: אישר לכה', '', now), null, 'cleared → untouched');
assert.strictEqual(ctx.datedNote('a', 'a', now), null, 'no change');
assert.strictEqual(ctx.datedNote('', '05/12: כבר עם תאריך', now), '05/12: כבר עם תאריך', 'own date kept');
assert.strictEqual(ctx.datedNote('', 'שורה 1\\nשורה 2', now), '12/12: שורה 1 · שורה 2', 'two new lines = one entry');
const r2 = order({});
editCell(r2, 'הערות פנימיות', 'התקשר לשאול', '');
assert.ok(/^\\d{2}\\/\\d{2}: התקשר לשאול$/.test(cell(r2, 'הערות פנימיות')), 'sheet: ' + cell(r2, 'הערות פנימיות'));
const before = cell(r2, 'הערות פנימיות');
editCell(r2, 'הערות פנימיות', before + '\\nשלח מידות', before);
assert.ok(/^\\d{2}\\/\\d{2}: שלח מידות\\n\\d{2}\\/\\d{2}: התקשר לשאול$/.test(cell(r2, 'הערות פנימיות')), 'sheet: ' + cell(r2, 'הערות פנימיות'));
const r2b = order({}); ctx.addInternalNote_(O, r2b, 'ראשונה'); ctx.addInternalNote_(O, r2b, 'שנייה');
assert.ok(/^\\d{2}\\/\\d{2}: שנייה\\n\\d{2}\\/\\d{2}: ראשונה/.test(cell(r2b, 'הערות פנימיות')), 'system notes: newest on top, dd/MM');

// === 3. delivery date email
const RW = r => O.rows[r - 1];
const r3 = order({}); set(r3, 'מחיר (₪)', 900);
editCell(r3, 'סטטוס', 'שולם', 'אושר');
assert.ok(cell(r3, 'תאריך אספקה') instanceof Date, 'estimate filled'); assert.ok(!Object.keys(P).some(k => k.startsWith('DUE_EDIT_')), 'estimate → nothing queued');
triggers = triggers.filter(t => t.getHandlerFunction() !== 'sendDueDateEmails');
editCell(r3, 'תאריך אספקה', new Date(2027, 0, 10), '');
const id3 = cell(r3, 'מספר הזמנה');
assert.ok(P['DUE_EDIT_' + id3], 'queued'); assert.strictEqual(triggers.filter(t => t.getHandlerFunction() === 'sendDueDateEmails').length, 1, 'one trigger');
assert.ok(triggers.find(t => t.getHandlerFunction() === 'sendDueDateEmails').ms >= 5 * 60000, '~5 minutes');
editCell(r3, 'תאריך אספקה', new Date(2027, 0, 12), '');
assert.strictEqual(triggers.filter(t => t.getHandlerFunction() === 'sendDueDateEmails').length, 1, 'still one trigger');
sent.length = 0;
assert.strictEqual(ctx.sendDueDateEmails(), 0, 'too fresh → not yet'); assert.strictEqual(sent.length, 0);
assert.strictEqual(triggers.filter(t => t.getHandlerFunction() === 'sendDueDateEmails').length, 1, 'rescheduled');
P['DUE_EDIT_' + id3] = String(Date.now() - 6 * 60000);
assert.strictEqual(ctx.sendDueDateEmails(), 1);
assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0].to, 'dana@gmail.com');
assert.ok(sent[0].subj.includes('תימסר') && sent[0].html.includes('השליח צפוי למסור') && !/עדכון/.test(sent[0].subj) && /12\\/01\\/2027/.test(sent[0].html), 'first email, final date only: ' + sent[0].subj);
assert.ok(/status\\.html#/.test(sent[0].html), 'status link');
assert.strictEqual(+cell(r3, 'תאריך אספקה שנשלח ללקוח'), +new Date(2027, 0, 12), 'told date saved'); assert.ok(!P['DUE_EDIT_' + id3], 'cleared');
assert.strictEqual(ctx.dueEmailKind(RW(r3)), null, 'same date → nothing');
set(r3, 'תאריך אספקה', new Date(2027, 0, 19));
assert.strictEqual(ctx.dueEmailKind(RW(r3)), 'changed');
sent.length = 0; assert.ok(ctx.dueDateEmail_(r3, false)); assert.ok(/^עדכון:/.test(sent[0].subj) && /התאריך עודכן/.test(sent[0].html), 'update email');
// before payment: no email; date typed before payment is sent at שולם
const r4 = order({ language: 'en' }); set(r4, 'מחיר (₪)', 900);
editCell(r4, 'תאריך אספקה', new Date(2027, 1, 1), '');
assert.strictEqual(ctx.dueEmailKind(RW(r4)), null, 'not paid → no email');
Object.keys(P).forEach(k => { if (k.startsWith('DUE_EDIT_')) P[k] = String(Date.now() - 6 * 60000); });
sent.length = 0; ctx.sendDueDateEmails(); assert.strictEqual(sent.length, 0, 'unpaid: nothing sent'); assert.ok(!P['DUE_EDIT_' + cell(r4, 'מספר הזמנה')], 'cleared');
editCell(r4, 'סטטוס', 'שולם', 'אושר');
assert.strictEqual(+cell(r4, 'תאריך אספקה'), +new Date(2027, 1, 1), 'own date kept at שולם');
assert.ok(P['DUE_EDIT_' + cell(r4, 'מספר הזמנה')], 'date typed before payment → queued at שולם');
P['DUE_EDIT_' + cell(r4, 'מספר הזמנה')] = String(Date.now() - 6 * 60000);
sent.length = 0; ctx.sendDueDateEmails(); assert.strictEqual(sent.length, 1); assert.ok(/will be delivered on/.test(sent[0].subj), 'English: ' + sent[0].subj);
// setting off
S.rows.forEach(r => { if (r[0] === 'מייל תאריך אספקה ללקוח') r[1] = 'לא'; });
editCell(r4, 'תאריך אספקה', new Date(2027, 1, 8), '');
P['DUE_EDIT_' + cell(r4, 'מספר הזמנה')] = String(Date.now() - 6 * 60000);
sent.length = 0; ctx.sendDueDateEmails(); assert.strictEqual(sent.length, 0, 'setting לא → nothing');
S.rows.forEach(r => { if (r[0] === 'מייל תאריך אספקה ללקוח') r[1] = 'כן'; });
const bad = H.map(() => ''); bad[col('סטטוס')] = 'בייצור'; bad[col('תאריך אספקה')] = new Date(2027, 0, 1); bad[col('אימייל')] = 'x';
assert.strictEqual(ctx.dueEmailKind(bad), null, 'no valid email');

// === 4. units
const row = o => H.map(h => o[h] === undefined ? '' : o[h]);
const rows = [row({ 'מספר הזמנה': 'A', 'מוצר': 'ספסל', 'סטטוס': 'שולם', 'כמות': 3, 'מחיר (₪)': 3000 }), row({ 'מספר הזמנה': 'B', 'מוצר': 'ספסל', 'סטטוס': 'חדש', 'כמות': 2 }),
  row({ 'מספר הזמנה': 'C', 'מוצר': 'ספסל', 'סטטוס': 'נמסר' }), row({ 'מספר הזמנה': 'D', 'מוצר': 'ספסל', 'סטטוס': 'בוטל', 'כמות': 5 })];
const c = ctx.countOrdersByProduct(rows)['ספסל'];
assert.deepStrictEqual([c.count, c.units, c.open, c.openUnits, c.work, c.workUnits, c.delivered, c.deliveredUnits], [3, 6, 1, 2, 1, 3, 1, 1], 'units by step');
const s = ctx.summarizeOrders(rows); assert.strictEqual(s.byProduct['ספסל'].units, 6);
ctx.showOrdersByProduct();
const T = sheets['הזמנות לפי מוצר'];
assert.deepStrictEqual(T.rows[0].slice(0, 3), ['מוצר', 'הזמנות', 'יחידות']);
ctx.showOrdersSummary();
assert.ok(sheets['סיכום הזמנות'].rows.some(r => r[0] === 'לפי מוצר (בלי בוטלו)' && r[1] === 'הזמנות · יחידות · סכום'), 'summary header');
assert.ok(sheets['סיכום הזמנות'].rows.some(r => / יח׳ · ₪/.test(String(r[1]))), 'summary line with units');

// === 5. morning email: 📞 + WhatsApp on late / waiting for payment / pickup lines only
const day = n => new Date(2026, 11, 12 + n);
const mrows = [
  row({ 'מספר הזמנה': 'SH-L', 'שם': 'דנה', 'טלפון': "'050-1234567", 'מוצר': 'ספסל', 'סטטוס': 'בייצור', 'תאריך אספקה': day(-2) }),
  row({ 'מספר הזמנה': 'SH-P', 'שם': 'רון', 'טלפון': '052-7654321', 'מוצר': 'מדף', 'סטטוס': 'אושר', 'תאריך אושר': day(-3) }),
  row({ 'מספר הזמנה': 'SH-K', 'שם': 'גל', 'טלפון': '054-1111111', 'מוצר': 'שולחן', 'סטטוס': 'מוכן למשלוח', 'אופן קבלה': 'איסוף עצמי', 'שפה': 'en' }),
  row({ 'מספר הזמנה': 'SH-W', 'שם': 'נוי', 'טלפון': '053-2222222', 'מוצר': 'מיטה', 'סטטוס': 'בייצור', 'תאריך אספקה': day(20) })];
const ms = ctx.morningSummary(mrows, new Date(2026, 11, 12, 7), 2, '', [], {});
const li = id => ms.html.split('<li').find(x => x.includes('>' + id) || x.includes(id + ' '));
assert.ok(/href="tel:0501234567">📞<\\/a>/.test(li('SH-L')) && /wa\\.me\\/972501234567/.test(li('SH-L')), 'late line: ' + li('SH-L'));
assert.ok(/tel:0527654321/.test(li('SH-P')) && /WhatsApp<\\/a>/.test(li('SH-P')), 'payment line');
assert.ok(/tel:0541111111/.test(li('SH-K')) && /about%20order%20SH-K/.test(li('SH-K')), 'pickup line, English message');
assert.ok(!/tel:053/.test(ms.html), 'in-work line: no links');
// === 6. estimated hour on the delivery date
const d14 = new Date(2027, 0, 10, 14, 0), d0 = new Date(2027, 0, 10);
assert.strictEqual(ctx.dueHour_(d14), '14:00'); assert.strictEqual(ctx.dueHour_(d0), '', 'midnight = no hour');
assert.ok(ctx.dueText_(d14).endsWith('10/01/2027 בשעה 14:00'), ctx.dueText_(d14)); assert.ok(!/בשעה/.test(ctx.dueText_(d0)));
assert.ok(/ at 14:00$/.test(ctx.dueText_(d14, true)));
const td = ctx.toDate_('20/12/2026 09:30'); assert.ok(td && td.getHours() === 9 && td.getMinutes() === 30 && td.getDate() === 20, 'text with hour');
assert.strictEqual(ctx.toDate_('20/12/2026').getHours(), 0);
assert.strictEqual(vm.runInContext('DUE_FORMAT', ctx), 'ddd dd/MM/yyyy HH:mm');
const r6 = order({}); set(r6, 'סטטוס', 'בייצור'); set(r6, 'תאריך אספקה', d0); set(r6, 'תאריך אספקה שנשלח ללקוח', d0);
assert.strictEqual(ctx.dueEmailKind(RW(r6)), null, 'same day, no hour → nothing new');
set(r6, 'תאריך אספקה', d14); assert.strictEqual(ctx.dueEmailKind(RW(r6)), 'changed', 'hour added → update');
sent.length = 0; assert.ok(ctx.dueDateEmail_(r6, false)); assert.ok(/בשעה 14:00/.test(sent[0].subj + sent[0].html), 'email shows the hour');
assert.strictEqual(ctx.dueEmailKind(RW(r6)), null, 'told with hour → nothing new');
const ms6 = ctx.morningSummary([row({ 'מספר הזמנה': 'SH-H', 'שם': 'נוי', 'מוצר': 'מיטה', 'סטטוס': 'בייצור', 'תאריך אספקה': new Date(2026, 11, 13, 11, 30) })], new Date(2026, 11, 12, 7), 2, '', [], {});
assert.ok(/מחר 11:30/.test(ms6.html), 'morning email: מחר 11:30');
// === 7. wait before the delivery-date message is a setting
assert.ok(S.rows.some(r => r[0] === 'הודעת תאריך אספקה אחרי (דקות)' && Number(r[1]) === 5), 'setting row, default 5');
assert.strictEqual(ctx.dueWaitMin(''), 5); assert.strictEqual(ctx.dueWaitMin('0'), 0); assert.strictEqual(ctx.dueWaitMin(12), 12); assert.strictEqual(ctx.dueWaitMin('abc'), 5); assert.strictEqual(ctx.dueWaitMin(-3), 5);
S.rows.forEach(r => { if (r[0] === 'הודעת תאריך אספקה אחרי (דקות)') r[1] = 0; });
const r7 = order({}); set(r7, 'סטטוס', 'בייצור'); sent.length = 0;
editCell(r7, 'תאריך אספקה', new Date(2027, 2, 3, 10, 0), '');
assert.strictEqual(sent.filter(x => x.to === 'dana@gmail.com').length, 1, '0 minutes → sent at once');
S.rows.forEach(r => { if (r[0] === 'הודעת תאריך אספקה אחרי (דקות)') r[1] = 2; });
triggers = triggers.filter(t => t.getHandlerFunction() !== 'sendDueDateEmails');
const r8 = order({}); set(r8, 'סטטוס', 'בייצור'); sent.length = 0;
editCell(r8, 'תאריך אספקה', new Date(2027, 2, 4), '');
const tg = triggers.find(t => t.getHandlerFunction() === 'sendDueDateEmails');
assert.ok(tg && tg.ms >= 2 * 60000 && tg.ms < 3 * 60000, '2 minutes → trigger ~2.5 min: ' + (tg && tg.ms));
assert.strictEqual(sent.length, 0, 'not yet');
// === 8. 'הודעת תאריך אספקה אחרי (דקות)' sits right under 'ערוץ: תאריך אספקה' (also when an older sheet had it at the end)
const SN = () => S.rows.map(r => r[0]);
assert.strictEqual(SN().indexOf('הודעת תאריך אספקה אחרי (דקות)'), SN().indexOf('ערוץ: תאריך אספקה') + 1, 'placed under the channel row');
const moved = S.rows.splice(SN().indexOf('הודעת תאריך אספקה אחרי (דקות)'), 1)[0]; moved[1] = 7; S.rows.push(moved);
ctx.setup();
assert.strictEqual(SN().indexOf('הודעת תאריך אספקה אחרי (דקות)'), SN().indexOf('ערוץ: תאריך אספקה') + 1, 'setup moves it back');
assert.strictEqual(S.rows.find(r => r[0] === 'הודעת תאריך אספקה אחרי (דקות)')[1], 7, 'value kept');
assert.strictEqual(SN().filter(x => x === 'הודעת תאריך אספקה אחרי (דקות)').length, 1, 'once');
// === diagnosis menu: dueDateCheck_ explains why nothing was sent
{ const rc = order({}); editCell(rc, 'סטטוס', 'שולם', 'אושר');
  set(rc, 'תאריך אספקה', ''); let L = ctx.dueDateCheck_(rc); assert.ok(L.some(l => l.startsWith('✗ אין תאריך')), L.join('|'));
  set(rc, 'תאריך אספקה', new Date(2027, 4, 5, 14, 0)); L = ctx.dueDateCheck_(rc);
  assert.ok(!L.some(l => l.startsWith('✗')), L.join('|')); assert.ok(L.some(l => l.startsWith('⚠') && l.includes('יישלח מייל')), L.join('|'));
  set(rc, 'אימייל', ''); L = ctx.dueDateCheck_(rc); assert.ok(L.some(l => l.startsWith('✗ עמודה "עדכונים')), L.join('|')); set(rc, 'אימייל', 'dana@gmail.com');
  set(rc, 'תאריך אספקה שנשלח ללקוח', new Date(2027, 4, 5, 14, 0)); L = ctx.dueDateCheck_(rc);
  assert.ok(L.some(l => l.startsWith('✗ התאריך הזה כבר נשלח')), L.join('|'));
  set(rc, 'תאריך אספקה שנשלח ללקוח', ''); set(rc, 'תאריך אספקה', 'יום רביעי\\n16/12/2026\\nבשעה 19'); L = ctx.dueDateCheck_(rc);
  assert.ok(!L.some(l => l.startsWith('✗')), L.join('|')); assert.ok(cell(rc, 'תאריך אספקה') instanceof Date || String(cell(rc, 'תאריך אספקה')).includes('2026'), 'text date fixed');
  set(rc, 'תאריך אספקה', 'מחר'); L = ctx.dueDateCheck_(rc); assert.ok(L.some(l => l.includes('"מחר"')), L.join('|'));
  set(rc, 'סטטוס', 'נמסר'); L = ctx.dueDateCheck_(rc); assert.ok(L.some(l => l.startsWith('✗ סטטוס')), L.join('|')); }
console.log('gas_mock_test24: all OK');
`);
