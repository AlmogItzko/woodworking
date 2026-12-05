"""Phone number check: the order form refuses wrong or partial phone numbers with a clear message
(nothing is sent), accepts Israeli and international formats, and the order-status page says
'enter the full phone' for a partial one. Hebrew + English, 390px and 1280px (screenshots)."""
import asyncio, json
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
BASE = 'file:///home/claude/site/'
BAD = {  # value → expected message kind
    '050': 'short', '050-123456': 'short', '0501234': 'short', '12345': 'bad', '050-12345678': 'long',
    '03-12345678': 'long', 'abc1234567': 'chars', '050 123 456a': 'chars', '-------': 'short',
    '1234567890': 'bad', '545410844': 'bad', '0612345678': 'bad', '+1 23': 'short', '+972 54 541 084': 'short', '050+1234567': 'chars',
}
GOOD = ['050-1234567', '0501234567', '054 541 0844', '03-1234567', '02 6234567', '077-1234567', '+972 54-541-0844',
        '+972545410844', '00972545410844', '972545410844', '+972 (0)54 541 0844', '+44 20 7946 0958', '+1 (212) 555-0100']
MSG = {'he': {'short': 'חסרות ספרות', 'long': 'יותר מדי ספרות', 'chars': 'רק ספרות', 'bad': 'מספר טלפון תקין'},
       'en': {'short': 'missing digits', 'long': 'too many digits', 'chars': 'only contain digits', 'bad': 'valid phone number'}}

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for lang in ('', 'en/'):
            L = 'en' if lang else 'he'
            for w in (390, 1280):
                ctx = await b.new_context(viewport={'width': w, 'height': 900})
                await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                posts = []
                async def sheet(r):
                    if r.request.method == 'POST':
                        posts.append(r.request.post_data or '')
                        return await r.fulfill(body=json.dumps({'ok': True, 'id': 'SH-1'}), content_type='application/json')
                    if 'action=status' in r.request.url:
                        posts.append('status')
                        return await r.fulfill(body=json.dumps({'ok': False, 'reason': 'notfound'}), content_type='application/json')
                    await r.abort()
                await ctx.route('https://script.google.com/**', sheet)
                await ctx.route('https://fonts.**', lambda r: r.abort())
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto(BASE + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(900)
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-email', 'test.user@gmail.com')
                await pg.check('#order [name="delivery"][value="pickup"]')
                btn = pg.locator('#order [type=submit]')
                if w == 1280:
                    for v, kind in BAD.items():
                        await pg.fill('#po-phone', v); await btn.click(); await pg.wait_for_timeout(120)
                        err = await pg.locator('#po-phone-err').inner_text() if await pg.locator('#po-phone-err').count() else ''
                        inv = await pg.get_attribute('#po-phone', 'aria-invalid')
                        check(MSG[L][kind] in err and inv == 'true', f'{L} order: «{v}» refused ({kind}) → «{err}»')
                    check(not posts, f'{L} order: nothing sent while the phone is wrong')
                    for v in GOOD:
                        await pg.fill('#po-phone', v); await pg.wait_for_timeout(50)
                        res = await pg.evaluate("""() => { const f = document.getElementById('po-phone');
                            return getComputedStyle(document.getElementById('po-phone-err') || document.body).display === 'none' || !f.getAttribute('aria-invalid'); }""")
                        check(res, f'{L} order: «{v}» accepted while typing')
                # partial number → message shown under the field (screenshot), then a full one sends
                await pg.fill('#po-phone', '050-12345'); await btn.click(); await pg.wait_for_timeout(200)
                await pg.locator('#po-phone').scroll_into_view_if_needed()
                await pg.screenshot(path=f'/home/claude/shots/phone_{L}_{w}.png')
                focused = await pg.evaluate("document.activeElement.id")
                check(focused == 'po-phone', f'{L} {w}: focus moves to the phone field ({focused})')
                n = len(posts)
                await pg.fill('#po-phone', '050-1234567'); await btn.click(); await pg.wait_for_timeout(700)
                check(len(posts) == n + 1 and await pg.locator('.sent-box').count() == 1, f'{L} {w}: valid phone → order sent')

                # order status page
                await pg.goto(BASE + lang + 'status.html'); await pg.wait_for_timeout(500)
                await pg.fill('#st-id', 'SH-2026-0001'); await pg.fill('#st-phone', '0501'); await pg.click('#status-form button, form button')
                await pg.wait_for_timeout(200)
                st = await pg.inner_text('[data-status]')
                check(('המלא' in st or 'full phone' in st) and posts[-1] != 'status', f'{L} {w} status page: partial phone → «{st}», not sent')
                await pg.fill('#st-phone', '050-1234567'); await pg.click('#status-form button, form button'); await pg.wait_for_timeout(400)
                check(posts[-1] == 'status', f'{L} {w} status page: full phone → checked with the Sheet')
                await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
