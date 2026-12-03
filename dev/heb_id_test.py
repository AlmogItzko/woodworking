import asyncio, json
from playwright.async_api import async_playwright
prods=[{"id":"מדף אלון","room":"living","isNew":True,"plan":None,"name":"Oak shelf","name_he":"מדף אלון","desc":"","desc_he":"","wood":"Oak","wood_he":"אלון","size":[90,22,4],"sizeNote":"","sizeNote_he":"","leadWeeks":"2","care":"indoor","price":450,"checkout":{"url":""},"photos":[]}]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def gas(route): await route.fulfill(status=200, body=json.dumps({"ok":True,"products":prods}), content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)
        await pg.goto('file:///home/claude/site/collection.html'); await pg.wait_for_timeout(800)
        await pg.click('.product h3 a'); await pg.wait_for_timeout(800)
        print('url:', pg.url.split('/site/')[1], '| h1:', await pg.inner_text('[data-product-page] h1'))
        await pg.click('[data-product-page] a[href="#order"]'); await pg.wait_for_timeout(400)
        print('after order click h1:', await pg.inner_text('[data-product-page] h1'), '| errors:', errs)
        await b.close()
asyncio.run(main())
