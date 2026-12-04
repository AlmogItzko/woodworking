"""Home page: 4 category tiles + 4 'new in the workshop' pieces, no horizontal scroll."""
import asyncio
SD=open('/home/claude/site/assets/site-data.js',encoding='utf-8').read().replace("products: { source: 'sheet' }","products: { source: 'file' }")
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw,name in [(1280,'home-all'),(390,'home-all-m')]:
            pg = await b.new_page(viewport={'width':vw,'height':1600}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.goto('file:///home/claude/site/index.html'); await pg.wait_for_timeout(900)
            await pg.evaluate("window.scrollTo(0, document.getElementById('products').offsetTop - 60)"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'/home/claude/shots/{name}.png')
            print(vw, 'cards:', await pg.evaluate("document.querySelectorAll('[data-new] .product').length"), '| categories:', await pg.evaluate("[...document.querySelectorAll('[data-cats] .cat .cat-name')].map(e=>e.textContent).join(', ')"), '| hero buttons:', await pg.evaluate("document.querySelectorAll('.hero .btn, section:first-of-type .btn-row').length"), '| overflow:', await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), errs)
        await b.close()
asyncio.run(main())
