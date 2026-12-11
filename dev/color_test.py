"""Order form: 'colour' box for finishes with a colour chart (SITE.finishFans: צבע אטום → Sundeck, צבע חצי שקוף → Tambour).
Semi-transparent: a dropdown (clear + 24 Tambour colours, saved as 'אגוז A534'); solid: a free text box + 'מניפת צבעים' button (Sundeck). Shown + enabled with a link to the right chart (new tab) for solid / semi-transparent; hidden + not sent for clear lacquer,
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
                vis = lambda: pg.evaluate(f"(() => {{ const f = document.querySelector('{field}'); return !!f && !f.hidden && !!f.querySelector('[name=finish_color]:not([disabled])'); }})()")
                need(await vis(), f'{tag}: solid colour (default) → colour box shown')
                bt = await pg.evaluate(f"(() => {{ const b = document.querySelector('{field} [data-color-btn]'), r = b.getBoundingClientRect(); return {{ shown: !b.hidden && r.height > 0, href: b.href, tgt: b.target, txt: b.textContent, h: r.height, link: !document.querySelector('{field} [data-color-fan]').hidden }}; }})()")
                need(bt['shown'] and 'sundeck.co.il' in bt['href'] and bt['tgt'] == '_blank', f'{tag}: solid → colour chart button (Sundeck, new tab) {bt}')
                need(('מניפת צבעים' if not pre else 'Colour chart') in bt['txt'] and bt['h'] >= 44 and not bt['link'], f'{tag}: button text, ≥44px, no duplicate text link')
                lab = await pg.evaluate(f"(() => {{ const i = document.querySelector('{field} input'); return (document.querySelector('label[for=\"' + i.id + '\"]') || {{}}).textContent; }})()")
                need(bool(lab), f'{tag}: colour box has a label ({lab})')
                fs = await pg.evaluate(f"parseFloat(getComputedStyle(document.querySelector('{field} input')).fontSize)")
                need(fs >= 16, f'{tag}: text box ≥16px ({fs})')
                await pg.select_option('#order [name="finish"]', 'semi'); await pg.wait_for_timeout(100)
                href = await pg.get_attribute(f'{field} [data-color-fan]', 'href')
                need(await vis() and 'tambourpaints.com' in (href or ''), f'{tag}: semi-transparent → Tambour chart')
                need(await pg.evaluate(f"document.querySelector('{field} [data-color-btn]').hidden && !document.querySelector('{field} [data-color-fan]').hidden"), f'{tag}: semi-transparent → text link, no button')
                st = await pg.evaluate(f"(() => {{ const f = document.querySelector('{field}'), s = f.querySelector('select'), i = f.querySelector('input'); return {{ sel: !s.hidden && !s.disabled, inp: !i.hidden || !i.disabled, n: s.options.length, first: s.options[0].value, lab: document.querySelector('label[for=\"' + s.id + '\"]') ? 1 : 0, fs: parseFloat(getComputedStyle(s).fontSize) }}; }})()")
                need(st['sel'] and not st['inp'], f'{tag}: semi-transparent → dropdown, not a text box {st}')
                need(st['n'] == 26 and st['first'] == '' and st['lab'] and st['fs'] >= 16, f'{tag}: 25 colours + "choose a colour" first, labelled, ≥16px {st}')
                await pg.select_option(f'{field} select', 'אגוז A534'); await pg.wait_for_timeout(100)
                summ = await pg.inner_text('#order [data-summary]')
                need(('אגוז (A534)' if not pre else 'Walnut (A534)') in summ, f'{tag}: colour in the summary')
                await pg.select_option('#order [name="layers"]', '2'); await pg.wait_for_timeout(100)
                need(await pg.input_value(f'{field} select') == 'אגוז A534', f'{tag}: choice kept when coats change')
                await pg.select_option('#order [name="finish"]', index=0); await pg.wait_for_timeout(100)
                need(await pg.evaluate(f"(() => {{ const f = document.querySelector('{field}'); return !f.querySelector('input').disabled && f.querySelector('select').disabled; }})()"), f'{tag}: back to solid → text box again')
                await pg.select_option('#order [name="finish"]', 'semi'); await pg.wait_for_timeout(100)
                need(not await pg.evaluate('document.documentElement.scrollWidth > innerWidth'), f'{tag}: no sideways scroll')
                if vw == 390:
                    await pg.evaluate(f"(() => {{ document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-finish-field]').scrollIntoView({{block:'start'}}); scrollBy(0,-60); }})()"); await pg.wait_for_timeout(200)
                    await pg.screenshot(path=f"/home/claude/shots/color-{'en' if pre else 'he'}-390.png")
                if not pre and vw == 1280:
                    await pg.fill('#po-name', 'דנה'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'd@gmail.com')
                    await pg.select_option('#order [data-zone]', index=1)
                    await pg.route('https://dns.google/**', lambda r: r.fulfill(body='{"Status":0,"Answer":[{"type":15,"data":"5 mx.gmail.com."}]}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
                    await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(2500)
                    need(bool(posted) and posted[-1].get('finish_color') == 'אגוז A534', f'{tag}: colour posted ({posted[-1].get("finish_color") if posted else None})')
                    await pg.reload(); await pg.wait_for_timeout(700)
                await pg.select_option('#order [name="finish"]', 'clear'); await pg.wait_for_timeout(100)
                need(not await vis(), f'{tag}: clear lacquer → no colour box (not sent)')
                await pg.close()
        # solid colour is required: empty → error, nothing sent; switching to semi-transparent clears the error; typed → sent
        for pre in ('', 'en/'):
            pg = await b.new_page(viewport={'width': 390, 'height': 1000}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.route('https://script.google.com/**', gas)
            await pg.route('https://dns.google/**', lambda r: r.fulfill(body='{"Status":0,"Answer":[{"type":15,"data":"5 mx.gmail.com."}]}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
            await pg.goto('file:///home/claude/site/' + pre + 'product.html#step-stool'); await pg.wait_for_timeout(700)
            await pg.fill('#po-name', 'דנה'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'd@gmail.com')
            await pg.select_option('#order [data-zone]', index=1)
            st = await pg.evaluate("(() => { const i = document.querySelector('#order [data-color-field] input'); return { req: i.required, star: !!document.querySelector('label[for=\"' + i.id + '\"] .req'), help: document.querySelector('[data-color-help-text]').textContent }; })()")
            need(st['req'] and st['star'] and ('חובה' in st['help'] or 'Required' in st['help']), f'{pre or "he/"}: solid → colour required, star + help {st}')
            n0 = len(posted)
            await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(800)
            err = await pg.evaluate("(() => { const i = document.querySelector('#order [data-color-field] input'), e = document.getElementById(i.id + '-err'); return { inv: i.getAttribute('aria-invalid'), msg: e && !e.hidden ? e.textContent : '', focus: document.activeElement === i }; })()")
            need(len(posted) == n0 and err['inv'] == 'true' and err['msg'] and err['focus'], f'{pre or "he/"}: empty solid colour → error, focus, not sent {err}')
            await pg.select_option('#order [name="finish"]', 'semi'); await pg.wait_for_timeout(100)
            gone = await pg.evaluate("(() => { const i = document.querySelector('#order [data-color-field] input'), e = document.getElementById(i.id + '-err'); return !i.required && !i.getAttribute('aria-invalid') && (!e || e.hidden); })()")
            need(gone, f'{pre or "he/"}: semi-transparent → not required, error gone')
            if not pre:
                await pg.screenshot(path='/home/claude/shots/color-req-semi.png')
                await pg.select_option('#order [name="finish"]', index=0); await pg.wait_for_timeout(100)
                await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(500)
                await pg.evaluate("(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-finish-field]').scrollIntoView({block:'start'}); scrollBy(0,-60); })()"); await pg.wait_for_timeout(200)
                await pg.screenshot(path='/home/claude/shots/color-req-he-390.png')
                await pg.fill('#order [data-color-field] input', 'RAL 7016'); await pg.wait_for_timeout(100)
                await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(2500)
                need(len(posted) == n0 + 1 and posted[-1].get('finish_color') == 'RAL 7016', f'he/: typed solid colour → sent ({posted[-1].get("finish_color") if len(posted) > n0 else None})')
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
