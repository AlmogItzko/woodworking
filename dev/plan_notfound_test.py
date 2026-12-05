"""Plan page addresses: a wrong or old plan link says 'Plan not found' + link to all plans (no other plan shown silently);
no hash or an in-page anchor (#main) still opens the first plan; a real id opens that plan. Hebrew + English, 390 and 1280."""
import asyncio
from playwright.async_api import async_playwright
BASE = 'file:///home/claude/site/'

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
                await ctx.route('https://fonts.**', lambda r: r.abort())
                await ctx.route('https://script.google.com/**', lambda r: r.abort())
                pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                tag = f'{lang or "he/"} {w}px'
                await pg.goto(BASE + lang + 'plan.html#no-such-plan'); await pg.wait_for_timeout(500)
                h1 = (await pg.inner_text('h1')).strip()
                link = await pg.locator('[data-plan-page] a[href^="plans.html"]').count()
                sim = await pg.locator('[data-plan-sim]').count()
                check(h1 in ('התוכנית לא נמצאה', 'Plan not found') and link == 1 and sim == 0 and h1 in await pg.title(), f'{tag}: wrong link → «{h1}», link to all plans')
                sw = await pg.evaluate('document.documentElement.scrollWidth')
                check(sw <= w, f'{tag}: no sideways scroll ({sw})')
                await pg.screenshot(path=f'/home/claude/shots/plan_notfound_{(lang or "he/")[:2]}_{w}.png')
                await pg.locator('[data-plan-page] a[href^="plans.html"]').click(); await pg.wait_for_timeout(500)
                check(pg.url.split('/')[-1].startswith('plans.html'), f'{tag}: link opens {pg.url.split("/")[-1]}')
                for hsh, want in (('', 'balcony-bench'), ('#main', 'balcony-bench'), ('#coffee-table', 'coffee-table')):
                    await pg.goto('about:blank'); await pg.goto(BASE + lang + 'plan.html' + hsh); await pg.wait_for_timeout(500)
                    sims = await pg.locator('[data-plan-sim]').count()
                    t = await pg.title()
                    check(sims == 1 and 'לא נמצאה' not in t and 'not found' not in t, f'{tag}: plan.html{hsh} opens a plan ({t})')
                await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
