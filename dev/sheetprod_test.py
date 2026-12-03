import asyncio, json
from playwright.async_api import async_playwright
sd = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("provider: 'none',\n    sheets: { url: '' }", "provider: 'sheets',\n    sheets: { url: 'https://script.google.com/macros/s/TEST/exec' }")
prods = [{"id":"oak-shelf","room":"living","isNew":True,"plan":None,"name":"Oak shelf","name_he":"מדף אלון","desc":"","desc_he":"מדף צף","wood":"Oak","wood_he":"אלון","size":[90,22,4],"sizeNote":"","sizeNote_he":"","leadWeeks":"2","care":"indoor","price":450,"checkout":{"url":""},"photos":[]},
         {"id":"balcony-bench","room":"outdoor","isNew":True,"plan":"balcony-bench","name":"Balcony bench","name_he":"ספסל מרפסת","desc":"","desc_he":"","wood":"Iroko","wood_he":"איורוקו","size":[120,45,46],"sizeNote":"","sizeNote_he":"","leadWeeks":"","care":"outdoor","price":2400,"checkout":{"url":""},"photos":[]}]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        calls=[]
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
        async def gas(route):
            calls.append(route.request.url)
            await route.fulfill(status=200, body=json.dumps({"ok":True,"products":prods}), content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)
        for u in ['index.html','collection.html','product.html#oak-shelf','en/collection.html','product.html#oak-bed']:
            await pg.goto('about:blank'); await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(700)
            names = await pg.evaluate("[...document.querySelectorAll('[data-collection] .product h3, [data-new] .product h3')].map(e=>e.textContent)")
            h1 = await pg.evaluate("(document.querySelector('[data-product-page] h1')||{}).textContent")
            print(u, '| cards:', names, '| h1:', h1)
        await pg.goto('about:blank'); await pg.goto('file:///home/claude/site/product.html#oak-shelf'); await pg.wait_for_timeout(700)
        print('meta:', await pg.inner_text('[data-p="meta"]'), '| size:', await pg.inner_text('[data-p="dims"]'), '| price:', await pg.inner_text('[data-p="price"]'), '| zone select:', await pg.query_selector('#po-zone') is not None)
        print('sheet calls:', len(calls), '(cached after first)'); print('errors:', errs)
        await b.close()
asyncio.run(main())
