"""Order form: 'colour' box for finishes with a colour chart (SITE.finishFans: צבע אטום → Sundeck, צבע חצי שקוף → Tambour).
Shown + enabled with a link to the right chart (new tab) for solid / semi-transparent; hidden + not sent for clear lacquer,
for a finish without a chart and for a piece taken from stock. The colour shows in the summary and is posted as finish_color.
Hebrew and English, 390 and 1280, no sideways scroll."""
import asyncio, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
SD_READY = SD + "\nPRODUCTS.forEach(function(p){ if (p.id==='step-stool'){ p.ready=true; } });"
fails = []
def need(c, m):
    print(('OK  ' if c else 'FAIL') + ' ' + m)
    if not c: fails.append(m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        posted = []
        async def gas(route):
            if route.request.method == 'POST': posted.append(dict(urllib.parse.parse_qsl(route.request.post_data, keep_blank_values=True)))
            await route.fulfill(status=200, body='{"ok":true,"id":"SH-9"}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        errs = []
        for pre in ('', 'en/'):
            for vw in (390, 1280):
                tag = f'{pre or "he/"} {vw}'
                pg = await b.new_page(viewport={'width': vw, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.route('https://script.google.com/**', gas)
                await pg.goto('file:///home/claude/site/' + pre + 'product.html#step-stool'); await pg.wait_for_timeout(700)
                field = '#order [data-color-field]'
                vis = lambda: pg.evaluate(f"(() => {{ const f = document.querySelector('{field}'); return !!f && !f.hidden && !f.querySelector('input').disabled; }})()")
                need(await vis(), f'{tag}: solid colour (default) → colour box shown')
                href = await pg.get_attribute(f'{field} [data-color-fan]', 'href')
                need('sundeck.co.il' in (href or ''), f'{tag}: link to the solid colour chart {href}')
                need(await pg.get_attribute(f'{field} [data-color-fan]', 'target') == '_blank', f'{tag}: chart opens in a new tab')
                lab = await pg.evaluate(f"(() => {{ const i = document.querySelector('{field} input'); return (document.querySelector('label[for=\"' + i.id + '\"]') || {{}}).textContent; }})()")
                need(bool(lab), f'{tag}: colour box has a label ({lab})')
                fs = await pg.evaluate(f"parseFloat(getComputedStyle(document.querySelector('{field} input')).fontSize)")
                need(fs >= 16, f'{tag}: text box ≥16px ({fs})')
                await pg.select_option('#order [name="finish"]', 'semi'); await pg.wait_for_timeout(100)
                href = await pg.get_attribute(f'{field} [data-color-fan]', 'href')
                need(await vis() and 'tambourpaints.com' in (href or ''), f'{tag}: semi-transparent → Tambour chart')
                await pg.fill(f'{field} input', 'ורנית 1234' if not pre else 'Varnit 1234'); await pg.wait_for_timeout(100)
                summ = await pg.inner_text('#order [data-summary]')
                need('1234' in summ, f'{tag}: colour in the summary')
                need(not await pg.evaluate('document.documentElement.scrollWidth > innerWidth'), f'{tag}: no sideways scroll')
                if vw == 390:
                    await pg.evaluate(f"(() => {{ document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-finish-field]').scrollIntoView({{block:'start'}}); scrollBy(0,-60); }})()"); await pg.wait_for_timeout(200)
                    await pg.screenshot(path=f"/home/claude/shots/color-{'en' if pre else 'he'}-390.png")
                if not pre and vw == 1280:
                    await pg.fill('#po-name', 'דנה'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'd@gmail.com')
                    await pg.select_option('#order [data-zone]', index=1)
                    await pg.route('https://dns.google/**', lambda r: r.fulfill(body='{"Status":0,"Answer":[{"type":15,"data":"5 mx.gmail.com."}]}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
                    await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(2500)
                    need(bool(posted) and posted[-1].get('finish_color') == 'ורנית 1234', f'{tag}: colour posted ({posted[-1].get("finish_color") if posted else None})')
                    await pg.goto('file:///home/claude/site/product.html#step-stool'); await pg.wait_for_timeout(700)
                await pg.select_option('#order [name="finish"]', 'clear'); await pg.wait_for_timeout(100)
                need(not await vis(), f'{tag}: clear lacquer → no colour box (not sent)')
                await pg.close()
        # finished piece from stock: no finish choice, no colour
        pg = await b.new_page(viewport={'width': 390, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD_READY, content_type='application/javascript'))
        await pg.goto('file:///home/claude/site/product.html#step-stool'); await pg.wait_for_timeout(700)
        need(await pg.evaluate("document.querySelector('#order [data-color-field]').hidden && document.querySelector('#order [name=finish_color]').disabled"), 'from stock: no colour box')
        await pg.check('#order [name="stock"][value="new"]'); await pg.wait_for_timeout(100)
        need(await pg.evaluate("!document.querySelector('#order [data-color-field]').hidden"), 'new piece: colour box back')
        await pg.close()
        # a Sheet finish without a chart (oil): no colour box
        pg = await b.new_page(viewport={'width': 1280, 'height': 1000})
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await pg.goto('file:///home/claude/site/product.html#balcony-bench'); await pg.wait_for_timeout(700)
        need(await pg.evaluate("document.querySelector('#order [data-color-field]').hidden"), 'oil finish: no colour box')
        await pg.close()
        need(not errs, f'no page errors {errs}')
        await b.close()
    print('FAILS:', len(fails))
    if fails: raise SystemExit(1)
asyncio.run(main())
