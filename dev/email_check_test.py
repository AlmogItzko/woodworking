"""Email check (assets/forms.js), order form + newsletter, he/en, 390/1280:
- the owner's cases: almog.itzko@fdsfdgmail.com and almog.itzko@gmail.commm are refused with 'Did you mean …@gmail.com?' + fix button;
- typos of big providers, wrong endings (.commm/.con), missing @, comma, www., example addresses, Hebrew letters, spaces → refused, nothing sent;
- real addresses (walla.co.il, outlook.co.il, mail.com, company.co.il, sub domains, +tags) pass;
- domain lookup: no such domain / no mail → refused; lookup down → accepted and sent;
- 'My address is correct' accepts a look-alike domain (lookup still runs)."""
import asyncio, json, urllib.parse
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
DNS = {'company.co.il': 'mx', 'sub.company.co.il': 'mx', 'fdsfd.com': 'nx', 'nomail-here.com': 'empty', 'blocked.co.il': 'nullmx', 'gmial.co.il': 'mx', 'company.studio': 'mx', 'company.xyzq': 'nx'}
BAD = {  # address → expected fix ('' = no fix button)
    'almog.itzko@fdsfdgmail.com': 'almog.itzko@gmail.com', 'almog.itzko@gmail.commm': 'almog.itzko@gmail.com', 'dana@gmial.com': 'dana@gmail.com',
    'dana@gmail.con': 'dana@gmail.com', 'dana@gmail.co.il': 'dana@gmail.com', 'dana@gmail': 'dana@gmail.com', 'dana@wala.co.il': 'dana@walla.co.il',
    'dana@walla.co.i': 'dana@walla.co.il', 'dana@hotmial.com': 'dana@hotmail.com', 'dana@company.commm': 'dana@company.com', 'dana@company.con': 'dana@company.com',
    'danagmail.com': 'dana@gmail.com', 'dana@gmail,com': 'dana@gmail.com', 'dana@www.gmail.com': 'dana@gmail.com', 'dana@gmail.com.': 'dana@gmail.com',
    'dana': '', 'dana@@gmail.com': '', 'da na@gmail.com': '', 'דנה@gmail.com': '', '.dana@gmail.com': '', 'dana..x@gmail.com': '', 'dana@-x.com': '',
    'dana@x_y.com': '', 'dana@1.2.3.4': '', 'dana@example.com': '', 'dana@fdsfd.com': '', 'dana@nomail-here.com': '', 'dana@blocked.co.il': '', 'dana@company.xyzq': ''}
GOOD = ['dana@walla.co.il', 'dana@outlook.co.il', 'dana@mail.com', 'Dana.Levi+shop@company.co.il', 'dana@sub.company.co.il', 'dana@company.studio', 'dana@hotmail.co.il', 'dana@012.net.il']
async def main():
    ok = True
    def check(c, m):
        nonlocal ok
        print(('OK  ' if c else 'FAIL') + ' ' + m); ok = ok and c
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        posts, lookups, dns_down = [], [], {'v': False}
        async def dns(route):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query); name, typ = q['name'][0], q['type'][0]; lookups.append(name)
            if dns_down['v']: await route.abort(); return
            k = DNS.get(name, 'mx')
            j = {'Status': 3} if k == 'nx' else {'Status': 0, 'Answer': [{'type': 15, 'data': '10 mx.' + name + '.'}]} if k == 'mx' else \
                {'Status': 0, 'Answer': [{'type': 15, 'data': '0 .'}]} if k == 'nullmx' and typ == 'MX' else {'Status': 0}
            await route.fulfill(body=json.dumps(j), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        async def gas(route):
            posts.append(route.request.post_data or '')
            await route.fulfill(body=json.dumps({'ok': True, 'id': 'SH-2026-0099'}), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        errs = []
        for lang in ('', 'en/'):
            for w in (390, 1280):
                tag = f'{lang or "he/"} {w}'
                ctx = await b.new_context(viewport={'width': w, 'height': 900})
                await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await ctx.route('https://dns.google/**', dns); await ctx.route('https://script.google.com/**', gas)
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto('file:///home/claude/site/' + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(800)
                btn = pg.locator('#order [type=submit]')
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567')
                await pg.check('#order [name="delivery"][value="pickup"]')
                posts.clear(); wrong = []
                for e, fix in BAD.items():
                    await pg.fill('#po-email', e); await btn.click(); await pg.wait_for_timeout(150)
                    shown = await pg.locator('#po-email-err:not([hidden])').count()
                    fb = pg.locator('#po-email-err .email-fix:not(.email-keep)')
                    if not shown or (fix and not await fb.count()) or (not fix and await fb.count()): wrong.append(e); continue
                    if fix:
                        await fb.click(); await pg.wait_for_timeout(100)
                        if await pg.input_value('#po-email') != fix: wrong.append(e + ' (fix → ' + await pg.input_value('#po-email') + ')')
                check(not wrong and not posts, f'{tag}: {len(BAD)} wrong addresses refused (with the right fix), nothing sent {wrong}')
                msg = None
                await pg.fill('#po-email', 'almog.itzko@gmail.commm'); await btn.click(); await pg.wait_for_timeout(150)
                msg = await pg.inner_text('#po-email-err')
                check('gmail.com' in msg and ('התכוונתם' in msg or 'Did you mean' in msg), f'{tag}: message «{msg}»')
                await pg.fill('#po-email', 'dana@fdsfd.com'); await btn.click(); await pg.wait_for_timeout(200)
                msg = await pg.inner_text('#po-email-err')
                check('fdsfd.com' in msg, f'{tag}: no such domain message «{msg}»')
                # good ones pass (field shows no error after leaving it)
                bad_good = []
                await pg.fill('#po-name', '')   # name missing → nothing is sent, but the email is still checked
                for e in GOOD:
                    await pg.fill('#po-email', e); await btn.click(); await pg.wait_for_timeout(150)
                    if await pg.locator('#po-email-err:not([hidden])').count(): bad_good.append(e)
                check(not bad_good, f'{tag}: real addresses accepted {bad_good}')
                await pg.fill('#po-name', 'Test')
                # keep button: look-alike domain that the person says is right
                await pg.fill('#po-email', 'dana@gmial.co.il'); await btn.click(); await pg.wait_for_timeout(150)
                kb = pg.locator('#po-email-err .email-keep')
                check(await kb.count() == 1, f'{tag}: "my address is correct" button shown')
                await kb.click(); await pg.wait_for_timeout(200)
                check(await pg.locator('#po-email-err:not([hidden])').count() == 0, f'{tag}: kept address accepted')
                await btn.click(); await pg.wait_for_timeout(500)
                sent = posts and 'gmial.co.il' in urllib.parse.unquote_plus(posts[-1])
                check(bool(sent), f'{tag}: order sent with the kept address')
                await ctx.close()
                # lookup down → accepted
                ctx = await b.new_context(viewport={'width': w, 'height': 900}); dns_down['v'] = True
                await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await ctx.route('https://dns.google/**', dns); await ctx.route('https://script.google.com/**', gas)
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.goto('file:///home/claude/site/' + lang + 'product.html#balcony-bench'); await pg.wait_for_timeout(800)
                await pg.fill('#po-name', 'Test'); await pg.fill('#po-phone', '050-1234567'); await pg.check('#order [name="delivery"][value="pickup"]')
                posts.clear(); await pg.fill('#po-email', 'dana@company.co.il'); await pg.locator('#order [type=submit]').click(); await pg.wait_for_timeout(600)
                check(len(posts) == 1, f'{tag}: lookup unavailable → order still sent')
                dns_down['v'] = False
                # newsletter form uses the same rules
                await pg.goto('file:///home/claude/site/' + lang + 'newsletter.html'); await pg.wait_for_timeout(600)
                f = pg.locator('form[data-form]').first
                posts.clear(); await f.locator('[type=email]').fill('almog.itzko@gmail.commm'); await f.locator('[type=checkbox]').check(); await f.locator('[type=submit]').click(); await pg.wait_for_timeout(200)
                check(not posts and await f.locator('.field-error:not([hidden]) .email-fix').count() >= 1, f'{tag}: newsletter refuses gmail.commm with a fix')
                await pg.screenshot(path=f'/home/claude/shots/email_check_{(lang or "he/")[:2]}_{w}.png')
                await ctx.close()
        check(not errs, 'no page errors ' + '; '.join(errs[:3]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
asyncio.run(main())
