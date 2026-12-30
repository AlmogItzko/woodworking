// Recommendations from the site (Apps Script, mocked): form-name=review saved in tab 'המלצות' with 'לפרסם' = לא,
// photo (data URL) saved to Drive and shared by link, owner email; only 'כן' rows go to the site (action=products → settings.reviews).
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
ctx.Utilities.base64Decode = b => Buffer.from(b, 'base64');
ctx.Utilities.newBlob = (bytes, type, name) => ({ bytes, type, name });
ctx.Utilities.formatDate = (d, tz, f) => f === 'yyyy-MM' ? d.toISOString().slice(0, 7) : d.toISOString().slice(0, 10);
const saved = [], shared = [];
const revFolder = { createFile: b => { saved.push(b); return { setSharing: (a, p) => shared.push([a, p]), getUrl: () => 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456/view' }; } };
ctx.DriveApp.Access = { ANYONE_WITH_LINK: 'link', PRIVATE: 'private' }; ctx.DriveApp.Permission = { VIEW: 'view', NONE: 'none' };
ctx.DriveApp.getFileById = id => ({ setSharing: (a, p) => shared.push([a, p, id]) });
ctx.reviewsFolder_ = () => revFolder;
const mails = []; ctx.MailApp.sendEmail = m => mails.push(m);
ctx.setup();
const sh = ss.getSheetByName('המלצות'); assert.ok(sh, 'tab created');
assert.strictEqual(sh.rows[0].join('|'), 'תאריך|שם|דירוג|המלצה|תמונה|לפרסם|שפה|הערות');
const post = p => JSON.parse(ctx.doPost({ parameter: Object.assign({ 'form-name': 'review' }, p) }).s);
// bad input
assert.strictEqual(post({ name: '', stars: '5', text: 'מעולה מעולה מעולה', consent: 'yes' }).field, 'name');
assert.strictEqual(post({ name: 'דנה', stars: '6', text: 'מעולה מעולה מעולה', consent: 'yes' }).field, 'stars');
assert.strictEqual(post({ name: 'דנה', stars: '5', text: 'קצר', consent: 'yes' }).field, 'text');
assert.strictEqual(post({ name: 'דנה', stars: '5', text: 'מעולה מעולה מעולה' }).field, 'consent');
assert.strictEqual(sh.rows.length, 1, 'nothing saved');
// good, with photo
const jpg = 'data:image/jpeg;base64,' + Buffer.from('fakejpegdata').toString('base64');
assert.ok(post({ name: 'דנה', stars: '5', text: 'ספסל מדהים, עבודה מדויקת ושירות מעולה!', consent: 'yes', photo: jpg, language: 'he' }).ok);
assert.strictEqual(sh.rows.length, 2); const r = sh.rows[1];
assert.strictEqual(r[1], 'דנה'); assert.strictEqual(r[2], 5); assert.strictEqual(r[5], 'לא', 'waits for approval');
assert.ok(r[4].includes('/file/d/')); assert.strictEqual(saved[0].type, 'image/jpeg'); assert.strictEqual(shared.length, 0, 'photo stays private until approved');
assert.strictEqual(mails.length, 1); assert.ok(mails[0].subject.includes('★★★★★') && mails[0].htmlBody.includes('לפרסם'));
// formula-looking text is kept as text; wrong photo type is noted, review still saved
assert.ok(post({ name: '=HACK()', stars: '3', text: '+ טוב מאוד בסך הכל', consent: 'yes', photo: 'data:text/html;base64,AAAA' }).ok);
assert.strictEqual(sh.rows[2][1], "'=HACK()"); assert.ok(sh.rows[2][3].startsWith("'+")); assert.ok(sh.rows[2][7].includes('JPG/PNG'));
// site gets only approved ones, newest first
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.publicReviews_())), []);
sh.rows[1][5] = 'כן'; sh.rows[1][0] = new Date(2026, 10, 3);
// approving shares the photo; back to לא makes it private again (edit in the 'המלצות' tab)
ctx.onStatusEdit({ range: sh.getRange(2, 6), value: 'כן' });
assert.deepStrictEqual(shared[shared.length - 1].slice(0, 2), ['link', 'view'], 'shared on approval');
sh.rows[1][5] = 'לא'; ctx.onStatusEdit({ range: sh.getRange(2, 6), value: 'לא' }); assert.deepStrictEqual(shared[shared.length - 1].slice(0, 2), ['private', 'none']);
sh.rows[1][5] = 'כן';
// name with a link refused; more than 10 reviews in 6 hours refused
assert.strictEqual(post({ name: 'www.spam.com', stars: '5', text: 'מעולה מעולה מעולה', consent: 'yes' }).field, 'name');

sh.rows.push([new Date(2026, 11, 10), 'יוסי', 4, 'מיטה יפהפייה לילדים', '', 'כן', 'he', '']);
const pub = JSON.parse(JSON.stringify(ctx.publicReviews_()));
assert.deepStrictEqual(pub.map(x => x.name), ['יוסי', 'דנה']);
assert.strictEqual(pub[1].photo, 'https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456=w800');
assert.strictEqual(pub[0].photo, ''); assert.strictEqual(pub[0].stars, 4); assert.strictEqual(pub[0].date, '2026-12');
const g = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s);
assert.strictEqual(g.settings.reviews.length, 2, 'reviews go to the site with the products');
// limits need a working cache (the base mock's cache keeps nothing)
const store = {}; ctx.CacheService = { getScriptCache: () => ({ get: k => store[k] === undefined ? null : store[k], put: (k, v) => { store[k] = v; }, remove: k => { delete store[k]; } }) };
let lim = null; for (let i = 0; i < 12 && !lim; i++) { const j = post({ name: 'אורח', stars: '4', text: 'בדיקה של הגבלה כמות', consent: 'yes' }); if (j.limit) lim = i; }
assert.ok(lim !== null && lim <= 10, 'review limit ' + lim);
// orders: 3 per phone per hour, then refused (no WhatsApp / email for the 4th)
const ord = ph => JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'בדיקה', phone: ph, product: 'ספסל', product_id: 'balcony-bench' } }).s);
for (let i = 0; i < 3; i++) assert.ok(ord('0507771111').ok, 'order ' + i);
assert.strictEqual(ord('0507771111').limit, true, '4th order from the same phone refused');
assert.ok(ord('0507772222').ok, 'another phone still fine');
// order name: link or too long refused
assert.strictEqual(JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'דנה bit.ly/x', phone: '0507773333' } }).s).field, 'name');
assert.strictEqual(JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'א'.repeat(41), phone: '0507773333' } }).s).reason, 'long');
// status lookups: 10 per phone per hour
let st = null; for (let i = 0; i < 12 && !st; i++) { const j = JSON.parse(ctx.doGet({ parameter: { action: 'status', id: 'SH-2026-9' + i, phone: '0507779999' } }).s); if (j.reason === 'limit') st = i; }
assert.strictEqual(st, 10, 'status limit after 10');
// coupon guessing: 30 wrong codes per hour (whole site), then all coupon checks wait
let cl = null; for (let i = 0; i < 35 && !cl; i++) { const j = JSON.parse(ctx.doGet({ parameter: { action: 'coupon', code: 'GUESS' + i } }).s); if (j.reason === 'limit') cl = i; }
assert.strictEqual(cl, 30, 'coupon limit after 30 wrong codes');
// server errors: no details to the browser
const keepS = ctx.saveOrder_; ctx.saveOrder_ = () => { throw new Error('Sheet "הזמנות" exploded at row 7'); };
const er = JSON.parse(ctx.doPost({ parameter: { 'form-name': 'order', name: 'x', phone: '0501231234' } }).s); ctx.saveOrder_ = keepS;
assert.deepStrictEqual(er, { ok: false, error: 'server' });
// Turnstile: with TURNSTILE_SECRET set, a form without a valid token is refused before anything is saved
const PP = {}; const keepP = ctx.PropertiesService; ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => PP[k] === undefined ? null : PP[k], setProperty: (k, v) => { PP[k] = v; }, deleteProperty: k => { delete PP[k]; } }) };
PP.TURNSTILE_SECRET = 'sec'; const keepU = ctx.UrlFetchApp, ver = [];
ctx.UrlFetchApp = { fetch: (u, o) => { ver.push([u, o.payload]); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ success: o.payload.response === 'good' }) }; } };
assert.strictEqual(JSON.parse(ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'z@gmail.com', consent: 'yes' } }).s).captcha, true, 'no token');
assert.strictEqual(JSON.parse(ctx.doPost({ parameter: { 'form-name': 'newsletter', email: 'z@gmail.com', consent: 'yes', 'cf-turnstile-response': 'bad' } }).s).captcha, true, 'bad token');
assert.ok(ver[0][0].includes('challenges.cloudflare.com/turnstile/v0/siteverify') && ver[0][1].secret === 'sec');
ctx.UrlFetchApp = keepU; ctx.PropertiesService = keepP;
// === shipping price is computed by the Sheet from the site's zones, not taken from the browser (security 30/12)
{ const keepU = ctx.UrlFetchApp; let siteUp = true;
  const SD = require('fs').readFileSync(require('path').join(__dirname, '../assets/site-data.js'), 'utf8').replace('freeAbove: null', 'freeAbove: 3000');
  ctx.UrlFetchApp = { fetch: (u) => ({ getResponseCode: () => siteUp && u.endsWith('assets/site-data.js') ? 200 : 500, getContentText: () => SD }) };
  delete store['rl_shipTable']; ctx.CacheService.getScriptCache().remove('shipTable');
  const N = []; const sf = (p, pickup, sub, cp) => { N.length = 0; return ctx.shippingFor_(p, pickup, sub || 0, cp || null, N); };
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '49' }, false), 49); assert.strictEqual(N.length, 0);
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '-500' }, false), 49); assert.ok(N[0].includes('-500'), 'tampered value noted');
  assert.strictEqual(sf({ shipping_zone: 'north', shipping_price: '0' }, false), 49);
  assert.strictEqual(sf({ shipping_zone: 'pickup', shipping_price: '0' }, true), 0);
  assert.strictEqual(sf({ shipping_zone: 'moon', shipping_price: '0' }, false), ''); assert.ok(N[0].includes('לא מוכר'));
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '0' }, false, 3500), 0, 'free above 3000');
  const freeShip = { c: { code: 'SHIP', type: 'משלוח חינם', value: '', active: 'כן' } };
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '0' }, false, 500, freeShip), 0, 'free-shipping coupon');
  ctx.CacheService.getScriptCache().remove('shipTable'); siteUp = false;
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '-5' }, false), ''); assert.ok(N[0].includes('לא תקינים'));
  assert.strictEqual(sf({ shipping_zone: 'center', shipping_price: '49' }, false), 49); assert.ok(N[0].includes('לא נבדקו'));
  ctx.UrlFetchApp = keepU; }
console.log('gas_mock_test27: all OK');
`);
