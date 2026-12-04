"""'Ready now' pieces: home section, card badge, collection.html#ready, product page lead line. Both languages."""
import asyncio
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
# mark two example products as ready (the Sheet sends ready / readyNote / readyNote_he)
READY = BASE + "\nPRODUCTS.forEach(function(p){ if (p.id==='balcony-bench'||p.id==='oak-nightstand'){ p.ready=true; p.readyNote='Display piece, 10% off'; p.readyNote_he='דגם תצוגה, 10% הנחה'; } });"
fails = []
def need(c, m):
    if not c: fails.append(m)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for lang, pre in (('he', ''), ('en', 'en/')):
            for sd, n in ((READY, 2), (BASE, 0)):
                pg = await b.new_page(viewport={'width': 390, 'height': 900})
                await pg.route('**/assets/site-data.js', (lambda body: (lambda r: r.fulfill(body=body, content_type='application/javascript')))(sd))
                await pg.goto('file:///home/claude/site/' + pre + 'index.html'); await pg.wait_for_timeout(500)
                vis = await pg.evaluate("!document.getElementById('ready').hidden")
                cards = await pg.locator('[data-ready] .product').count()
                need(await pg.locator('[data-new] .product').count() == 4, f'{lang} home: "new in the workshop" should show 4 pieces')
                need(vis == (n > 0) and cards == n, f'{lang} home ready section (expected {n}, got {cards}, visible {vis})')
                if n:
                    badges = await pg.locator('#products .ready-badge').count()
                    need(badges == 2, f'{lang} badges in all products: {badges}')
                    await pg.goto('file:///home/claude/site/' + pre + 'collection.html#ready'); await pg.wait_for_timeout(500)
                    shown = await pg.evaluate("[...document.querySelectorAll('[data-collection] .product')].filter(e=>!e.hidden).length")
                    title = await pg.inner_text('[data-coll-title]')
                    need(shown == 2 and title in ('Ready now', 'מוכן עכשיו'), f'{lang} collection#ready: {shown} {title}')
                    await pg.goto('file:///home/claude/site/' + pre + 'product.html#balcony-bench'); await pg.wait_for_timeout(500)
                    lead = await pg.inner_text('[data-p="lead"]')
                    need(('10%' in lead) and ('Ready now' in lead or 'מוכן עכשיו' in lead), f'{lang} product lead: {lead}')
                    radios = await pg.locator('[name="stock"]').count()
                    need(radios == 2 and await pg.is_checked('[name="stock"][value="stock"]'), f'{lang} stock/new choice in the order form: {radios}')
                    need(await pg.evaluate("document.querySelector('[data-finish-field]').hidden"), f'{lang} finish choice hidden for the stock piece')
                    await pg.check('[name="stock"][value="new"]'); await pg.wait_for_timeout(100)
                    need(not await pg.evaluate("document.querySelector('[data-finish-field]').hidden"), f'{lang} finish choice back for a new piece')
                    summ = await pg.inner_text('[data-summary]')
                    need(('ייצור חדש' in summ) or ('made new' in summ), f'{lang} summary shows the choice: {summ[:80]}')
                    await pg.goto('file:///home/claude/site/' + pre + 'product.html#coffee-table'); await pg.wait_for_timeout(500)
                    need(await pg.locator('[name="stock"]').count() == 0, f'{lang} no stock choice on a piece that is not in stock')
                    await pg.goto('file:///home/claude/site/' + pre + 'index.html#ready'); await pg.wait_for_timeout(500)
                    await pg.screenshot(path=f'/home/claude/shots/ready-{lang}-390.png')
                await pg.close()
        await b.close()
asyncio.run(main())
print('\n'.join(fails) if fails else 'READY-NOW TEST PASSED')
if fails: raise SystemExit(1)
