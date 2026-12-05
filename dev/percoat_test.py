"""Finish list from the Sheet + one price per coat (perCoat): product page line, order form dropdowns (price on the coats choice),
summary row and the totals sent (1 coat = price, 2 coats = twice). he/en, 390/1280."""
import asyncio, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
SD += """
window.PRODUCTS.forEach(function (p) { if (p.id === 'balcony-bench') { p.finishes = [{ key: 'f1', name: 'Solid colour', name_he: 'צבע אטום', price: 150 }, { key: 'f2', name: 'Clear lacquer', name_he: 'לכה שקופה', price: 150 }]; p.layer2Price = 150; p.perCoat = true; } });
"""
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        posts, errs = [], []
        async def gas(route):
            posts.append(urllib.parse.parse_qs(route.request.post_data or ''))
            await route.fulfill(body='{"ok":true,"id":"SH-1"}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        for lang in ('', 'en/'):
            for w in (390, 1280):
                tag = f'{lang or "he/"} {w}'
                pg = await b.new_page(viewport={'width': w, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.route('https://script.google.com/**', gas)
                await pg.goto('file:///home/claude/site/' + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(900)
                spec = await pg.inner_text('[data-p="finish"]')
                check(('צבע אטום · לכה שקופה' in spec or 'Solid colour · Clear lacquer' in spec) and '150' in spec and ('לשכבה' in spec or 'per coat' in spec) and '+₪150 (' not in spec, f'{tag}: product line «{spec}»')
                fopts = await pg.locator('#order [name=finish] option').all_inner_texts()
                lopts = await pg.locator('#order [name=layers] option').all_inner_texts()
                check(not any('150' in o for o in fopts), f'{tag}: finishes without price {fopts}')
                check('150' in lopts[0] and '300' in lopts[1], f'{tag}: coats with price {lopts}')
                await pg.select_option('#order [name=finish]', 'f2'); await pg.select_option('#order [name=layers]', '2'); await pg.wait_for_timeout(150)
                summ = await pg.inner_text('#order .order-summary') if await pg.locator('#order .order-summary').count() else await pg.inner_text('#order')
                check('300' in summ and ('לכה שקופה · 2 שכבות' in summ or 'Clear lacquer · Two coats' in summ), f'{tag}: summary row shows 2 coats = ₪300')
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567'); await pg.fill('#po-email', 'dana.test@gmail.com')
                await pg.check('#order [name="delivery"][value="pickup"]')
                posts.clear(); await pg.click('#order [type=submit]'); await pg.wait_for_timeout(700)
                d = posts[0] if posts else {}
                check(d.get('finish') == ['f2'] and d.get('layers') == ['2'] and d.get('finish_extra') == ['300'], f'{tag}: sent finish f2, 2 coats, extra 300 ({d.get("finish")}, {d.get("layers")}, {d.get("finish_extra")})')
                await pg.close()
        check(not errs, 'no page errors ' + '; '.join(errs[:3]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
asyncio.run(main())
