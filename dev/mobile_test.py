"""Phone layout: two products per row on shop / home / 'you may also like' at 390px (one wide row stays at 1280),
text boxes at 16px+ on phones (no iPhone zoom-in), footer links 44px tall, footer's last line not under the floating buttons,
no horizontal scroll, tick boxes 24×24 even next to long labels. Hebrew + English."""
import asyncio
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
PAGES = ['index.html', 'collection.html', 'plans.html', 'product.html#dining-table', 'status.html', 'newsletter.html', 'room.html', 'studio.html']
COLS = "(sel) => { const g = document.querySelector(sel); if (!g) return null; const xs = new Set([...g.children].filter(c => c.offsetParent).slice(0, 4).map(c => Math.round(c.getBoundingClientRect().top))); const first = [...g.children].filter(c => c.offsetParent); if (!first.length) return 0; const top = Math.round(first[0].getBoundingClientRect().top); return first.filter(c => Math.round(c.getBoundingClientRect().top) === top).length; }"
CHECK = """(() => {
  const small = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]),select,textarea')]
    .filter(e => e.offsetParent && !e.closest('.hp')).filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.name || e.id);
  const shortLinks = [...document.querySelectorAll('.site-footer nav a')].filter(a => a.offsetParent && a.getBoundingClientRect().height < 44).map(a => a.innerText);
  const squashed = [...document.querySelectorAll('input[type=checkbox],input[type=radio]')].filter(e => e.offsetParent && !e.closest('.hp') && !e.closest('.rev-star-row'))   // star radios are hidden; the big ★ labels are the tap targets
    .filter(e => { const r = e.getBoundingClientRect(); return r.width < 23.5 || r.height < 23.5; }).map(e => e.name || e.id);
  return { small, shortLinks, squashed, scroll: document.documentElement.scrollWidth > innerWidth };
})()"""
COVER = """(() => {
  const fixed = [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed').map(e => e.getBoundingClientRect()).filter(r => r.height > 0 && r.top > innerHeight / 2);
  const items = [...document.querySelectorAll('.site-footer a, .site-footer p')].filter(e => e.offsetParent).map(e => ({ t: e.innerText.slice(0, 20), r: e.getBoundingClientRect() }));
  return items.filter(i => fixed.some(f => !(i.r.right < f.left || i.r.left > f.right || i.r.bottom < f.top || i.r.top > f.bottom))).map(i => i.t);
})()"""

async def main():
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for lang in ('he', 'en'):
            for vw in (390, 1280):
                phone = vw < 600
                for u in PAGES:
                    ctx = await b.new_context(viewport={'width': vw, 'height': 844}, is_mobile=phone, has_touch=phone)
                    pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                    await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                    await pg.goto('file:///home/claude/site/' + ('en/' if lang == 'en' else '') + u); await pg.wait_for_timeout(700)
                    tag = f'{lang} {vw} {u}:'
                    for sel in ('[data-collection]', '[data-new]', '[data-related]'):
                        n = await pg.evaluate(f'({COLS})("{sel}")')
                        if n:
                            check(n == 2 if phone else n >= 3, f'{tag} {sel} {n} per row')
                    n = await pg.evaluate(f'({COLS})("[data-catalogue]")')  # build plans: also 2 per row on phones (owner task 2026-12-05)
                    if n and phone: check(n == 2, f'{tag} plan cards {n} per row')
                    r = await pg.evaluate(CHECK)
                    check(not r['scroll'], f'{tag} no horizontal scroll')
                    check(not r['squashed'], f'{tag} tick boxes stay 24×24 (not squeezed by long labels) {r["squashed"]}')
                    if phone:
                        check(not r['small'], f'{tag} text boxes ≥16px {r["small"]}')
                        check(not r['shortLinks'], f'{tag} footer links ≥44px tall {r["shortLinks"][:3]}')
                        await pg.evaluate("document.documentElement.style.scrollBehavior='auto'; scrollTo(0, document.documentElement.scrollHeight)")
                        await pg.wait_for_timeout(200)
                        c = await pg.evaluate(COVER)
                        check(not c, f'{tag} footer not under floating buttons {c}')
                    if u == 'collection.html':
                        await pg.screenshot(path=f'/home/claude/shots/mobile-shop-{lang}-{vw}.png')
                    await ctx.close()
        check(not errs, 'no page errors ' + str(errs[:2]))
        await b.close()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
