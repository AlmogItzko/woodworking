"""When the Sheet doesn't answer (and there is no saved copy), pages say 'couldn't load, try again' instead of
'product not found' / 'no products'; 'Try again' reloads and then the product shows. A wrong product link with a
working Sheet still says 'not found'. Hebrew and English, 390 and 1280. Text keeps its side margins."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'file:///home/claude/site/'
FILE_SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        # the example products, served as if the Sheet answered
        c0 = await b.new_context(); await c0.route('**/assets/site-data.js', lambda r: r.fulfill(body=FILE_SD, content_type='application/javascript'))
        pg = await c0.new_page(); await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(600)
        prods = await pg.evaluate('window.PRODUCTS'); await c0.close()
        errs = []
        for vw in (390, 1280):
            ctx = await b.new_context(viewport={'width': vw, 'height': 844}, is_mobile=vw < 600, has_touch=vw < 600)
            state = {'up': False}
            async def sheet(route):
                if state['up']: await route.fulfill(body=json.dumps({'ok': True, 'products': prods}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
                else: await route.abort()
            await ctx.route('https://script.google.com/**', sheet)
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            for pre, he in (('', True), ('en/', False)):
                state['up'] = False
                await pg.evaluate('localStorage.clear()') if pg.url.startswith('file') else None
                await pg.goto(BASE + pre + 'product.html#dining-table'); await pg.evaluate('localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(1200)
                h1 = (await pg.inner_text('h1')).strip()
                want = 'המוצר לא נטען' if he else 'The product didn’t load'
                check(h1 == want, f'{vw} {pre}product: Sheet down → «{h1}»')
                box = await pg.evaluate("(() => { const r = document.querySelector('[data-product-page] h1').getBoundingClientRect(); return [r.left, innerWidth - r.right]; })()")
                check(min(box) >= 12, f'{vw} {pre}product: message keeps side margins {box}')
                state['up'] = True
                await pg.click('[data-retry]'); await pg.wait_for_timeout(1500)
                h1 = (await pg.inner_text('h1')).strip()
                check(h1 and h1 != want and await pg.locator('[data-retry]').count() == 0, f'{vw} {pre}product: Try again → «{h1}»')
                for page in ('collection.html', 'index.html'):
                    state['up'] = False
                    await pg.evaluate('localStorage.clear()'); await pg.goto(BASE + pre + page); await pg.wait_for_timeout(1200)
                    t = await pg.inner_text('main')
                    check(('לא הצלחנו לטעון' if he else 'couldn’t load') in t and await pg.locator('[data-retry]').count() == 1, f'{vw} {pre}{page}: Sheet down → load message + one Try again')
                state['up'] = False
                await pg.evaluate('localStorage.clear()'); await pg.goto(BASE + pre + 'room.html'); await pg.wait_for_timeout(1200)
                opt = (await pg.inner_text('#rm-product')).strip()
                check(('לא נטענו' if he else 'didn’t load') in opt, f'{vw} {pre}room: «{opt}»')
                # Sheet working, wrong link: still 'not found'
                state['up'] = True
                await pg.evaluate('localStorage.clear()'); await pg.goto(BASE + pre + 'product.html#no-such-piece'); await pg.wait_for_timeout(1200)
                h1 = (await pg.inner_text('h1')).strip()
                check(h1 == ('המוצר לא נמצא' if he else 'Product not found'), f'{vw} {pre}wrong link, Sheet up → «{h1}»')
            await pg.screenshot(path=f'/home/claude/shots/load_fail_{vw}.png')
            await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
