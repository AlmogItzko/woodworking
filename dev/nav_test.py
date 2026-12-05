"""Moving between pages: language switch keeps the product / plan / shop category, browser Back returns to it,
shop card → product page, and a 'you may also like' product or another plan opens at the TOP of the page (not where you were)."""
import asyncio
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
BASE = 'file:///home/claude/site/'

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for vw in (390, 1280):
            ctx = await b.new_context(viewport={'width': vw, 'height': 844}, is_mobile=vw < 600, has_touch=vw < 600)
            await ctx.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            here = lambda: pg.url.split('/site/')[1]
            for start, sel, other in [('product.html#dining-table', 'h1', 'en/product.html#dining-table'),
                                      ('plan.html#coffee-table', 'h1', 'en/plan.html#coffee-table'),
                                      ('collection.html#outdoor', '[data-coll-title]', 'en/collection.html#outdoor'),
                                      ('en/collection.html#small', '[data-coll-title]', 'collection.html#small')]:
                await pg.goto(BASE + start); await pg.wait_for_timeout(700)
                t1 = (await pg.inner_text(sel)).strip()
                await pg.evaluate("document.querySelector('[data-lang-switch]').click()"); await pg.wait_for_timeout(900)
                t2 = (await pg.inner_text(sel)).strip()
                check(here() == other and t2 and t2 != t1, f'{vw} {start}: language switch → {here()} «{t2}»')
                await pg.go_back(); await pg.wait_for_timeout(800)
                check(here() == start and (await pg.inner_text(sel)).strip() == t1, f'{vw} {start}: Back returns «{t1}»')
            await pg.goto(BASE + 'collection.html'); await pg.wait_for_timeout(700)
            name = (await pg.inner_text('[data-collection] .p-name a >> nth=2')).strip()
            await pg.click('[data-collection] .p-name a >> nth=2'); await pg.wait_for_timeout(900)
            check(here().startswith('product.html#') and (await pg.inner_text('h1')).strip() == name, f'{vw} shop card → {here()} «{name}»')
            for page, grid in [('product.html#dining-table', '[data-related]'), ('plan.html#coffee-table', '[data-more]')]:
                await pg.goto(BASE + page); await pg.wait_for_timeout(700)
                link = pg.locator(grid + ' a[href*="#"]').first
                target = await link.get_attribute('href')
                await link.scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
                await link.click(); await pg.wait_for_timeout(1000)
                y = await pg.evaluate('scrollY')
                check(here().endswith(target.split('#')[1]) and y < 50, f'{vw} {page} → {target}: opens at the top (scrollY {y})')
            # in-page links (skip link, 'Built. Get the plan / Order yours') keep the item or filter in the address
            for page, sel in [('plan.html#coffee-table', 'a.skip'), ('plan.html#coffee-table', '[data-done]'), ('product.html#coffee-table', 'a.skip'),
                              ('product.html#coffee-table', '[data-done]'), ('collection.html#outdoor', 'a.skip'), ('en/plan.html#oak-bed', 'a.skip')]:
                await pg.goto(BASE + page); await pg.wait_for_timeout(700)
                h = (await pg.inner_text('h1')).strip()
                await pg.evaluate(f"document.querySelector('{sel}').click()"); await pg.wait_for_timeout(900)
                foc = await pg.evaluate('document.activeElement.id || document.activeElement.tagName')
                await pg.reload(); await pg.wait_for_timeout(700)
                check(here() == page and (await pg.inner_text('h1')).strip() == h, f'{vw} {page} {sel}: stays on «{h}» (focus {foc}), also after reload')
            # the 'Built. Order yours / Get the plan' badge is hidden until the build ends, but shows when a keyboard user tabs onto it
            for page in ('plan.html#coffee-table', 'en/product.html#dining-table'):
                await pg.goto(BASE + page); await pg.wait_for_timeout(700)
                await pg.focus('[data-done]'); await pg.keyboard.press('Shift+Tab'); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(600)
                op = await pg.evaluate("document.activeElement.matches('[data-done]') ? getComputedStyle(document.activeElement).opacity : 'not focused'")
                check(op == '1', f'{vw} {page}: done badge visible on keyboard focus (opacity {op})')
            # phone menu: closes after a same-page link (it covered the contact heading), with Esc (focus back on the button) and a tap outside
            if vw < 600:
                for lang in ('', 'en/'):
                    await pg.goto(BASE + lang + 'studio.html'); await pg.wait_for_timeout(600)
                    is_open = lambda: pg.evaluate("document.querySelector('#nav').classList.contains('open') + '/' + document.querySelector('.menu-toggle').getAttribute('aria-expanded')")
                    await pg.click('.menu-toggle'); await pg.wait_for_timeout(200)
                    o1 = await is_open()
                    await pg.click('#nav a[href$="#contact"]'); await pg.wait_for_timeout(900)
                    o2 = await is_open()
                    hidden = await pg.evaluate("(() => { const h = document.querySelector('#contact h2, #contact'); return h.getBoundingClientRect().top < document.querySelector('header').getBoundingClientRect().bottom - 2; })()")
                    check(o1 == 'true/true' and o2 == 'false/false' and not hidden, f'{lang}studio menu → contact: menu closes ({o1} → {o2}), heading not under the header')
                    await pg.click('.menu-toggle'); await pg.wait_for_timeout(200)
                    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
                    foc = await pg.evaluate("document.activeElement.classList.contains('menu-toggle')")
                    check(await is_open() == 'false/false' and foc, f'{lang}menu: Esc closes it, focus back on the menu button')
                    await pg.click('.menu-toggle'); await pg.wait_for_timeout(200)
                    await pg.evaluate("document.querySelector('main').click()"); await pg.wait_for_timeout(200)
                    check(await is_open() == 'false/false', f'{lang}menu: tap outside closes it')
            await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
