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
ctx.DriveApp.Access = { ANYONE_WITH_LINK: 'link' }; ctx.DriveApp.Permission = { VIEW: 'view' };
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
assert.ok(r[4].includes('/file/d/')); assert.strictEqual(saved[0].type, 'image/jpeg'); assert.deepStrictEqual(shared[0], ['link', 'view']);
assert.strictEqual(mails.length, 1); assert.ok(mails[0].subject.includes('★★★★★') && mails[0].htmlBody.includes('לפרסם'));
// formula-looking text is kept as text; wrong photo type is noted, review still saved
assert.ok(post({ name: '=HACK()', stars: '3', text: '+ טוב מאוד בסך הכל', consent: 'yes', photo: 'data:text/html;base64,AAAA' }).ok);
assert.strictEqual(sh.rows[2][1], "'=HACK()"); assert.ok(sh.rows[2][3].startsWith("'+")); assert.ok(sh.rows[2][7].includes('JPG/PNG'));
// site gets only approved ones, newest first
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.publicReviews_())), []);
sh.rows[1][5] = 'כן'; sh.rows[1][0] = new Date(2026, 10, 3);
sh.rows.push([new Date(2026, 11, 10), 'יוסי', 4, 'מיטה יפהפייה לילדים', '', 'כן', 'he', '']);
const pub = JSON.parse(JSON.stringify(ctx.publicReviews_()));
assert.deepStrictEqual(pub.map(x => x.name), ['יוסי', 'דנה']);
assert.strictEqual(pub[1].photo, 'https://lh3.googleusercontent.com/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456=w800');
assert.strictEqual(pub[0].photo, ''); assert.strictEqual(pub[0].stars, 4); assert.strictEqual(pub[0].date, '2026-12');
const g = JSON.parse(ctx.doGet({ parameter: { action: 'products' } }).s);
assert.strictEqual(g.settings.reviews.length, 2, 'reviews go to the site with the products');
console.log('gas_mock_test27: all OK');
`);
