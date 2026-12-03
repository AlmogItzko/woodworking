import asyncio, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("provider: 'none',\n    sheets: { url: '' }", "provider: 'sheets',\n    sheets: { url: 'https://script.google.com/macros/s/TEST/exec' }")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':900})
        got = []
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        async def gas(route):
            got.append(dict(urllib.parse.parse_qsl(route.request.post_data)))
            await route.fulfill(status=200, body='{"ok":true,"id":"SH-2026-0007"}', content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)
        await pg.goto('file:///home/claude/site/product.html#balcony-bench'); await pg.wait_for_timeout(700)
        await pg.fill('#po-name','דנה'); await pg.fill('#po-phone','050-1234567'); await pg.fill('#po-len','-5')
        await pg.evaluate("document.querySelector('#order form').requestSubmit()"); await pg.wait_for_timeout(200)
        print('bad length ->', await pg.evaluate("[...document.querySelectorAll('#order .field-error:not([hidden])')].map(e=>e.textContent)"))
        await pg.fill('#po-len','140'); await pg.fill('#po-msg','בלי ידיות')
        await pg.evaluate("document.querySelector('#order form').requestSubmit()"); await pg.wait_for_timeout(500)
        print('status ->', await pg.inner_text('#order [data-status]'))
        print('sent ->', {k: v for k, v in got[0].items() if k != 'page'})
        await pg.fill('#nl-foot-email','a@b.co'); await pg.check('.site-footer input[name=consent]')
        await pg.evaluate("document.querySelector('.site-footer form').requestSubmit()"); await pg.wait_for_timeout(400)
        print('newsletter sent ->', got[1].get('form-name'), got[1].get('email'), got[1].get('consent'), '| status:', await pg.inner_text('.site-footer [data-status]'))
        await pg.screenshot(path='/home/claude/shots/order-dims.png', clip={'x':0,'y':0,'width':1280,'height':900})
        await b.close()
asyncio.run(main())
