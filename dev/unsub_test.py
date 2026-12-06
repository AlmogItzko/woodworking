"""Unsubscribe page (unsubscribe.html?e=&t=): button → Sheet ?action=unsubscribe&format=json; done / bad link / error; he/en, 390/1280; no console errors."""
import asyncio, json
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        asked, mode = [], {'v': 'ok'}
        async def gas(route):
            u = route.request.url; asked.append(u)
            if mode['v'] == 'down': await route.abort(); return
            body = {'ok': 'action=unsubscribe' in u and 't=good' in u}
            await route.fulfill(status=200, body=json.dumps(body), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        errs = []
        for lang, base, done in [('he', 'unsubscribe.html', 'הוסרה'), ('en', 'en/unsubscribe.html', 'off the list')]:
            for vw in (390, 1280):
                async def open_(q):
                    pg = await b.new_page(viewport={'width': vw, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
                    await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                    await pg.route('https://script.google.com/**', gas)
                    await pg.goto('file:///home/claude/site/' + base + q); await pg.wait_for_timeout(400); return pg
                mode['v'] = 'ok'; asked.clear()
                pg = await open_('?e=a%40x.com&t=good')
                check(len(asked) == 0, f'{lang} {vw}: nothing removed just by opening the link')
                check('a@x.com' in await pg.inner_text('[data-unsub]'), f'{lang} {vw}: shows the address')
                await pg.click('[data-unsub-btn]'); await pg.wait_for_timeout(400)
                check(len(asked) == 1 and 'format=json' in asked[0] and 'e=a%40x.com' in asked[0], f'{lang} {vw}: asks the Sheet once')
                check(done in await pg.inner_text('[data-unsub]') and not await pg.is_visible('[data-unsub-btn]'), f'{lang} {vw}: success message')
                check(await pg.evaluate("document.activeElement && document.activeElement.hasAttribute('data-unsub-text')"), f'{lang} {vw}: focus moves to the result (screen readers read it)')
                check(await pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{lang} {vw}: no sideways scroll')
                check(not await pg.is_visible('#nl-foot-email, .site-footer [data-form=newsletter]') and await pg.is_visible('.site-footer nav'), f'{lang} {vw}: no newsletter sign-up box in the footer (footer links stay)')
                await pg.close()
                pg = await open_('?e=a%40x.com&t=wrong'); await pg.click('[data-unsub-btn]'); await pg.wait_for_timeout(400)
                check(not await pg.is_visible('[data-unsub-btn]') and ('לא תקין' in await pg.inner_text('[data-unsub]') or 'broken' in await pg.inner_text('[data-unsub]')), f'{lang} {vw}: wrong token → bad link message'); await pg.close()
                pg = await open_('')
                check(not await pg.is_visible('[data-unsub-btn]'), f'{lang} {vw}: no parameters → no button, help text'); await pg.close()
                mode['v'] = 'down'
                pg = await open_('?e=a%40x.com&t=good'); await pg.click('[data-unsub-btn]'); await pg.wait_for_timeout(500)
                check(await pg.is_enabled('[data-unsub-btn]') and await pg.get_attribute('[data-status]', 'data-state') == 'error', f'{lang} {vw}: Sheet down → error, can retry'); await pg.close()
        check(not errs, 'no page errors ' + '; '.join(errs[:3]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
asyncio.run(main())
