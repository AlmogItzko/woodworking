"""Coupon field on the order form: visible 'checking' state (spinner, locked button, moving bar), result messages,
category name when a coupon doesn't apply, and the button comes back if the service never answers."""
import asyncio, re, json
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
i = BASE.index('window.PRODUCTS')
SD = BASE[:i] + re.sub(r"(id: 'balcony-bench',[\s\S]*?assemblyPrice: )\d+(, price: )null", r"\g<1>200\g<2>2400", BASE[i:], count=1)
SD = re.sub(r"(name_he: 'מרכז וגוש דן',\s*price: )[^,]+", r"\g<1>150", SD, count=1)   # test price, whatever the real one is
assert "price: 150" in SD, 'center zone price not set'
ANSWERS = {
    'BALCONY200': {'ok': True, 'type': 'amount', 'value': 200, 'label': '₪200'},
    'DINING10': {'ok': False, 'reason': 'notapplicable', 'scope': 'dining'},
    'BIG': {'ok': False, 'reason': 'min', 'min': 5000},
    'GONE': {'ok': False, 'reason': 'used'},
}
async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        hang = {'on': False}
        async def gas(route):
            u = route.request.url
            if 'action=coupon' in u:
                code = re.search(r'code=([^&]*)', u).group(1)
                if hang['on']: return  # never answers
                await asyncio.sleep(1.2)
                body = json.dumps(ANSWERS.get(code, {'ok': False, 'reason': 'notfound'}))
            else: body = '{"ok":true,"id":"SH-9"}'
            await route.fulfill(status=200, body=body, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        errs = []
        for lang, u in [('he', 'product.html#balcony-bench'), ('en', 'en/product.html#balcony-bench')]:
            for vw in (390, 1280):
                pg = await b.new_page(viewport={'width': vw, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.route('https://script.google.com/**', gas)
                await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(700)
                await pg.select_option('[data-zone]', 'center')
                await pg.fill('[name="coupon"]', 'balcony200')
                await pg.click('[data-apply]'); await pg.wait_for_timeout(300)
                st = await pg.evaluate("(() => { const b = document.querySelector('[data-apply]'), m = document.querySelector('.coupon-msg'); return { busy: b.getAttribute('aria-busy'), dis: b.disabled, txt: b.textContent, msg: m.textContent, state: m.dataset.state, bar: getComputedStyle(m, '::after').height, spin: getComputedStyle(b, '::before').animationName }; })()")
                check(st['busy'] == 'true' and st['dis'] and st['state'] == 'checking' and st['bar'] == '4px' and st['spin'] == 'send-spin', f'{lang} {vw}: checking state visible ({st["txt"]} / {st["msg"]})')
                await pg.evaluate("(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.coupon').scrollIntoView({block:'center'}); })()")
                await pg.screenshot(path=f'/home/claude/shots/coupon-checking-{lang}-{vw}.png')
                await pg.wait_for_timeout(1300)
                st = await pg.evaluate("(() => { const b = document.querySelector('[data-apply]'), m = document.querySelector('.coupon-msg'); return { busy: b.getAttribute('aria-busy'), dis: b.disabled, msg: m.textContent, state: m.dataset.state, total: document.querySelector('.summary-total').innerText }; })()")
                check(st['busy'] is None and not st['dis'] and st['state'] == 'ok' and '200' in st['msg'], f'{lang} {vw}: applied → {st["msg"]}')
                check('2,350' in st['total'], f'{lang} {vw}: total 2400 − 200 + 150 delivery ({st["total"]!r})')
                await pg.screenshot(path=f'/home/claude/shots/coupon-applied-{lang}-{vw}.png')
                await pg.fill('[name="coupon"]', 'DINING10'); await pg.press('[name="coupon"]', 'Enter'); await pg.wait_for_timeout(1600)
                m = await pg.inner_text('.coupon-msg')
                check(('פינת אוכל' in m) if lang == 'he' else ('Dining' in m or 'dining' in m), f'{lang} {vw}: not-applicable names the category → {m}')
                await pg.fill('[name="coupon"]', 'BIG'); await pg.click('[data-apply]'); await pg.wait_for_timeout(1600)
                m = await pg.inner_text('.coupon-msg')
                check('5,000' in m, f'{lang} {vw}: minimum message → {m}')
                await pg.fill('[name="coupon"]', 'GONE'); await pg.click('[data-apply]'); await pg.wait_for_timeout(1600)
                m = await pg.inner_text('.coupon-msg')
                check(('אזל מלאי הקופון' in m) if lang == 'he' else ('run out' in m), f'{lang} {vw}: used-up message → {m}')
                check(not await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), f'{lang} {vw}: no horizontal scroll')
                await pg.close()
        # service never answers: the button comes back after the time limit (shortened here)
        hang['on'] = True
        pg = await b.new_page(viewport={'width': 390, 'height': 900}); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await pg.route('https://script.google.com/**', gas)
        await pg.add_init_script("(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, t === 20000 ? 1500 : t, ...a); })()")
        await pg.goto('file:///home/claude/site/product.html#balcony-bench'); await pg.wait_for_timeout(700)
        await pg.fill('[name="coupon"]', 'X'); await pg.click('[data-apply]'); await pg.wait_for_timeout(2500)
        st = await pg.evaluate("(() => { const b = document.querySelector('[data-apply]'); return { busy: b.getAttribute('aria-busy'), dis: b.disabled, msg: document.querySelector('.coupon-msg').textContent }; })()")
        check(st['busy'] is None and not st['dis'] and st['msg'], f'no answer: button usable again, message: {st["msg"]}')
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
