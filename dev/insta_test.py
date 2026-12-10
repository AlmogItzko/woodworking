"""Home page 'From the workshop on Instagram': shown only when the Sheet's הגדרות row 'סרטון אינסטגרם בעמוד הבית'
has an Instagram link (sent as settings.instagramVideo); embedded video with a title, 'Watch on Instagram' and 'Follow us'
links open in a new tab; no link / a wrong link → section hidden. Hebrew and English, 390 and 1280, no overflow."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'file:///home/claude/site/'
FILE_SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
fails = []
def need(c, m):
    print(('OK  ' if c else 'FAIL') + ' ' + m)
    if not c: fails.append(m)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        c0 = await b.new_context(); await c0.route('**/assets/site-data.js', lambda r: r.fulfill(body=FILE_SD, content_type='application/javascript'))
        pg = await c0.new_page(); await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(600)
        prods = await pg.evaluate('window.PRODUCTS'); await c0.close()
        for link, expect in (('https://www.instagram.com/reels/DAbc_12-x/?igsh=abc', 'https://www.instagram.com/reel/DAbc_12-x/'),
                             ('https://instagram.com/_wood.nuts_/p/C9xyz/', 'https://www.instagram.com/p/C9xyz/'),
                             ('', None), ('https://example.com/reel/abc/', None)):
            for vw in (390, 1280):
                ctx = await b.new_context(viewport={'width': vw, 'height': 900})
                body = json.dumps({'ok': True, 'products': prods, 'settings': {'ordersOpen': True, 'instagramVideo': link}})
                await ctx.route('https://script.google.com/**', (lambda bd: (lambda r: r.fulfill(body=bd, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})))(body))
                await ctx.route('https://www.instagram.com/**', lambda r: r.fulfill(body='<p>video</p>', content_type='text/html'))
                pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                for pre in ('', 'en/'):
                    await pg.goto(BASE + pre + 'index.html'); await pg.evaluate('try{localStorage.clear()}catch(e){}')
                    await pg.reload(); await pg.wait_for_timeout(700)
                    tag = f'{pre or "he/"} {vw} {link or "(empty)"}'
                    shown = await pg.evaluate("!document.getElementById('instagram').hidden")
                    need(shown == bool(expect), f'{tag}: section shown = {shown}')
                    if expect:
                        src = await pg.get_attribute('[data-insta-box] iframe', 'src')
                        title = await pg.get_attribute('[data-insta-box] iframe', 'title')
                        need(src == expect + 'embed/', f'{tag}: embed src {src}')
                        need(bool(title), f'{tag}: iframe has a title')
                        links = await pg.evaluate("[...document.querySelectorAll('#instagram a')].map(a=>[a.href,a.target,a.textContent])")
                        need(len(links) == 2 and all(t == '_blank' for _, t, _ in links), f'{tag}: 2 links in a new tab {links}')
                        need(any(h == expect for h, _, _ in links) and any('_wood.nuts_' in h for h, _, _ in links), f'{tag}: video + profile links')
                        box = await pg.evaluate("(()=>{const r=document.querySelector('[data-insta-box] iframe').getBoundingClientRect();return [r.left,r.right,innerWidth]})()")
                        need(box[0] >= 0 and box[1] <= box[2], f'{tag}: video inside the window {box}')
                        over = await pg.evaluate('document.documentElement.scrollWidth > innerWidth')
                        need(not over, f'{tag}: no sideways scroll')
                        if vw == 390 and pre == '' and 'reel' in expect:
                            await pg.locator('#instagram').screenshot(path='/home/claude/shots/insta_he_390.png')
                        if vw == 1280 and pre == 'en/' and 'reel' in expect:
                            await pg.locator('#instagram').screenshot(path='/home/claude/shots/insta_en_1280.png')
                need(not errs, f'{vw} {link}: no page errors {errs}')
                await ctx.close()
        await b.close()
    print('FAILS:', len(fails))
    if fails: raise SystemExit(1)
asyncio.run(main())
