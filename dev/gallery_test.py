"""Product gallery: arrows, swipe (scroll), keyboard, thumbnails, counter; RTL and LTR; one-photo products."""
import asyncio, re, os
from PIL import Image
# temporary sample photos (deleted at the end, never committed)
PHOTOS = ['/home/claude/site/photos/zz-gal-%d.jpg' % k for k in range(1, 5)]
for k, (c, f) in enumerate(zip([(160,110,70),(90,120,80),(70,90,130),(150,70,60)], PHOTOS)): Image.new('RGB', (1600, 1200), c).save(f)
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
i = BASE.index('window.PRODUCTS')
PH = "[{ src: 'photos/zz-gal-1.jpg', alt: 'A', alt_he: 'א' }, { src: 'photos/zz-gal-2.jpg', alt: 'B', alt_he: 'ב' }, { src: 'photos/zz-gal-3.jpg', alt: 'C', alt_he: 'ג' }, { src: 'photos/zz-gal-4.jpg', alt: 'D', alt_he: 'ד' }]"
SD = BASE[:i] + re.sub(r"(id: 'wall-shelf',[\s\S]*?photos: )\[\]", r"\g<1>" + PH, BASE[i:], count=1)
SD = SD[:i] + re.sub(r"(id: 'step-stool',[\s\S]*?photos: )\[\]", r"\g<1>[{ src: 'photos/zz-gal-1.jpg', alt: 'A', alt_he: 'א' }]", SD[i:], count=1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for u, vw in [('product.html#wall-shelf', 1280), ('en/product.html#wall-shelf', 1280), ('product.html#wall-shelf', 390)]:
            pg = await b.new_page(viewport={'width': vw, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
            await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(600)
            st = lambda: pg.evaluate("({n: document.querySelector('[data-gal-cur]').textContent, thumb: [...document.querySelectorAll('.gallery-thumbs .thumb')].findIndex(b => b.getAttribute('aria-current') === 'true') + 1, prev: document.querySelector('.gallery-nav.prev').disabled, next: document.querySelector('.gallery-nav.next').disabled})")
            out = [await st()]
            await pg.click('.gallery-nav.next'); await pg.wait_for_timeout(700); out.append(await st())
            await pg.click('.gallery-nav.next'); await pg.wait_for_timeout(700); out.append(await st())
            await pg.click('.gallery-thumbs .thumb:nth-child(4)'); await pg.wait_for_timeout(700); out.append(await st())
            await pg.click('.gallery-nav.prev'); await pg.wait_for_timeout(700); out.append(await st())
            # swipe = scroll the track by one slide width toward the next photo
            await pg.evaluate("(() => { const t = document.querySelector('.gallery-track'); const he = document.documentElement.dir === 'rtl'; t.scrollBy({left: (he ? 1 : -1) * t.clientWidth}); })()"); await pg.wait_for_timeout(500); out.append(await st())
            await pg.focus('.gallery-track'); await pg.keyboard.press('End'); await pg.wait_for_timeout(600); out.append(await st())
            await pg.keyboard.press('Home'); await pg.wait_for_timeout(600); out.append(await st())
            await pg.keyboard.press('ArrowLeft' if '/en/' not in u and not u.startswith('en/') else 'ArrowRight'); await pg.wait_for_timeout(600); out.append(await st())
            vis = await pg.evaluate("(() => { const t = document.querySelector('.gallery-track').getBoundingClientRect(); return [...document.querySelectorAll('.gallery-slide img')].findIndex(im => Math.abs(im.getBoundingClientRect().left - t.left) < 5) + 1; })()")
            print(u, vw, ' -> '.join(f"{o['n']}/t{o['thumb']}{'P' if o['prev'] else ''}{'N' if o['next'] else ''}" for o in out), '| visible slide:', vis, '| overflow:', await pg.evaluate("document.documentElement.scrollWidth > innerWidth"), errs)
            # arrows must point outward: the left button points left, the right button points right
            out_ok = await pg.evaluate("[...document.querySelectorAll('.gallery-nav')].every(b => { const r = b.getBoundingClientRect(), g = b.parentElement.getBoundingClientRect(); const left = r.left + r.width / 2 < g.left + g.width / 2; return left === b.querySelector('path').getAttribute('d').startsWith('M15'); })")
            print('  arrows point outward:', out_ok)
            await pg.click('.gallery-nav.next'); await pg.wait_for_timeout(600)
            await pg.locator('.gallery').screenshot(path=f"/home/claude/shots/gal-{'en' if u.startswith('en') else 'he'}-{vw}.png")
            await pg.close()
        pg = await b.new_page(viewport={'width': 1280, 'height': 900})
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await pg.goto('file:///home/claude/site/product.html#step-stool'); await pg.wait_for_timeout(500)
        print('one photo -> arrows:', await pg.locator('.gallery-nav').count(), '| counter:', await pg.locator('.gallery-count').count(), '| thumbs hidden:', await pg.evaluate("document.querySelector('.gallery-thumbs').hidden"))
        await b.close()
try:
    asyncio.run(main())
finally:
    for f in PHOTOS:
        if os.path.exists(f): os.remove(f)
