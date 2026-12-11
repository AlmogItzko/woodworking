# "Sending" animation: spinner in the button + moving bar while a form is being sent (he/en, 390/1280).
import asyncio
from playwright.async_api import async_playwright
sd = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
async def main():
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (390, 1280):
            for lang, pre in (('he', ''), ('en', 'en/')):
                pg = await b.new_page(viewport={'width': w, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
                async def gas(route):
                    await asyncio.sleep(2.5)
                    await route.fulfill(status=200, body='{"ok":true,"id":"SH-2026-0012"}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
                await pg.route('https://script.google.com/**', gas)
                await pg.goto('file:///home/claude/site/' + pre + 'product.html#wall-shelf'); await pg.wait_for_timeout(700)
                await pg.click('a[href="#order"]'); await pg.wait_for_timeout(400)
                await pg.fill('#po-name', 'Dana'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'dana.test@gmail.com')
                await pg.check('#order [name="delivery"][value="pickup"]')
                if await pg.is_visible('#po-color'): await pg.fill('#po-color', 'RAL 9010')  # colour is required for solid paint
                await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(500)
                st = await pg.evaluate("""() => { const b = document.querySelector('#order button[type=submit]'), s = document.querySelector('#order [data-status]');
                  const bs = getComputedStyle(b, '::before'), ss = getComputedStyle(s, '::after');
                  return { busy: b.getAttribute('aria-busy'), disabled: b.disabled, spin: bs.animationName, w: bs.width, state: s.dataset.state, bar: ss.animationName, barH: ss.height }; }""")
                print(lang, w, st)
                if not (st['busy'] == 'true' and st['spin'] == 'send-spin' and st['state'] == 'sending' and st['bar'] == 'send-bar'): ok = False
                el = await pg.query_selector('#order button[type=submit]')
                await el.scroll_into_view_if_needed()
                box = await el.bounding_box()
                await pg.screenshot(path=f'/home/claude/shots/sending-{lang}-{w}.png', clip={'x': 0, 'y': max(0, box['y'] - 250), 'width': w, 'height': 460})
                await pg.wait_for_timeout(2600)
                done = await pg.evaluate("!!document.querySelector('.sent-box')")
                print('  sent box shown:', done, '| errors:', errs)
                if not done or errs: ok = False
                await pg.close()
        # reduced motion: indicator stays visible, but does not move
        pg = await b.new_page(viewport={'width': 390, 'height': 900}, reduced_motion='reduce')
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
        async def slow(route):
            await asyncio.sleep(2)
            await route.fulfill(status=200, body='{"ok":true}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        await pg.route('https://script.google.com/**', slow)
        await pg.goto('file:///home/claude/site/product.html#wall-shelf'); await pg.wait_for_timeout(700)
        await pg.click('a[href="#order"]'); await pg.wait_for_timeout(300)
        await pg.fill('#po-name', 'Dana'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'dana.test@gmail.com'); await pg.check('#order [name="delivery"][value="pickup"]')
        if await pg.is_visible('#po-color'): await pg.fill('#po-color', 'RAL 9010')
        await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(300)
        rm = await pg.evaluate("getComputedStyle(document.querySelector('#order button[type=submit]'),'::before').animationName")
        print('reduced motion spinner animation:', rm)
        if rm != 'none': ok = False
        await b.close()
    print('SENDING TEST', 'PASSED' if ok else 'FAILED')
asyncio.run(main())
