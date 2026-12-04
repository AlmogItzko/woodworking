# Every visible .wrap container keeps its side padding (content never touches the window edge), he/en, 390/1280.
import asyncio, sys
from playwright.async_api import async_playwright
ROOT = '/home/claude/site'
SD = open(ROOT + '/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
PAGES = ['index.html', 'collection.html', 'product.html#balcony-bench', 'plans.html', 'plan.html#coffee-table', 'studio.html', 'terms.html']
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w in [390, 1280]:
            for pre in ['', 'en/']:
                for u in PAGES:
                    ctx = await b.new_context(viewport={'width': w, 'height': 900}); pg = await ctx.new_page()
                    await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                    await pg.route('http*://**', lambda r: r.abort())
                    await pg.goto('file://' + ROOT + '/' + pre + u); await pg.wait_for_timeout(600)
                    r = await pg.evaluate('''()=>[...document.querySelectorAll('.wrap')].filter(e=>e.getClientRects().length)
                        .map(e=>{const c=getComputedStyle(e);return [e.className,c.paddingLeft,c.paddingRight]})
                        .filter(x=>parseFloat(x[1])<16||parseFloat(x[2])<16)''')
                    print('FAIL' if r else 'OK  ', w, pre + u, r or '')
                    bad += bool(r)
                    await ctx.close()
        await b.close()
    print('WRAP PADDING TEST PASSED' if not bad else f'WRAP PADDING TEST FAILED ({bad})')
    sys.exit(1 if bad else 0)
asyncio.run(main())
