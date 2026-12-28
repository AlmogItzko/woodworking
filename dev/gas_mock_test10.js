// Newsletter: send an update to everyone who agreed (Apps Script, mocked): 'פרסומת' subject, unsubscribe link + page, quota, no double sends, re-subscribe.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, 'gas_mock_test.js'), 'utf8');
src = src.slice(0, src.indexOf('ctx.setup();'));
eval(src + `
const props = {};
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) };
ctx.Utilities.getUuid = () => 'secret-123';
ctx.Utilities.computeHmacSha256Signature = (v, k) => { const c = require('crypto'); return [...c.createHmac('sha256', k).update(v).digest()].map(b => b > 127 ? b - 256 : b); };
ctx.ScriptApp.getService = () => ({ getUrl: () => 'https://script.google.com/macros/s/X/exec' });
let pageHtml = ''; ctx.HtmlService = { createHtmlOutput: h => { pageHtml = h; return { setTitle() { return this; }, setWidth() { return this; }, setHeight() { return this; } }; } };
let quota = 3; ctx.MailApp.getRemainingDailyQuota = () => quota;
const sent = []; const send0 = ctx.MailApp.sendEmail; ctx.MailApp.sendEmail = (to, subj, body, opts) => { sent.push({ to, subj, html: (opts || {}).htmlBody || '' }); quota--; };
ctx.setup();
const N = sheets['ניוזלטר'];
const sub = (email, lang) => ctx.doPost({ parameter: { 'form-name': 'newsletter', email, consent: 'yes', language: lang } });
sub('a@x.com', 'he'); sub('b@x.com', 'en'); sub('A@x.com', 'he'); sub('c@x.com', 'he');
// double opt-in: pending until the link in the email is clicked
assert.strictEqual(N.rows[1][2], 'ממתין לאישור'); assert.strictEqual(ctx.newsletterRecipients(N.rows.slice(1).map(r => r.concat(['', '', ''])), '').length, 0, 'pending get nothing');
assert.ok(sent.some(m => m.to === 'a@x.com' && /אישור הרשמה/.test(m.subj) && m.html.includes('action=confirm')), 'confirm email');
assert.ok(!ctx.confirmNewsletter_('a@x.com', 'bad').ok, 'bad token');
['a@x.com', 'b@x.com', 'c@x.com'].forEach(e => assert.ok(ctx.confirmNewsletter_(e, ctx.newsConfirmToken_(e)).ok));
assert.strictEqual(JSON.parse(sub('a@x.com', 'he').s).already, true, 'already on the list → no second email');
sent.length = 0; quota = 3;
N.rows.push([new Date(), 'old@x.com', 'כן', 'he', new Date()]);   // removed earlier
N.rows.push([new Date(), 'bad-email', 'כן', 'he', '']);
assert.strictEqual(N.rows.length, 1 + 3 + 2, 'no duplicate for A@x.com');
const rec = ctx.newsletterRecipients(N.rows.slice(1).map(r => r.concat(['', '', ''])), '').map(x => x.email).join(',');
assert.strictEqual(rec, 'a@x.com,b@x.com,c@x.com');
assert.throws(() => ctx.sendNewsletter({ title: '', body: 'x' }));
// test send: only to the owner
let r = ctx.sendNewsletter({ title: 'שולחן חדש', body: 'שורה 1\\n\\nשורה 2', link: 'https://site/p', title_en: 'New table', body_en: 'Hello', test: true });
assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0].to, 'owner@example.com'); assert.ok(/^פרסומת: /.test(sent[0].subj));
// real send with a daily quota of 3 → only up to quota - 5 … quota is small, so nothing should go; raise it
quota = 7; sent.length = 0;
r = JSON.parse(JSON.stringify(ctx.sendNewsletter({ title: 'שולחן חדש', body: 'שורה 1\\n\\nשורה 2', link: 'https://site/p', title_en: 'New table', body_en: 'Hello' })));
assert.deepStrictEqual(r, { sent: 2, left: 1 }, 'keeps 5 emails for orders');
assert.ok(sent.every(m => /^פרסומת/.test(m.subj)), 'subject starts with פרסומת');
const en = sent.find(m => m.to === 'b@x.com'); assert.ok(en && /New table/.test(en.subj) && /Unsubscribe/.test(en.html) && en.html.includes('dir="ltr"'), 'English version');
const he = sent.find(m => m.to === 'a@x.com'); assert.ok(/להסרה מרשימת התפוצה/.test(he.html) && he.html.includes('<p style="margin:0 0 12px">שורה 2</p>'), 'Hebrew + paragraphs');
const link = he.html.match(/href="([^"]*unsubscribe[.]html[?][^"]*)"/)[1].replace(/&amp;/g, '&');
assert.ok(link.startsWith('https://almogitzko.github.io/woodworking/unsubscribe.html?e=a%40x.com&t='), 'link goes to the site page, not script.google.com');
assert.ok(en.html.includes('woodworking/en/unsubscribe.html?'), 'English link → en/ page');
// next day: the rest only, not the same people twice
quota = 100; sent.length = 0;
r = JSON.parse(JSON.stringify(ctx.sendNewsletter({ title: 'שולחן חדש', body: 'x' })));
assert.deepStrictEqual(r, { sent: 1, left: 0 }); assert.strictEqual(sent[0].to, 'c@x.com');
// unsubscribe link: valid token removes; wrong token doesn't
const q = Object.fromEntries(new URL(link).searchParams);
// the site page calls ?action=unsubscribe&format=json
const js = (o) => JSON.parse(ctx.doGet({ parameter: Object.assign({ action: 'unsubscribe', format: 'json' }, o) }).s);
assert.strictEqual(js(Object.assign({}, q, { t: 'nope' })).ok, false, 'wrong token refused');
assert.ok(!(N.rows[1][4] instanceof Date), 'not removed by a wrong token');
// old links straight to the web app still work (HTML page)
ctx.doGet({ parameter: Object.assign({ action: 'unsubscribe' }, q, { t: 'nope' }) }); assert.ok(/לא תקין/.test(pageHtml));
assert.strictEqual(js(q).ok, true, 'valid token removes');
assert.ok(N.rows[1][4] instanceof Date, 'marked as removed');
sent.length = 0; ctx.sendNewsletter({ title: 'עוד עדכון', body: 'x' });
assert.ok(!sent.some(m => m.to === 'a@x.com'), 'removed people get nothing');
// joins again from the site → back on the list
sub('a@x.com', 'he'); assert.strictEqual(N.rows[1][4], '', 're-subscribed');
// manual removal from the menu (asked by reply / WhatsApp): selected rows 3-4 (b@x.com, c@x.com) + header row ignored
const nRem = ctx.newsletterRemoveRows_(N, 1, 4);
assert.strictEqual(nRem, 3, 'a, b, c rows counted (header skipped)');
assert.ok(N.rows[2][4] instanceof Date && N.rows[3][4] instanceof Date, 'b and c marked as removed');
sent.length = 0; ctx.sendNewsletter({ title: 'עדכון שלישי', body: 'x' });
assert.ok(!sent.some(m => ['a@x.com', 'b@x.com', 'c@x.com'].includes(m.to)), 'manually removed people get nothing');
console.log('gas_mock_test10: newsletter sending OK');
`);
