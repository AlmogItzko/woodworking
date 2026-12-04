"""Finish choice: two dropdowns (finish + coats) on the order form; Sheet finishes with prices, or the default list (solid / semi-transparent / clear lacquer)."""
import asyncio, urllib.parse, re
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
i = BASE.index('window.PRODUCTS')
SD = BASE[:i] + re.sub(r"(id: 'balcony-bench',[\s\S]*?assemblyPrice: )\d+(, price: )null", r"\g<1>200\g<2>2400", BASE[i:], count=1)
SD = SD.replace("{ id: 'center',    name: 'Center (Gush Dan)',         name_he: 'מרכז וגוש דן',      price: null", "{ id: 'center',    name: 'Center (Gush Dan)',         name_he: 'מרכז וגוש דן',      price: 150")
async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        posted = []
        async def gas(route):
            if route.request.method == 'POST': posted.append(dict(urllib.parse.parse_qsl(route.request.post_data, keep_blank_values=True)))
            await route.fulfill(status=200, body='{"ok":true,"id":"SH-9"}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        async def page(u, vw=1280):
            pg = await b.new_page(viewport={'width': vw, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.route('https://script.google.com/**', gas)
            await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(700); return pg, errs
        summ = lambda pg: pg.evaluate("[...document.querySelectorAll('#order [data-summary] dl > div')].map(d => d.innerText.replace(/\\n/g, ': ')).join(' | ')")
        errs = []
        for lang, u in [('he', 'product.html#balcony-bench'), ('en', 'en/product.html#balcony-bench')]:
            for vw in (390, 1280):
                pg, e = await page(u, vw); errs += e
                spec = await pg.inner_text('[data-p="finish"]')
                if vw == 1280: print(lang, 'spec:', spec)
                check(('UV' in spec) and ('120' in spec), f'{lang} {vw}: finish row on product page')
                await pg.select_option('[data-zone]', 'center')
                s0 = await summ(pg)
                await pg.select_option('[name="finish"]', 'b'); await pg.select_option('[name="layers"]', '2')
                s1 = await summ(pg)
                if vw == 1280: print(lang, 'default:', s0, '\n' + lang, 'b + 2 coats:', s1)
                check(s0.endswith('2,550') or s0.endswith('2,550 ₪') or '2,550' in s0.split('|')[-1], f'{lang} {vw}: default total 2400+150')
                check('2,820' in s1.split('|')[-1], f'{lang} {vw}: total with finish b + 2nd coat = 2820')
                check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f'{lang} {vw}: no horizontal scroll')
                await pg.evaluate("(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-finish-field]').scrollIntoView({block:'start'}); scrollBy(0,-80); })()"); await pg.wait_for_timeout(200)
                await pg.screenshot(path=f'/home/claude/shots/finish-{lang}-{vw}.png')
                # two dropdowns, each with a label, >= 24px; side by side at 1280
                sz = await pg.evaluate("[...document.querySelectorAll('select[name=finish],select[name=layers]')].map(r=>{const b=r.getBoundingClientRect();return Math.min(b.width,b.height)})")
                check(len(sz) == 2 and min(sz) >= 24, f'{lang} {vw}: 2 dropdowns, targets >= 24px')
                labels = await pg.evaluate("[...document.querySelectorAll('select[name=finish],select[name=layers]')].map(s=>(document.querySelector('label[for=\"'+s.id+'\"]')||{}).textContent)")
                check(all(labels), f'{lang} {vw}: dropdowns have labels {labels}')
                opts = await pg.evaluate("[...document.querySelectorAll('select[name=layers] option')].map(o=>o.value).join(',')")
                check(opts == '1,2', f'{lang} {vw}: coats 1 or 2 only')
                if vw == 1280:
                    tops = await pg.evaluate("[...document.querySelectorAll('select[name=finish],select[name=layers]')].map(s=>Math.round(s.getBoundingClientRect().top))")
                    check(tops[0] == tops[1], f'{lang} {vw}: dropdowns side by side')
                if lang == 'he' and vw == 1280:
                    await pg.fill('#po-name', 'דנה'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'd@x.co')
                    await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(700)
                    got = {k: posted[-1].get(k) for k in ['finish', 'finish_name', 'finish_price', 'layers', 'layer_price', 'finish_extra']} if posted else {}
                    print('posted:', got)
                    check(got.get('finish') == 'b' and got.get('layers') == '2' and got.get('finish_extra') == '270', 'posted finish fields')
                await pg.close()
        pg, e = await page('product.html#olive-board'); errs += e
        check(await pg.query_selector('[name=finish]') is None and await pg.evaluate("document.querySelector('[data-p-row=finish]').hidden"), 'product without finishes: no choice, row hidden')
        await pg.close()
        for u in ['product.html#step-stool', 'en/product.html#step-stool']:
            pg, e = await page(u, 390); errs += e
            names = await pg.evaluate("[...document.querySelectorAll('select[name=finish] option')].map(o=>o.textContent)")
            print('default finishes:', names)
            check(len(names) == 3 and (names[0] == 'צבע אטום' or names[0] == 'Solid colour'), f'{u}: default list of 3 finishes')
            await pg.select_option('[name="finish"]', 'clear'); await pg.select_option('[name="layers"]', '2')
            s2 = await summ(pg); print('default summary:', s2)
            check(('יאושר' in s2) or ('confirmed' in s2), f'{u}: unknown finish price shown as confirmed later')
            spec = await pg.inner_text('[data-p="finish"]'); print('spec:', spec)
            await pg.evaluate("(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('[data-finish-field]').scrollIntoView({block:'start'}); scrollBy(0,-80); })()"); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f"/home/claude/shots/finish-default-{'en' if u.startswith('en') else 'he'}-390.png")
            await pg.close()
        pg, e = await page('studio.html'); errs += e
        check(await pg.query_selector('#contact [name=finish]') is None, 'studio form: no finish choice')
        await pg.close()
        check(not errs, 'no page errors ' + str(errs))
        await b.close()
    print('ALL FINISH UI TESTS PASSED' if ok else 'FINISH UI TESTS FAILED')
asyncio.run(main())
