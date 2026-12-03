import asyncio, json
from playwright.async_api import async_playwright
prods=[{"id":"oak-shelf","room":"living","isNew":True,"plan":None,"name":"Oak shelf","name_he":"מדף אלון","desc":"","desc_he":"","wood":"Oak","wood_he":"אלון","size":[90,22,4],"sizeNote":"","sizeNote_he":"","leadWeeks":"2","care":"indoor","price":450,"checkout":{"url":""},"photos":[]}]
async def run(b, settings, u, shot=None):
    ctx = await b.new_context(viewport={'width':1280,'height':900}); pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    async def gas(route): await route.fulfill(status=200, body=json.dumps({"ok":True,"products":prods,"settings":settings}), content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
    await pg.route('https://script.google.com/**', gas)
    await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(900)
    btn = pg.locator('[data-product-page] .is-disabled, [data-product-page] a[href="#order"]').first
    info = await btn.evaluate("a => ({text: a.textContent, href: a.getAttribute('href'), disabled: a.getAttribute('aria-disabled'), bg: getComputedStyle(a).backgroundColor, color: getComputedStyle(a).color, op: getComputedStyle(a).opacity, pe: getComputedStyle(a).pointerEvents})")
    print(u, settings['ordersOpen'], info, errs)
    if shot: await pg.screenshot(path=shot, clip={'x':0,'y':150,'width':640,'height':560})
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        op={"ordersOpen":True,"closedMessage_he":"","closedMessage":"","closedUntil":""}
        cl={"ordersOpen":False,"closedMessage_he":"","closedMessage":"","closedUntil":""}
        await run(b, op, 'product.html#oak-shelf')
        await run(b, cl, 'product.html#oak-shelf', '/home/claude/shots/btn-disabled.png')
        await run(b, op, 'en/product.html#oak-shelf')
        await run(b, cl, 'en/product.html#oak-shelf')
        await b.close()
asyncio.run(main())
