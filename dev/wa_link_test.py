"""WhatsApp links carry the item: on product and plan pages every WhatsApp message (floating button, 'order on WhatsApp',
'orders closed' box) includes the item name and a link back to it; elsewhere the message has no link (he/en)."""
import asyncio, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
def text_of(href):
    q = urllib.parse.urlparse(href).query
    return urllib.parse.parse_qs(q).get('text', [''])[0]
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for lang in ['', 'en/']:
            cases = [('product.html#dining-table', 'dining-table'), ('product.html#oak-bed', 'oak-bed'), ('plan.html#coffee-table', 'coffee-table'), ('index.html', None), ('studio.html', None)]
            for path, item in cases:
                pg = await b.new_page(viewport={'width': 390, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.goto(f'file:///home/claude/site/{lang}{path}'); await pg.wait_for_timeout(400)
                hrefs = await pg.evaluate("[...document.querySelectorAll('a[href*=\"wa.me\"]')].map(a => a.href)")
                texts = [text_of(h) for h in hrefs]
                name = await pg.evaluate("document.title.split(' | ')[0]")
                if item:
                    url = f'file:///home/claude/site/{lang}{path.split("#")[0]}#{item}'
                    ok = len(texts) >= (2 if 'product' in path else 1) and all(url in t and name in t for t in texts)
                else:
                    ok = len(texts) >= 1 and all('#' not in t and 'file://' not in t for t in texts)
                # the click handler keeps the link right (e.g. after the item changed)
                if item:
                    t2 = text_of(await pg.evaluate("(() => { const a = document.querySelector('.wa-float'); a.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true})); return a.href; })()"))
                    ok = ok and url in t2
                ok = ok and not errs
                bad += not ok
                print('OK ' if ok else 'BAD', lang or 'he/', path, len(texts), repr(texts[0][:140]) if texts else '-', errs)
                await pg.close()
        await b.close()
    print('FAIL' if bad else 'PASS', bad)
asyncio.run(main())
