import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':900}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        for u in ['product.html#wall-shelf', 'en/product.html#wall-shelf']:
            await pg.goto('about:blank'); await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(500)
            await pg.click('[data-product-page] a[href="#order"]'); await pg.wait_for_timeout(900)
            print(u, '| url hash:', await pg.evaluate('location.hash'), '| h1:', await pg.inner_text('[data-product-page] h1'),
                  '| order in view:', await pg.evaluate("document.getElementById('order').getBoundingClientRect().top < 300"),
                  '| focus:', await pg.evaluate('document.activeElement.id'))
        await pg.goto('file:///home/claude/site/product.html#order'); await pg.wait_for_timeout(500)
        print('old #order link ->', await pg.inner_text('[data-product-page] h1'))
        print('errors:', errs); await b.close()
asyncio.run(main())
