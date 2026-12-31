"""Security fixes on the site (28/12/2026): name with a link / too long refused in the order form (client + Sheet answer),
'limit' and 'captcha' answers shown, newsletter 'confirm' message (double opt-in), status 'limit', coupon 'limit',
Turnstile widget only when SITE.forms.turnstileSiteKey is set, and its token sent with the order. Hebrew + English."""
import asyncio, json
from urllib.parse import parse_qs
from playwright.async_api import async_playwright
import re
SD = re.sub(r"turnstileSiteKey: '[^']*'", "turnstileSiteKey: ''", open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }"))
fails = []
def need(c, m):
    print(('OK  ' if c else 'FAIL') + ' ' + m)
    if not c: fails.append(m)
FAKE_TS = """window.turnstile={render:function(el,o){var i=document.createElement('input');i.type='hidden';i.name='cf-turnstile-response';i.value='TOKEN1';el.appendChild(i);el.dataset.key=o.sitekey;window.__ts=(window.__ts||0)+1;return 'w'+window.__ts;},reset:function(id){window.__reset=(window.__reset||0)+1;}};setTimeout(function(){window.onTurnstileReady&&window.onTurnstileReady();},0);"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for withKey in (False, True):
            sd = SD.replace("turnstileSiteKey: ''", "turnstileSiteKey: '0xTESTKEY'") if withKey else SD
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            body_sd = sd
            async def sd_route(r): await r.fulfill(body=body_sd, content_type='application/javascript')
            await ctx.route('**/assets/site-data.js', sd_route)
            await ctx.route('https://challenges.cloudflare.com/**', lambda r: r.fulfill(body=FAKE_TS, content_type='application/javascript'))
            answer = {'v': {'ok': True, 'id': 'SH-2026-0099'}}; posts = []; gets = []
            async def gas(route):
                if route.request.method == 'POST': posts.append(parse_qs(route.request.post_data or ''))
                else: gets.append(route.request.url)
                await route.fulfill(body=json.dumps(answer['v']), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
            await ctx.route('https://script.google.com/**', gas)
            await ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
            await ctx.route('https://fonts.gstatic.com/**', lambda r: r.abort())
            await ctx.route('https://dns.google/**', lambda r: r.fulfill(body='{"Status":0,"Answer":[{"type":15,"data":"1 mx.x."}]}', content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
            pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            tag = 'key' if withKey else 'no key'
            for pre in ('', 'en/'):
                he = not pre; posts.clear()
                await pg.goto('file:///home/claude/site/' + pre + 'product.html#wall-shelf', wait_until='domcontentloaded'); await pg.wait_for_timeout(700)
                # Turnstile loads only when a form comes near the screen (speed check 31/12/2026)
                await pg.evaluate("document.querySelector('#order').scrollIntoView()"); await pg.wait_for_timeout(500)
                slots = await pg.evaluate("document.querySelectorAll('form[data-form] .cf-slot').length")
                need((slots > 0) == withKey, f'{tag} {pre or "he/"}: Turnstile slots in forms = {slots}')
                await pg.click('a[href="#order"]'); await pg.wait_for_timeout(300)
                # client-side name check
                await pg.fill('#po-name', 'דנה www.win.com'); await pg.fill('#po-phone', '0501234567'); await pg.fill('#po-email', 'dana.test@gmail.com')
                await pg.check('#order [name="delivery"][value="pickup"]')
                await pg.evaluate("(()=>{var s=document.querySelector('#po-colorsel');if(s&&!s.hidden&&!s.disabled){var o=[...s.options].find(o=>o.value);if(o){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));}}var i=document.querySelector('#po-color');if(i&&!i.disabled&&!i.hidden){i.value='RAL 9010';i.dispatchEvent(new Event('input',{bubbles:true}));}})()")
                await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(400)
                e = await pg.evaluate("(f=>{var p=document.getElementById(f.getAttribute('aria-describedby')||'');return [f.getAttribute('aria-invalid'), (f.closest('.field').querySelector('.field-error')||{}).textContent||'']})(document.querySelector('#po-name'))")
                need(e[0] == 'true' and ('קישור' in e[1] if he else 'link' in e[1]), f'{tag} {pre or "he/"}: name with a link → field error "{e[1]}"')
                need(not posts, f'{tag} {pre or "he/"}: nothing sent')
                maxlen = await pg.get_attribute('#po-name', 'maxlength'); need(maxlen == '40', 'name maxlength 40')
                # Sheet says: limit
                await pg.fill('#po-name', 'דנה כהן'); answer['v'] = {'ok': False, 'limit': True}
                await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(900)
                st = await pg.inner_text('#order [data-status]')
                if 'לתקן' in st or 'fix' in st: print('  invalid:', await pg.evaluate("[...document.querySelectorAll('#order [aria-invalid=true]')].map(e=>e.id+':'+e.value)"))
                need(('יותר מדי' in st) if he else ('Too many' in st), f'{tag} {pre or "he/"}: limit message "{st}"')
                if withKey:
                    need(posts and posts[-1].get('cf-turnstile-response') == ['TOKEN1'], f'{tag}: token sent with the order')
                    need(await pg.evaluate('window.__reset||0') >= 1, f'{tag}: widget reset after sending')
                # Sheet says: captcha
                answer['v'] = {'ok': False, 'captcha': True}; await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(900)
                st = await pg.inner_text('#order [data-status]')
                need(('רובוט' in st) if he else ('robot' in st), f'{tag} {pre or "he/"}: captcha message')
                # Sheet says: name (old cached page without the check)
                answer['v'] = {'ok': False, 'field': 'name', 'reason': 'long'}; await pg.click('#order button[type=submit]'); await pg.wait_for_timeout(900)
                e = await pg.evaluate("(document.querySelector('#po-name').closest('.field').querySelector('.field-error')||{}).textContent||''")
                need(('ארוך' in e) if he else ('too long' in e), f'{tag} {pre or "he/"}: Sheet name answer on the field "{e}"')
                posts.clear()
                # newsletter: confirm message
                nl = pg.locator('form[data-form="newsletter"]').first
                if await nl.count():
                    answer['v'] = {'ok': True, 'confirm': True}
                    await nl.locator('[type=email]').fill('dana.test@gmail.com')
                    cb = nl.locator('[type=checkbox]')
                    if await cb.count(): await cb.first.check()
                    await nl.locator('[type=submit]').click(); await pg.wait_for_timeout(1200)
                    st = await nl.locator('[data-status]').inner_text()
                    need(('לחצו על הקישור' in st) if he else ('click it to confirm' in st), f'{tag} {pre or "he/"}: newsletter confirm message "{st[:50]}"')
                # status page: limit
                answer['v'] = {'ok': False, 'reason': 'limit'}
                await pg.goto('file:///home/claude/site/' + pre + 'status.html', wait_until='domcontentloaded'); await pg.wait_for_timeout(500)
                await pg.fill('input[name="id"], #st-id', 'SH-2026-0001'); await pg.fill('input[type="tel"]', '0501234567')
                await pg.click('form [type=submit]'); await pg.wait_for_timeout(800)
                msg = await pg.evaluate("[...document.querySelectorAll('[data-state=error]')].map(e=>e.textContent).join(' ')")
                need(('שעה' in msg) if he else ('hour' in msg), f'{tag} {pre or "he/"}: status limit "{msg[:60]}"')
            need(not errs, f'{tag}: no page errors {errs}')
            await ctx.close()
        await b.close()
    print('FAILS:', len(fails))
    if fails: raise SystemExit(1)
asyncio.run(main())
