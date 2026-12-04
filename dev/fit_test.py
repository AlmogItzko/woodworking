"""'Will it fit?' panel on the product page: shown for dining table, bed, coffee table (he/en, 390/1280); hidden for small pieces."""
import asyncio
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
CASES = [('dining-table', True, '8'), ('oak-bed', True, '270'), ('coffee-table', True, '45'), ('step-stool', False, ''), ('wall-shelf', False, '')]
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for lang in ['', 'en/']:
            for vw in [390, 1280]:
                for pid, show, word in CASES:
                    pg = await b.new_page(viewport={'width': vw, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                    await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                    await pg.goto(f'file:///home/claude/site/{lang}product.html#{pid}'); await pg.wait_for_timeout(400)
                    r = await pg.evaluate("(() => { const d = document.querySelector('[data-fit]'); const s = d.querySelector('svg'); return {shown: !d.hidden, text: d.innerText, svgW: s ? s.getBoundingClientRect().width : 0, over: document.documentElement.scrollWidth > innerWidth}; })()")
                    ok = r['shown'] == show and (not show or (word in r['text'] and r['svgW'] > 150)) and not r['over'] and not errs
                    bad += not ok
                    print('OK ' if ok else 'BAD', lang or 'he/', vw, pid, 'shown' if r['shown'] else 'hidden', int(r['svgW']), errs)
                    if show and pid != 'coffee-table' or (show and vw == 390):
                        await pg.locator('[data-fit]').screenshot(path=f"/home/claude/shots/fit-{lang[:2] or 'he'}-{vw}-{pid}.png")
                    await pg.close()
        await b.close()
    print('FAIL' if bad else 'PASS', bad)
asyncio.run(main())
