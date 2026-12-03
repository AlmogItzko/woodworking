import asyncio, urllib.parse, re
from playwright.async_api import async_playwright
s = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
s = s.replace("provider: 'none',\n    sheets: { url: '' }", "provider: 'sheets',\n    sheets: { url: 'https://script.google.com/macros/s/TEST/exec' }")
i = s.index('window.PRODUCTS'); s = s[:i] + re.sub(r"(id: 'balcony-bench',[\s\S]*?, price: )null", r"\g<1>2400", s[i:], count=1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':1000}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=s, content_type='application/javascript'))
        posted=[]
        async def gas(route):
            posted.append(dict(urllib.parse.parse_qsl(route.request.post_data or '', keep_blank_values=True)))
            await route.fulfill(status=200, body='{"ok":true,"id":"SH-1"}', content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)
        for url in ['file:///home/claude/site/product.html#balcony-bench', 'file:///home/claude/site/en/product.html#oak-bed']:
            await pg.goto('about:blank'); await pg.goto(url); await pg.wait_for_timeout(600)
            print(url.split('/site/')[1])
            print('  number inputs visible:', await pg.evaluate("[...document.querySelectorAll('#order input[type=number]')].length"))
            print('  spec size:', await pg.inner_text('[data-p="dims"]'), '| price:', await pg.inner_text('[data-p="price"]'))
            print('  summary:', ' | '.join(x for x in (await pg.inner_text('#order [data-summary]')).split('\n') if x))
        await pg.goto('about:blank'); await pg.goto('file:///home/claude/site/product.html#balcony-bench'); await pg.wait_for_timeout(600)
        await pg.fill('#po-name','דנה'); await pg.fill('#po-phone','0501234567'); await pg.fill('#po-email','d@x.co'); await pg.check('#order [name="delivery"][value="pickup"]')
        await pg.evaluate("document.querySelector('#order form').requestSubmit()"); await pg.wait_for_timeout(400)
        print('posted:', {k: posted[-1].get(k) for k in ['product_id','length','width','height','subtotal']})
        el = await pg.query_selector('#order'); await el.screenshot(path='/home/claude/shots/order-fixed.png')
        await pg.goto('file:///home/claude/site/collection.html'); await pg.wait_for_timeout(400)
        print('made-to-measure section gone:', 'צריכים מידה אחרת' not in await pg.content())
        await pg.goto('file:///home/claude/site/studio.html'); await pg.wait_for_timeout(400)
        print('studio options:', await pg.evaluate("[...document.querySelectorAll('#c-piece option')].map(o=>o.text).join(', ')"))
        print('errors:', errs); await b.close()
asyncio.run(main())
