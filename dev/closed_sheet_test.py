import asyncio, json
from playwright.async_api import async_playwright
prods=[{"id":"oak-shelf","room":"living","isNew":True,"plan":None,"name":"Oak shelf","name_he":"מדף אלון","desc":"","desc_he":"","wood":"Oak","wood_he":"אלון","size":[90,22,4],"sizeNote":"","sizeNote_he":"","leadWeeks":"2","care":"indoor","price":450,"checkout":{"url":""},"photos":[]}]
closed={"ordersOpen":False,"closedMessage_he":"יוצאים לחופשה קצרה, חוזרים בקרוב!","closedMessage":"Short holiday, back soon!","closedUntil":"2027-01-05"}
opened={"ordersOpen":True,"closedMessage_he":"x","closedMessage":"x","closedUntil":""}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        state={'s':closed,'post':{"ok":True,"id":"SH-1"}}
        async def gas(route):
            body = json.dumps({"ok":True,"products":prods,"settings":state['s']}) if route.request.method=='GET' else json.dumps(state['post'])
            await route.fulfill(status=200, body=body, content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        for u in ['index.html','product.html#oak-shelf','en/product.html#oak-shelf']:
            ctx = await b.new_context(viewport={'width':1280,'height':900}); pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('https://script.google.com/**', gas)
            await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(900)
            print(u, '| banner:', await pg.evaluate("(document.querySelector('.site-banner')||{}).textContent"), '| closed box:', await pg.evaluate("!!document.querySelector('.closed-box')"), '| order btn hidden:', await pg.evaluate("[...document.querySelectorAll('a[href=\"#order\"]')].every(a=>a.hidden)"), errs)
            if u=='product.html#oak-shelf': await pg.screenshot(path='/home/claude/shots/closed-sheet.png')
            await ctx.close()
        # open, but closed between page load and submit
        state['s']=opened; state['post']={"ok":False,"closed":True}
        ctx = await b.new_context(viewport={'width':1280,'height':900}); pg = await ctx.new_page()
        await pg.route('https://script.google.com/**', gas)
        await pg.goto('file:///home/claude/site/product.html#oak-shelf'); await pg.wait_for_timeout(900)
        print('open -> closed box:', await pg.evaluate("!!document.querySelector('.closed-box')"))
        await pg.fill('#po-name','דנה'); await pg.fill('#po-phone','0501234567'); await pg.fill('#po-email','d@x.co'); await pg.check('#order [name="delivery"][value="pickup"]')
        await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(800)
        print('closed during visit ->', await pg.inner_text('#order [data-status]'), '| cache cleared:', await pg.evaluate("localStorage.getItem('shoresh-products') === null"))
        await b.close()
asyncio.run(main())
