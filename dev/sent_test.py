import asyncio, urllib.parse
from playwright.async_api import async_playwright
sd = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("provider: 'none',\n    sheets: { url: '' }", "provider: 'sheets',\n    sheets: { url: 'https://script.google.com/macros/s/TEST/exec' }").replace("products: { source: 'sheet' }", "products: { source: 'file' }")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
        fail = {'v': False}
        async def gas(route):
            await asyncio.sleep(1.2)
            if fail['v']: await route.fulfill(status=500, body='x')
            else: await route.fulfill(status=200, body='{"ok":true,"id":"SH-2026-0012"}', content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)
        for u, fl in [('product.html#wall-shelf', False), ('en/product.html#wall-shelf', False), ('product.html#oak-bed', True)]:
            fail['v'] = fl
            await pg.goto('about:blank'); await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(500)
            await pg.click('a[href="#order"]'); await pg.wait_for_timeout(500)
            await pg.fill('#po-name','דנה כהן'); await pg.fill('#po-phone','0501234567'); await pg.check('#order [name="delivery"][value="pickup"]')
            await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(300)
            print(u, '| no email ->', await pg.evaluate("[...document.querySelectorAll('#order .field-error:not([hidden])')].map(e=>e.textContent)"))
            await pg.fill('#po-email','dana.test@gmail.com'); await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(300)
            print('  while sending, button:', await pg.inner_text('#order button[type=submit]'))
            await pg.wait_for_timeout(1500)
            if fl: print('  failure ->', await pg.inner_text('#order [data-status]'))
            else:
                print('  sent box:', (await pg.inner_text('.sent-box')).replace('\n',' / '), '| focus:', await pg.evaluate('document.activeElement.tagName'))
                if u.startswith('product'): await pg.screenshot(path='/home/claude/shots/sent.png')
        print('errors:', errs); await b.close()
asyncio.run(main())
