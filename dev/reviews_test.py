"""Home page: 'חדש בסדנה' hidden when no product is marked new; 'ממליצים עלינו' shows the approved
recommendations from the Sheet (settings.reviews: stars, text, name, month, photo, average) and a form
(name, 1-5 stars, text, one photo, consent) that posts form-name=review to the Sheet. Hebrew + English, 390 + 1280."""
import asyncio, json, base64, struct, zlib
from playwright.async_api import async_playwright
BASE = 'file:///home/claude/site/'
FILE_SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
fails = []
def need(c, m):
    print(('OK  ' if c else 'FAIL') + ' ' + m)
    if not c: fails.append(m)
def png(w, h):
    raw = b''.join(b'\x00' + b'\x80\x40\x20' * w for _ in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
REVIEWS = [{'name': 'דנה', 'stars': 5, 'text': 'ספסל מדהים, עבודה מדויקת.\nממליצה!', 'photo': 'https://lh3.googleusercontent.com/d/abc=w800', 'date': '2026-12'},
           {'name': 'Yossi', 'stars': 4, 'text': 'Beautiful bed <b>not bold</b>', 'photo': '', 'date': '2026-11'}]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        c0 = await b.new_context(); await c0.route('**/assets/site-data.js', lambda r: r.fulfill(body=FILE_SD, content_type='application/javascript'))
        pg = await c0.new_page(); await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(600)
        prods = await pg.evaluate('window.PRODUCTS'); await c0.close()
        none_new = [dict(x, isNew=False) for x in prods]
        for case, plist, revs in (('new+reviews', prods, REVIEWS), ('no-new, no reviews', none_new, [])):
            for vw in (390, 1280):
                ctx = await b.new_context(viewport={'width': vw, 'height': 900})
                posts = []
                def make(plist, revs, posts):
                  async def handle(route):
                    if route.request.method == 'POST':
                        posts.append(route.request.post_data or '')
                        return await route.fulfill(body='{"ok":true}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
                    await route.fulfill(body=json.dumps({'ok': True, 'products': plist, 'settings': {'ordersOpen': True, 'reviews': revs}}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
                  return handle
                await ctx.route('https://script.google.com/**', make(plist, revs, posts))
                await ctx.route('https://lh3.googleusercontent.com/**', lambda r: r.fulfill(body=png(40, 30), content_type='image/png'))
                pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                for pre in ('', 'en/'):
                    await pg.goto(BASE + pre + 'index.html'); await pg.evaluate('try{localStorage.clear()}catch(e){}')
                    await pg.reload(); await pg.wait_for_timeout(800)
                    tag = f'{case} {pre or "he/"} {vw}'
                    new_shown = await pg.evaluate("!document.getElementById('products').hidden")
                    need(new_shown == any(x.get('isNew') for x in plist), f'{tag}: "new" section shown = {new_shown}')
                    cards = await pg.evaluate("[...document.querySelectorAll('.rev-card')].map(c=>[c.querySelector('.rev-stars').textContent,c.querySelector('.rev-stars').getAttribute('aria-label'),c.querySelector('.rev-text').textContent,c.querySelector('.rev-meta').textContent,!!c.querySelector('img')])")
                    need(len(cards) == len(revs), f'{tag}: {len(cards)} cards')
                    if revs:
                        need(cards[0][0] == '★★★★★' and cards[1][0] == '★★★★☆', f'{tag}: stars {cards[0][0]} {cards[1][0]}')
                        need(cards[0][1] in ('5 מתוך 5', '5 out of 5'), f'{tag}: stars label {cards[0][1]}')
                        need(cards[1][2] == 'Beautiful bed <b>not bold</b>', f'{tag}: text is escaped')
                        need(cards[0][4] and not cards[1][4], f'{tag}: photo only where given')
                        need(('דצמבר 2026' in cards[0][3]) if not pre else ('December 2026' in cards[0][3]), f'{tag}: month {cards[0][3]}')
                        if not pre:
                            # English name on the Hebrew page: the name/month line stays right-to-left like the others
                            dirs = await pg.evaluate("[...document.querySelectorAll('.rev-meta')].map(m=>getComputedStyle(m).direction)")
                            need(dirs == ['rtl', 'rtl'], f'{tag}: name/month lines right-to-left {dirs}')
                        summ = await pg.evaluate("(e=>e.hidden?'':e.textContent)(document.querySelector('[data-rev-summary]'))")
                        need('4.5' in summ and ('2 המלצות' in summ or '2 recommendations' in summ), f'{tag}: summary {summ}')
                    empty = await pg.evaluate("!document.querySelector('[data-rev-empty]').hidden")
                    need(empty == (not revs), f'{tag}: empty note = {empty}')
                    over = await pg.evaluate('document.documentElement.scrollWidth > innerWidth')
                    need(not over, f'{tag}: no sideways scroll')
                    if vw == 390 and not pre and revs: await pg.locator('#reviews').screenshot(path='/home/claude/shots/reviews_he_390.png')
                    if vw == 1280 and not pre and revs: await pg.locator('#reviews').screenshot(path='/home/claude/shots/reviews_he_1280.png')
                    # form
                    if case == 'new+reviews':
                        await pg.click('#reviews summary'); await pg.wait_for_timeout(150)
                        await pg.click('.rev-form button[type=submit]'); await pg.wait_for_timeout(150)
                        shown = await pg.evaluate("[...document.querySelectorAll('.rev-form .field-error')].filter(e=>!e.hidden).map(e=>e.id)")
                        need(shown == ['rev-name-err', 'rev-stars-err', 'rev-text-err', 'rev-consent-err'], f'{tag}: empty form → errors {shown}')
                        focused = await pg.evaluate('document.activeElement.id'); need(focused == 'rev-name', f'{tag}: focus on first error {focused}')
                        need(not posts, f'{tag}: nothing sent')
                        await pg.fill('#rev-name', 'רונית'); await pg.click('label[for=rev-s4]')
                        on = await pg.evaluate("[...document.querySelectorAll('[data-star].on')].length"); need(on == 4, f'{tag}: 4 stars lit ({on})')
                        await pg.fill('#rev-text', 'שולחן מעולה, בדיוק כמו שרצינו')
                        cnt = await pg.text_content('[data-rev-count]'); need(cnt == '29/600', f'{tag}: counter {cnt}')
                        await pg.set_input_files('#rev-photo', files=[{'name': 'big.png', 'mimeType': 'image/png', 'buffer': png(3200, 2400)}])
                        await pg.wait_for_timeout(1200)
                        prev = await pg.evaluate("(i=>[i.hidden,i.naturalWidth,i.naturalHeight])(document.querySelector('[data-rev-preview]'))")
                        need(prev == [False, 1600, 1200], f'{tag}: photo shrunk to 1600 px {prev}')
                        await pg.check('.rev-form input[name=consent]')
                        await pg.click('.rev-form button[type=submit]'); await pg.wait_for_timeout(500)
                        need(len(posts) == 1, f'{tag}: sent once')
                        if posts:
                            from urllib.parse import parse_qs
                            q = parse_qs(posts[-1])
                            need(q.get('form-name') == ['review'] and q.get('stars') == ['4'] and q.get('name') == ['רונית'] and q.get('consent') == ['yes'], f'{tag}: fields {sorted(q)}')
                            need(q.get('photo', [''])[0].startswith('data:image/jpeg;base64,'), f'{tag}: photo as JPEG')
                            need(q.get('language') == (['en'] if pre else ['he']), f'{tag}: language')
                        st = await pg.evaluate("(s=>[s.dataset.state,s.textContent])(document.querySelector('.rev-form [data-status]'))")
                        need(st[0] == 'ok' and ('תודה' in st[1] or 'Thank you' in st[1]), f'{tag}: thank-you {st}')
                        cleared = await pg.evaluate("[document.querySelector('#rev-name').value, document.querySelectorAll('[data-star].on').length, document.querySelector('[data-rev-preview]').hidden]")
                        need(cleared == ['', 0, True], f'{tag}: form cleared {cleared}')
                        if vw == 390 and not pre: await pg.locator('#reviews').screenshot(path='/home/claude/shots/reviews_form_he_390.png')
                        posts.clear()
                need(not errs, f'{case} {vw}: no page errors {errs}')
                await ctx.close()
        # slow Sheet: 'still sending' line, then the answer; Send right after choosing a big photo still sends the photo
        for pre in ('', 'en/'):
            ctx = await b.new_context(viewport={'width': 390, 'height': 900}); posts = []
            async def slow(route):
                if route.request.method == 'POST':
                    posts.append(route.request.post_data or ''); await asyncio.sleep(2.5)
                    return await route.fulfill(body='{"ok":true}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
                await route.fulfill(body=json.dumps({'ok': True, 'products': prods, 'settings': {'ordersOpen': True, 'reviews': []}}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
            await ctx.route('https://script.google.com/**', slow)
            pg = await ctx.new_page(); await pg.goto(BASE + pre + 'index.html'); await pg.wait_for_timeout(800)
            await pg.click('#reviews summary'); await pg.evaluate("document.querySelector('.rev-form')._slowMs = 800")
            await pg.fill('#rev-name', 'Dana'); await pg.click('label[for=rev-s5]'); await pg.fill('#rev-text', 'Great bench, very solid work')
            await pg.check('.rev-form input[name=consent]')
            await pg.set_input_files('#rev-photo', files=[{'name': 'huge.png', 'mimeType': 'image/png', 'buffer': png(4000, 3000)}])
            await pg.click('.rev-form button[type=submit]'); await pg.wait_for_timeout(1500)
            st = await pg.evaluate("(s=>[s.dataset.state,s.textContent,document.querySelector('.rev-form button[type=submit]').disabled])(document.querySelector('.rev-form [data-status]'))")
            need(st[0] == 'sending' and ('עדיין שולחים' in st[1] or 'Still sending' in st[1]) and st[2], f'{pre or "he/"} slow: still-sending line {st}')
            await pg.wait_for_timeout(3000)
            st = await pg.evaluate("(s=>[s.dataset.state,document.querySelector('.rev-form button[type=submit]').disabled])(document.querySelector('.rev-form [data-status]'))")
            need(st == ['ok', False], f'{pre or "he/"} slow: then thank-you, button back {st}')
            need(len(posts) == 1 and 'photo=data%3Aimage%2Fjpeg' in posts[0], f'{pre or "he/"} big photo chosen just before Send is sent')
            await ctx.close()
        await b.close()
    print('FAILS:', len(fails))
    if fails: raise SystemExit(1)
asyncio.run(main())
