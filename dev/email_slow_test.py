"""Order form email check + very slow Sheet answer. Hebrew + English, 390 and 1280.
- wrong emails (no @, no domain ending, Hebrew letters, spaces, double dots …) get a clear message and nothing is sent;
- common typos (gmial.com, gmail.co, walla.co …) show 'Did you mean …?' with a fix button that corrects the field;
- spaces around the email are removed before sending;
- if the Sheet takes very long, a 'still sending … WhatsApp' line appears, the send is not cancelled, and the
  confirmation still shows when the answer comes."""
import asyncio, json
from urllib.parse import parse_qs
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
BASE = 'file:///home/claude/site/'
GOOD = ['dana@gmail.com', 'a.b+c@sub.example.co.il', 'x@walla.co.il', 'Tom.Lee@Outlook.com']
BAD = ['dana', 'dana@', 'dana@gmail', 'dana@@gmail.com', 'dana gmail.com', 'da na@gmail.com', 'דנה@gmail.com', 'dana@gmail..com',
       '.dana@gmail.com', 'dana.@gmail.com', 'dana@-gmail.com', 'dana@gmail.c', 'dana@gmail.c0m']
TYPO = {'dana@gmial.com': 'dana@gmail.com', 'dana@gmail.co': 'dana@gmail.com', 'dana@walla.co': 'dana@walla.co.il', 'dana@hotmial.com': 'dana@hotmail.com'}

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for lang in ('', 'en/'):
            for w in (390, 1280):
                ctx = await b.new_context(viewport={'width': w, 'height': 900})
                await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                posts = []; delay = {'s': 0}; ans = {'j': {'ok': True, 'id': 'SH-777'}}
                async def sheet(r):
                    if r.request.method != 'POST': return await r.abort()
                    posts.append(parse_qs(r.request.post_data or ''))
                    await asyncio.sleep(delay['s'])
                    try: await r.fulfill(body=json.dumps(ans['j']), content_type='application/json')
                    except Exception: pass
                await ctx.route('https://script.google.com/**', sheet)
                await ctx.route('https://fonts.**', lambda r: r.abort())
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto(BASE + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(800)
                btn = pg.locator('#order [type=submit]')
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567')
                await pg.check('#order [name="delivery"][value="pickup"]')
                tag = f'{lang or "he/"} {w}px'
                bad_ok = []
                for e in BAD:
                    await pg.fill('#po-email', e); await btn.click(); await pg.wait_for_timeout(120)
                    err = await pg.locator('#po-email-err').inner_text() if await pg.locator('#po-email-err:not([hidden])').count() else ''
                    if not err or await pg.get_attribute('#po-email', 'aria-invalid') != 'true': bad_ok.append(e)
                check(not bad_ok and not posts, f'{tag}: {len(BAD)} wrong emails refused, nothing sent {bad_ok}')
                await pg.fill('#po-email', 'דנה@gmail.com'); await btn.click(); await pg.wait_for_timeout(120)
                hebrew = await pg.locator('#po-email-err').inner_text()
                check('אנגליות' in hebrew or 'English' in hebrew, f'{tag}: Hebrew letters → «{hebrew}»')
                for e in GOOD:
                    await pg.fill('#po-email', e); await pg.wait_for_timeout(60)
                    check(await pg.locator('#po-email-err:not([hidden])').count() == 0, f'{tag}: {e} accepted')
                for e, fix in TYPO.items():
                    await pg.fill('#po-email', e); await btn.click(); await pg.wait_for_timeout(120)
                    err = await pg.locator('#po-email-err').inner_text()
                    fb = pg.locator('#po-email-err .email-fix:not(.email-keep)')
                    good = fix in err and await fb.count() == 1 and not posts
                    if good:
                        box = await fb.bounding_box()
                        await fb.click(); await pg.wait_for_timeout(100)
                        good = await pg.input_value('#po-email') == fix and await pg.locator('#po-email-err:not([hidden])').count() == 0 and box['height'] >= 24
                    check(good, f'{tag}: typo {e} → «{err}», fix button sets {fix}')
                # the Sheet refuses the phone (old cached page) → message on the phone field, nothing else lost
                ans['j'] = {'ok': False, 'error': 'invalid phone', 'field': 'phone', 'reason': 'short'}
                await pg.fill('#po-email', 'dana@gmail.com'); await btn.click(); await pg.wait_for_timeout(500)
                perr = await pg.locator('#po-phone-err').inner_text() if await pg.locator('#po-phone-err:not([hidden])').count() else ''
                focused = await pg.evaluate('document.activeElement.id')
                check(('חסרות' in perr or 'missing' in perr) and focused == 'po-phone' and not await btn.is_disabled() and await pg.input_value('#po-name') == 'Test',
                      f'{tag}: Sheet refuses the phone → «{perr}» on the phone field, focus there')
                posts.clear(); ans['j'] = {'ok': True, 'id': 'SH-777'}
                await pg.fill('#po-phone', '050-7654321')
                # slow answer + spaces around email
                await pg.evaluate("document.querySelector('#order form')._slowMs = 1200")
                delay['s'] = 3.2
                await pg.fill('#po-email', '  dana@gmail.com  ')
                await btn.click(); await pg.wait_for_timeout(1800)
                st = await pg.inner_text('#order [data-status]')
                link = pg.locator('#order [data-status] a')
                href = await link.get_attribute('href') if await link.count() else ''
                check(await btn.is_disabled() and ('וואטסאפ' in st or 'WhatsApp' in st) and 'wa.me/972' in (href or ''),
                      f'{tag}: slow answer → «{st}» with WhatsApp link, still sending')
                await pg.wait_for_timeout(2500)
                check(await pg.locator('.sent-box').count() == 1 and len(posts) == 1, f'{tag}: confirmation after the slow answer, sent once')
                check(posts and posts[0].get('email') == ['dana@gmail.com'], f'{tag}: spaces removed before sending {posts and posts[0].get("email")}')
                await pg.screenshot(path=f'/home/claude/shots/email_slow_{(lang or "he/")[:2]}_{w}.png')
                await ctx.close()
            # newsletter slow line
            ctx = await b.new_context(viewport={'width': 390, 'height': 900})
            await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            async def slow(r):
                await asyncio.sleep(2.5)
                try: await r.fulfill(body='{"ok":true}', content_type='application/json')
                except Exception: pass
            await ctx.route('https://script.google.com/**', slow)
            await ctx.route('https://fonts.**', lambda r: r.abort())
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(BASE + lang + 'newsletter.html'); await pg.wait_for_timeout(600)
            f = pg.locator('form.newsletter-form').first
            await f.evaluate("f => f._slowMs = 800")
            await f.locator('[type=email]').fill('dana@gmail.com'); await f.locator('[type=checkbox]').check(); await f.locator('[type=submit]').click()
            await pg.wait_for_timeout(1300)
            st = await f.locator('[data-status]').inner_text()
            check('עדיין' in st or 'Still' in st, f'{lang or "he/"} newsletter slow → «{st}»')
            await pg.wait_for_timeout(2000)
            st = await f.locator('[data-status]').inner_text()
            check('עדיין' not in st and 'Still' not in st, f'{lang or "he/"} newsletter done → «{st}»')
            await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
