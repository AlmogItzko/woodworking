"""Forms when things go wrong: each newsletter form shows its own errors (pages with two forms),
and the order / newsletter forms recover after a network error, a broken server answer, or a slow answer
(clear message, button back to normal, no duplicate ids). Hebrew + English."""
import asyncio, json
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
BASE = 'file:///home/claude/site/'
ERR = "[...document.querySelectorAll('.field-error:not([hidden])')].map(e=>e.closest('form').querySelector('[type=email]').id)"

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for lang in ('', 'en/'):
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            mode = {'m': 'abort'}
            async def sheet(r):
                if r.request.method != 'POST': return await r.abort()
                if mode['m'] == 'abort': return await r.abort()
                if mode['m'] == 'html': return await r.fulfill(status=500, body='<html>error</html>', content_type='text/html')
                await asyncio.sleep(2.5)
                await r.fulfill(body=json.dumps({'ok': True, 'id': 'SH-1234'}), content_type='application/json')
            await ctx.route('https://script.google.com/**', sheet)
            await ctx.route('https://fonts.**', lambda r: r.abort())
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))

            # two newsletter forms on one page: errors stay in their own form
            await pg.goto(BASE + lang + 'plans.html'); await pg.wait_for_timeout(700)
            forms = pg.locator('form.newsletter-form')
            await forms.nth(0).locator('[type=email]').fill('a@b.co'); await forms.nth(0).locator('[type=submit]').click()
            await forms.nth(1).locator('[type=email]').fill('a@b.co'); await forms.nth(1).locator('[type=submit]').click()
            shown = await pg.evaluate(ERR)
            check(len(shown) == 2 and len(set(shown)) == 2, f'{lang}plans.html: consent error shown in each form {shown}')
            dup = await pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!=i)")
            check(not dup, f'{lang}plans.html: no duplicate ids {dup}')

            # newsletter: network error → message, button back
            await forms.nth(1).locator('[type=checkbox]').check(); await forms.nth(1).locator('[type=submit]').click(); await pg.wait_for_timeout(600)
            st = await forms.nth(1).locator('[data-status]').inner_text()
            dis = await forms.nth(1).locator('[type=submit]').is_disabled()
            check(('וואטסאפ' in st or 'WhatsApp' in st) and not dis, f'{lang}newsletter network error → «{st}», button enabled')

            # order form
            await pg.goto(BASE + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(800)
            btn = pg.locator('#order [type=submit]'); label = (await btn.inner_text()).strip()
            await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567'); await pg.fill('#po-email', 'test.user@gmail.com')
            await pg.check('#order [name="delivery"][value="pickup"]')
            for m in ('abort', 'html'):
                mode['m'] = m
                await btn.click(); await pg.wait_for_timeout(700)
                st = await pg.inner_text('#order [data-status]')
                check(('וואטסאפ' in st or 'WhatsApp' in st) and not await btn.is_disabled() and (await btn.inner_text()).strip() == label,
                      f'{lang}order {m} → «{st}», button back to «{label}»')
                check(await pg.input_value('#po-name') == 'Test', f'{lang}order {m}: typed details kept')
            mode['m'] = 'slow'
            await btn.click(); await pg.wait_for_timeout(600)
            check(await btn.is_disabled() and await btn.get_attribute('aria-busy') == 'true', f'{lang}order slow: button locked while sending')
            await pg.wait_for_timeout(3000)
            box = await pg.locator('.sent-box').count()
            check(box == 1 and 'SH-1234' in await pg.inner_text('.sent-box'), f'{lang}order slow: confirmation with order number after the answer')
            await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
