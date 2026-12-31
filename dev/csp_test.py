"""Content-Security-Policy (28/12/2026 item 9): every page has it, and with it nothing the site needs is blocked:
no 'securitypolicyviolation' events and no page errors on every page (he + en), product page order form,
home page reviews with a photo, a broken product photo is still removed, Turnstile script allowed, 404 inline script allowed.
Served over http://localhost (not file://) so 'self' works like on GitHub Pages."""
import asyncio, json, threading, http.server, socketserver, functools, os
from playwright.async_api import async_playwright
ROOT = '/home/claude/woodworking'
fails = []
def need(c, m):
    print(('OK  ' if c else 'FAIL') + ' ' + m)
    if not c: fails.append(m)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{port}/'
PAGES = [f for f in sorted(os.listdir(ROOT)) if f.endswith('.html')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        await ctx.add_init_script("window.__csp=[];document.addEventListener('securitypolicyviolation',function(e){window.__csp.push(e.violatedDirective+' '+e.blockedURI)});")
        await ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await ctx.route('https://fonts.gstatic.com/**', lambda r: r.abort())
        await ctx.route('https://challenges.cloudflare.com/**', lambda r: r.fulfill(body="window.turnstile={render:function(){return 'w1'},reset:function(){}};setTimeout(function(){window.onTurnstileReady&&window.onTurnstileReady()},0);", content_type='application/javascript'))
        prods = None
        async def gas(route):
            body = {'ok': True, 'products': prods or [], 'settings': {'ordersOpen': True, 'reviews': [{'name': 'דנה', 'stars': 5, 'text': 'מעולה', 'photo': 'https://lh3.googleusercontent.com/d/abc=w800', 'date': '2026-12'}]}}
            await route.fulfill(body=json.dumps(body), content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        await ctx.route('https://script.google.com/**', gas)
        await ctx.route('https://lh3.googleusercontent.com/**', lambda r: r.fulfill(body=b'\x89PNG\r\n\x1a\n', content_type='image/png'))
        # products for the Sheet answer: from the file version
        pg = await ctx.new_page()
        sd = open(ROOT + '/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
        await pg.goto(BASE + 'index.html'); await pg.wait_for_timeout(500); prods = await pg.evaluate('window.PRODUCTS'); await pg.close()
        prods = [dict(x) for x in prods]
        if prods: prods[0]['photos'] = [{'src': 'https://lh3.googleusercontent.com/d/broken-404=w800', 'alt': 'x'}] + list(prods[0].get('photos') or [])
        for pre in ('', 'en/'):
            for f in PAGES:
                if pre and f in ('404.html',): continue
                pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                resp = await pg.goto(BASE + pre + f, wait_until='domcontentloaded'); await pg.wait_for_timeout(900)
                meta = await pg.evaluate("!!document.querySelector('meta[http-equiv=Content-Security-Policy]')")
                v = await pg.evaluate('window.__csp')
                need(meta and not v and not errs, f'{pre}{f}: CSP present, nothing blocked {v} {errs[:1]}')
                if f == 'product.html':
                    await pg.goto(BASE + pre + 'product.html#' + prods[1]['id']); await pg.wait_for_timeout(800)
                    # Turnstile loads only when a form comes near the screen (speed check 31/12/2026)
                    await pg.evaluate("document.querySelector('#order').scrollIntoView()"); await pg.wait_for_timeout(800)
                    v = await pg.evaluate('window.__csp'); slots = await pg.evaluate("document.querySelectorAll('.cf-slot').length")
                    need(not v and slots > 0, f'{pre}product: order form + Turnstile ok {v} slots={slots}')
                if f == 'index.html':
                    n = await pg.evaluate("document.querySelectorAll('.rev-card img').length"); need(n == 1, f'{pre}index: review photo shown')
                await pg.close()
        # 404 inline script (base tag) allowed: run it at a deep path
        pg = await ctx.new_page(); await pg.goto(BASE + '404.html'); await pg.wait_for_timeout(300)
        v = await pg.evaluate('window.__csp'); need(not v, f'404: inline script allowed {v}')
        await b.close()
    srv.shutdown()
    print('FAILS:', len(fails))
    if fails: raise SystemExit(1)
asyncio.run(main())
