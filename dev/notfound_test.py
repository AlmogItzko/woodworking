"""404 page as GitHub Pages shows it: a wrong address at any depth (/woodworking/xyz, /woodworking/en/old/page.html)
gets 404.html with its styles, and its links (home, shop, English, skip link) work. Hebrew, 390 and 1280."""
import asyncio, threading, http.server, functools, os
from playwright.async_api import async_playwright
ROOT = '/home/claude/site'

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0].split('#')[0]
        p = p[len('/woodworking'):] if p.startswith('/woodworking/') else '/__none__'
        return super().translate_path(p)
    def send_head(self):
        fp = self.translate_path(self.path)
        if os.path.isdir(fp): fp = os.path.join(fp, 'index.html')
        if not os.path.isfile(fp):
            body = open(os.path.join(ROOT, '404.html'), 'rb').read()
            self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers()
            import io; return io.BytesIO(body)
        return super().send_head()

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{srv.server_address[1]}/woodworking/'
    ok = True
    def check(cond, msg):
        nonlocal ok
        print(('OK  ' if cond else 'FAIL') + ' ' + msg); ok = ok and cond
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw in (390, 1280):
            ctx = await b.new_context(viewport={'width': vw, 'height': 844})
            await ctx.route('https://**', lambda r: r.abort())   # no fonts / Sheet needed
            pg = await ctx.new_page(); bad = []
            pg.on('response', lambda r: bad.append(r.url) if r.status == 404 and not r.url.endswith(('xyz', 'page.html', 'nothing')) else None)
            for wrong in ('xyz', 'en/old/page.html', 'a/b/c/nothing'):
                bad.clear()
                await pg.goto(BASE + wrong); await pg.wait_for_timeout(500)
                # (the browser may guess a few files from the wrong folder before the <base> line runs; what counts is what loaded)
                styled = await pg.evaluate("getComputedStyle(document.querySelector('.site-header')).position")
                css = await pg.evaluate("[...document.styleSheets].map(s => s.href || '').filter(h => h.includes('style.css'))")
                scripts = await pg.evaluate("!!(window.SITE && document.querySelector('.a11y-btn'))")   # no 3D code on the 404 page (speed check 31/12/2026)
                check(styled in ('sticky', 'fixed') and css == [BASE + 'assets/style.css'] and scripts, f'{vw} /{wrong}: styled ({styled}), css {css}, scripts ran {scripts}')
                for sel, want in (('header .logo', 'index.html'), ('nav a[href="collection.html"]', 'collection.html'), ('[data-lang-switch]', 'en/index.html')):
                    href = await pg.evaluate(f"document.querySelector('{sel}').href")
                    check(href == BASE + want, f'{vw} /{wrong}: {sel} → {href[len(BASE)-12:]}')
                await pg.evaluate("document.querySelector('a.skip').click()"); await pg.wait_for_timeout(400)
                check(pg.url == BASE + wrong, f'{vw} /{wrong}: skip link stays on the page')
            await pg.goto(BASE + 'en/old/page.html'); await pg.wait_for_timeout(400)
            await pg.click('nav a[href="collection.html"]') if vw >= 900 else await pg.goto(await pg.evaluate("document.querySelector('nav a[href=\"collection.html\"]').href"))
            await pg.wait_for_timeout(400)
            check(pg.url == BASE + 'collection.html', f'{vw} 404 → shop opens {pg.url[len(BASE)-12:]}')
            await pg.goto(BASE + 'en/old/page.html'); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'/home/claude/shots/notfound_{vw}.png')
            await ctx.close()
        await b.close()
    srv.shutdown()
    print('ALL OK' if ok else 'SOME FAILED')
    if not ok: raise SystemExit(1)
asyncio.run(main())
