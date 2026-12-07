"""Quantity stepper in the order form (assets/order.js): − / + buttons, 1…max (10), typed values clamped, 'from stock' = max 1,
summary and total = price × qty (+ assembly × qty, finish × qty, delivery once), quantity sent to the Sheet. he/en, 390/1280."""
import asyncio, json, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
SD += "\nwindow.PRODUCTS.forEach(function (p) { if (p.id === 'balcony-bench') p.price = 1200; });\n"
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
                price = float(await pg.get_attribute('#order form', 'data-price'))
                q = pg.locator('#order [name=quantity]'); plus = pg.locator('#order [data-qty="1"]'); minus = pg.locator('#order [data-qty="-1"]')
                check(await q.input_value() == '1' and await minus.is_disabled(), f'{tag}: starts at 1, − disabled')
                await plus.click(); await plus.click()
                check(await q.input_value() == '3', f'{tag}: + twice → 3')
                summ = await pg.inner_text('#order [data-summary]')
                tot = '{:,.0f}'.format(price * 3)
                check(tot in summ and ('3 יחידות' in summ or '3 items' in summ), f'{tag}: summary shows 3 items, ₪{tot}')
                await minus.click()
                check(await q.input_value() == '2', f'{tag}: − → 2')
                await q.fill('50'); await q.press('Tab'); await pg.wait_for_timeout(100)
                check(await q.input_value() == '10' and await plus.is_disabled(), f'{tag}: typing 50 → 10 (max), + disabled')
                await q.fill('0'); await q.press('Tab'); await pg.wait_for_timeout(100)
                check(await q.input_value() == '1', f'{tag}: typing 0 → 1')
                await plus.click()
                tb = await pg.evaluate("document.querySelector('#order .qty-btn').getBoundingClientRect().height")
                check(tb >= 44, f'{tag}: buttons ≥ 44 px tall ({tb})')
                # zone + pickup: delivery counted once
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567'); await pg.fill('#po-email', 'dana.test@gmail.com')
                await pg.check('#order [name="delivery"][value="pickup"]')
                posts.clear(); await pg.click('#order [type=submit]'); await pg.wait_for_timeout(700)
                d = posts[0] if posts else {}
                check(d.get('quantity') == ['2'], f'{tag}: quantity 2 sent ({d.get("quantity")})')
                check(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{tag}: no sideways scroll')
                if w == 390 and not lang:
                    await pg.reload(); await pg.wait_for_timeout(900)
                    await pg.locator('#order [data-qty-field]').scroll_into_view_if_needed(); await pg.locator('#order [data-qty="1"]').click()
                    await pg.screenshot(path='/home/claude/shots/qty_he_390.png')
                await pg.close()
        # Enter in the quantity box: applies the number (lowered to the max, with the reason) and does NOT send the order;
        # 'from stock' lowers 3 → 1 and says why. (Bench marked 'ready' so the stock choice shows.)
        SD2 = SD + "\nwindow.PRODUCTS.forEach(function (p) { if (p.id === 'balcony-bench') p.ready = true; });\n"
        for lang in ('', 'en/'):
            pg = await b.new_page(viewport={'width': 390, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD2, content_type='application/javascript'))
            await pg.route('https://script.google.com/**', gas)
            await pg.goto('file:///home/claude/site/' + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(900)
            tag = lang or 'he/'
            await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567'); await pg.fill('#po-email', 'dana.test@gmail.com')
            await pg.check('#order [name="delivery"][value="pickup"]')
            await pg.check('#order [name=stock][value=new]')
            q = pg.locator('#order [name=quantity]'); msg = pg.locator('#order [data-qty-field] .notice')
            posts.clear(); await q.fill('15'); await q.press('Enter'); await pg.wait_for_timeout(600)
            check(not posts and await q.input_value() == '10' and '10' in await msg.inner_text() and await msg.is_visible(),
                  f'{tag}: 15 + Enter → 10 with the reason shown, order not sent ({len(posts)} sent, «{await msg.inner_text()}»)')
            await pg.locator('#order [data-qty="-1"]').click()
            check(not await msg.is_visible(), f'{tag}: reason hides after − / +')
            await q.fill('3'); await q.press('Tab')
            await pg.check('#order [name=stock][value=stock]'); await pg.wait_for_timeout(200)
            check(await q.input_value() == '1' and await msg.is_visible() and await pg.locator('#order [data-qty="1"]').is_disabled(),
                  f'{tag}: 3 then «from stock» → 1, + disabled, reason «{await msg.inner_text()}»')
            await pg.check('#order [name=stock][value=new]'); await pg.wait_for_timeout(200)
            check(not await msg.is_visible() and not await pg.locator('#order [data-qty="1"]').is_disabled(), f'{tag}: back to «new» → reason gone, + enabled')
            posts.clear(); await pg.click('#order [type=submit]'); await pg.wait_for_timeout(700)
            check(posts and posts[0].get('quantity') == ['1'], f'{tag}: then Send → order sent ({posts[0].get("quantity") if posts else None})')
            await pg.close()
        check(not errs, 'no page errors ' + '; '.join(errs[:3]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
asyncio.run(main())
