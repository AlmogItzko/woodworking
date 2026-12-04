"""Deals: Sheet 'מחיר לפני הנחה' → card badge + old price struck through, product page, collection.html#deals (+ chip), empty state. he/en, 390/1280."""
import asyncio, re
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
i = BASE.index('window.PRODUCTS')
NODEAL = BASE[:i] + re.sub(r"(id: 'balcony-bench',[\s\S]*?assemblyPrice: )\d+(, price: )null", r"\g<1>200\g<2>2400", BASE[i:], count=1)
DEAL = NODEAL + "\nPRODUCTS.forEach(function(p){ if (p.id==='balcony-bench'){ p.wasPrice=2900; p.dealNote='Until the end of December'; p.dealNote_he='עד סוף דצמבר'; } });"
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        async def page(u, sd, vw):
            pg = await b.new_page(viewport={'width': vw, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
            await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(600); return pg
        for lang, pre in (('he', ''), ('en', 'en/')):
            for vw in (390, 1280):
                pg = await page(pre + 'collection.html#deals', DEAL, vw)
                shown = await pg.evaluate("[...document.querySelectorAll('[data-collection] .product')].filter(e=>!e.hidden).map(e=>e.querySelector('.p-price').innerText)")
                check(len(shown) == 1 and '2,400' in shown[0] and '2,900' in shown[0], f'{lang} {vw}: deals page shows the 1 deal: {shown}')
                check(await pg.locator('.deal-badge:visible').count() == 1, f'{lang} {vw}: sale badge')
                check(await pg.locator('[data-cat-chips] a[data-cat="deals"][aria-current="page"]').count() == 1, f'{lang} {vw}: deals chip current')
                check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f'{lang} {vw}: no horizontal scroll')
                await pg.screenshot(path=f'/home/claude/shots/deals-{lang}-{vw}.png'); await pg.close()
            pg = await page(pre + 'product.html#balcony-bench', DEAL, 390)
            pr = await pg.inner_text('.p-big-price'); note = await pg.inner_text('[data-p="priceNote"]')
            check('2,400' in pr and '2,900' in pr and ('דצמבר' in note or 'December' in note), f'{lang}: product page price {pr!r} note {note!r}')
            check(await pg.locator('.p-big-price del').count() == 1, f'{lang}: old price is <del>')
            await pg.close()
            pg = await page(pre + 'collection.html#deals', NODEAL, 390)
            none = await pg.inner_text('[data-coll-none]')
            check(bool(none) and await pg.locator('[data-cat-chips] a[data-cat="deals"]').count() == 0, f'{lang}: no deals → message, no chip: {none[:40]}')
            await pg.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
