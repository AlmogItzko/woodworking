import asyncio
from playwright.async_api import async_playwright
SD=open('/home/claude/site/assets/site-data.js',encoding='utf-8').read().replace("products: { source: 'sheet' }","products: { source: 'file' }")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw,u in [(1280,'product.html#wall-shelf'),(390,'index.html'),(1280,'en/index.html')]:
            pg = await b.new_page(viewport={'width':vw,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(700)
            m = lambda: pg.evaluate("({h1: document.querySelector('h1').getBoundingClientRect().height|0, p: getComputedStyle(document.querySelector('main p, p')).fontSize, overflow: document.documentElement.scrollWidth > innerWidth, level: (document.querySelector('.a11y-level')||{}).textContent, panelW: document.querySelector('.a11y-panel').getBoundingClientRect().width|0})")
            before = await m()
            await pg.click('.a11y-btn'); await pg.wait_for_timeout(200)
            for _ in range(4): await pg.click('[data-size="1"]')
            after = await m()
            await pg.screenshot(path=f'/home/claude/shots/zoom-{vw}.png')
            await pg.reload(); await pg.wait_for_timeout(600)
            kept = await pg.evaluate("document.body.style.zoom")
            await pg.click('.a11y-btn'); await pg.click('.a11y-reset'); 
            print(u, vw, 'before', before, '\n   after', after, '| kept after reload:', kept, '| reset:', repr(await pg.evaluate("document.body.style.zoom")), errs)
            await pg.close()
        await b.close()
asyncio.run(main())
