"""'Where is my order?' page (status.html): order number + phone → step list; not found; hash prefill; footer link; he/en, 390/1280."""
import asyncio, json, re
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        asked = []
        PICK = [False]
        async def gas(route):
            u = route.request.url; asked.append(u)
            await asyncio.sleep(0.6)
            if 'action=status' in u and 'phone=054' in u and 'id=SH-2026-0007&' in u:
                body = {'ok': True, 'id': 'SH-2026-0007', 'status': 'בייצור', 'steps': ['חדש', 'אושר', 'שולם', 'בייצור', 'מוכן למשלוח', 'נמסר'], 'product': 'ספסל מרפסת', 'date': '2026-11-03', 'due': '2026-12-20', 'dueHour': '14:00', 'pickup': PICK[0]}
            elif 'action=status' in u: body = {'ok': False, 'reason': 'notfound'}
            else: body = {'ok': True}
            await route.fulfill(status=200, body=json.dumps(body), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        errs = []
        for lang, u in [('he', 'status.html#SH-2026-0007'), ('en', 'en/status.html#SH-2026-0007')]:
            for vw in (390, 1280):
                pg = await b.new_page(viewport={'width': vw, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.route('https://script.google.com/**', gas)
                await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(500)
                check(await pg.input_value('#st-id') == 'SH-2026-0007', f'{lang} {vw}: order number filled from the link')
                await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(150)
                need = await pg.inner_text('[data-status]')
                check(bool(need) and await pg.get_attribute('#st-phone', 'aria-invalid') == 'true', f'{lang} {vw}: empty phone → {need}')
                await pg.fill('#st-phone', '054-1234567'); await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(200)
                check(await pg.get_attribute('[data-status-form] button[type=submit]', 'aria-busy') == 'true', f'{lang} {vw}: button busy while checking')
                await pg.wait_for_timeout(800)
                res = await pg.inner_text('[data-status-result]')
                cur = await pg.inner_text('[aria-current="step"]')
                check(('בייצור' in cur) if lang == 'he' else ('In the workshop' in cur), f'{lang} {vw}: current step = {cur.splitlines()[0]}')
                check(await pg.evaluate("document.querySelectorAll('.status-steps .is-done').length") == 3, f'{lang} {vw}: 3 steps done')
                check(('20 בדצמבר 2026' in res) if lang == 'he' else ('20 December 2026' in res), f'{lang} {vw}: due date shown')
                check(('בשעה 14:00' in res) if lang == 'he' else ('at 14:00' in res), f'{lang} {vw}: estimated hour shown')
                check(('מועד אספקה משוער' in res) if lang == 'he' else ('Estimated delivery' in res), f'{lang} {vw}: delivery wording')
                check(await pg.evaluate("document.activeElement.matches('[data-status-result]')"), f'{lang} {vw}: focus moves to the result')
                check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f'{lang} {vw}: no horizontal scroll')
                await pg.evaluate("document.documentElement.style.scrollBehavior='auto'; scrollTo(0, 0)")
                await pg.screenshot(path=f'/home/claude/shots/status-{lang}-{vw}.png', full_page=True)
                await pg.fill('#st-phone', '052-0000000'); await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(1000)
                m = await pg.inner_text('[data-status]')
                check(await pg.evaluate("document.querySelector('[data-status-result]').hidden") and len(m) > 20, f'{lang} {vw}: not found → {m[:50]}')
                # order number typed loosely (lower case, spaces, long dash, no zeros) still finds the order
                for typed in ['sh 2026 7', '2026–07', 'SH20260007']:
                    await pg.fill('#st-id', typed); await pg.fill('#st-phone', '054-1234567')
                    await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(1000)
                    check(not await pg.evaluate("document.querySelector('[data-status-result]').hidden") and 'SH-2026-0007' in await pg.inner_text('[data-status-result]'), f'{lang} {vw}: «{typed}» → order SH-2026-0007 found')
                await pg.fill('#st-id', 'ABC'); await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(1000)
                check(any('id=ABC&' in a for a in asked), f'{lang} {vw}: other text sent as typed')
                await pg.close()
        check(any('action=status&id=SH-2026-0007&phone=054-1234567' in a for a in asked), 'asks the Sheet with id + phone')
        # pickup order: 'ready for pickup around' instead of 'estimated delivery'
        PICK[0] = True
        for lang, u in [('he', 'status.html#SH-2026-0007'), ('en', 'en/status.html#SH-2026-0007')]:
            pg = await b.new_page(viewport={'width': 390, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.route('https://script.google.com/**', gas)
            await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(500)
            await pg.fill('#st-phone', '054-1234567'); await pg.click('[data-status-form] button[type=submit]'); await pg.wait_for_timeout(1000)
            res = await pg.inner_text('[data-status-result]')
            check(('מוכן לאיסוף בערך ב: ' in res and 'בשעה 14:00' in res and 'מועד אספקה' not in res) if lang == 'he' else ('Ready for pickup around' in res and 'at 14:00' in res), f'{lang}: pickup wording → {res.splitlines()[-1][:60]}')
            await pg.close()
        PICK[0] = False
        pg = await b.new_page(); await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await pg.goto('file:///home/claude/site/index.html'); await pg.wait_for_timeout(300)
        check(await pg.locator('footer a[href="status.html"]').count() == 1, 'footer link to the status page')
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
