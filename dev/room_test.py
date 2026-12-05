"""'See it in your room' (room.html): upload a room photo, choose a piece (3D model or photo), drag, keyboard, turn, true scale from a measured line. he/en, 390/1280."""
import asyncio
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
PHOTO = '/home/claude/site/photos/site/background.jpg'
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for lang, pre in (('he', ''), ('en', 'en/')):
            for vw in (390, 1280):
                pg = await b.new_page(viewport={'width': vw, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.goto(f'file:///home/claude/site/{pre}room.html#coffee-table'); await pg.wait_for_timeout(700)
                opt = await pg.evaluate("document.querySelector('#rm-product').selectedOptions[0].textContent")
                check(('קפה' in opt) or ('coffee' in opt.lower()), f'{lang} {vw}: piece from the link preselected: {opt}')
                check(await pg.locator('[data-room-piece] .face').count() > 10, f'{lang} {vw}: 3D model drawn')
                await pg.set_input_files('#rm-photo', PHOTO); await pg.wait_for_timeout(500)
                check(await pg.evaluate("!!document.querySelector('img.room-bg') && document.querySelector('img.room-bg').src.startsWith('blob:')"), f'{lang} {vw}: photo shown from the device (blob)')
                fb = await pg.evaluate("(() => { const c = document.querySelector('[data-room-canvas]').getBoundingClientRect(); let a = 1e9, z = -1e9, t = 1e9, u = -1e9; document.querySelectorAll('[data-room-piece] .face').forEach(f => { const b = f.getBoundingClientRect(); if (b.width) { a = Math.min(a, b.left); z = Math.max(z, b.right); t = Math.min(t, b.top); u = Math.max(u, b.bottom); } }); return [a - c.left, z - c.left, t - c.top, u - c.top, c.width, c.height]; })()")
                check(fb[0] >= 0 and fb[2] >= 0 and fb[1] <= fb[4] and (fb[1] - fb[0]) <= fb[4] * 0.6 and 0 < (fb[2] + fb[3]) / 2 < fb[5], f'{lang} {vw}: piece starts inside the photo, centred, not too big {[round(x) for x in fb]}')
                await pg.evaluate("document.documentElement.style.scrollBehavior='auto'; document.querySelector('[data-room-piece]').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(100)
                box = await pg.locator('[data-room-piece]').bounding_box()
                x0 = await pg.evaluate("parseFloat(document.querySelector('[data-room-piece]').style.left)")
                await pg.mouse.move(box['x'] + 1, box['y'] + 1 - 40); await pg.mouse.down(); await pg.mouse.move(box['x'] + 61, box['y'] - 39, steps=5); await pg.mouse.up()
                x1 = await pg.evaluate("parseFloat(document.querySelector('[data-room-piece]').style.left)")
                check(abs((x1 - x0) - 60) < 3, f'{lang} {vw}: drag moves the piece ({x0:.0f} → {x1:.0f})')
                await pg.focus('[data-room-piece]'); await pg.keyboard.press('ArrowLeft')
                x2 = await pg.evaluate("parseFloat(document.querySelector('[data-room-piece]').style.left)")
                check(abs((x1 - x2) - 10) < 1, f'{lang} {vw}: arrow key moves 10px')
                await pg.fill('#rm-turn', '60'); await pg.dispatch_event('#rm-turn', 'input')
                check('rotateY(60deg)' in await pg.evaluate("document.querySelector('.rig-room').style.transform"), f'{lang} {vw}: turn')
                # true scale: 200px line = 80 cm → 2.5 px/cm → the 110 cm table ≈ 275 px wide (before the turn)
                await pg.fill('#rm-turn', '0'); await pg.dispatch_event('#rm-turn', 'input')
                await pg.evaluate("document.querySelector('.room-scale').open = true")
                await pg.click('[data-measure]')
                await pg.evaluate("document.querySelector('[data-room-canvas]').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(100)
                cb = await pg.locator('[data-room-canvas]').bounding_box()
                await pg.mouse.click(cb['x'] + 20, cb['y'] + 30); await pg.mouse.click(cb['x'] + 220, cb['y'] + 30); await pg.wait_for_timeout(200)
                w = await pg.evaluate("(() => { const r = document.querySelector('.rig-room'); const t = r.style.transform; r.style.transform = 'none'; let a = 1e9, z = -1e9; document.querySelectorAll('[data-room-piece] .face').forEach(f => { const b = f.getBoundingClientRect(); if (b.width) { a = Math.min(a, b.left); z = Math.max(z, b.right); } }); r.style.transform = t; return z - a; })()")
                L = await pg.evaluate("(window.PRODUCTS.find(p => p.id === 'coffee-table').size || [])[0]")
                check(abs(w - L * 2.5) / (L * 2.5) < 0.08, f'{lang} {vw}: true scale: {L} cm → {w:.0f}px (expected {L*2.5:.0f})')
                check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f'{lang} {vw}: no horizontal scroll')
                await pg.evaluate("document.documentElement.style.scrollBehavior='auto'; document.querySelector('[data-room-canvas]').scrollIntoView({block:'center'})")
                await pg.fill('#rm-turn', '-35'); await pg.dispatch_event('#rm-turn', 'input'); await pg.wait_for_timeout(100)
                await pg.screenshot(path=f'/home/claude/shots/room-{lang}-{vw}.png')
                await pg.close()
        # product page links to it
        pg = await b.new_page(); await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await pg.goto('file:///home/claude/site/product.html#dining-table'); await pg.wait_for_timeout(500)
        check(await pg.get_attribute('[data-room-link]', 'href') == 'room.html#dining-table', 'product page link to room.html#id')
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
