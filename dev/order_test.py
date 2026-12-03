import asyncio, urllib.parse, re
from playwright.async_api import async_playwright
BASE = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read()
def variant(closed=False, window=False, sheets=True):
    s = BASE.replace("products: { source: 'sheet' }", "products: { source: 'file' }")
    if sheets: s = s.replace("provider: 'none',\n    sheets: { url: '' }", "provider: 'sheets',\n    sheets: { url: 'https://script.google.com/macros/s/TEST/exec' }")
    s = s.replace("{ id: 'center',    name: 'Center (Gush Dan)',         name_he: 'מרכז וגוש דן',      price: null", "{ id: 'center',    name: 'Center (Gush Dan)',         name_he: 'מרכז וגוש דן',      price: 150")
    s = re.sub(r"(id: 'balcony-bench', room: 'outdoor', isNew: true, plan: 'balcony-bench',[\s\S]*?price: )null", r"\g<1>2400", s, count=1)
    if closed: s = s.replace("    open: true,", "    open: false,").replace("    closedUntil: '',", "    closedUntil: '2026-12-20',", 1)
    if window: s = s.replace("    closedFrom: '',", "    closedFrom: '2026-01-01',", 1).replace("    closedUntil: '',", "    closedUntil: '2099-01-01',", 1)
    return s
async def run(pg, sd, url):
    await pg.unroute('**/assets/site-data.js')
    await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
    await pg.goto('about:blank'); await pg.goto(url); await pg.wait_for_timeout(700)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':1280,'height':1000})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        posted=[]
        async def gas(route):
            req = route.request
            if req.method == 'GET':
                q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(req.url).query))
                body = '{"ok":true,"type":"percent","value":10,"label":"10%"}' if q.get('code') == 'WELCOME10' else '{"ok":false,"reason":"expired"}'
            else:
                posted.append(dict(urllib.parse.parse_qsl(req.post_data, keep_blank_values=True))); body = '{"ok":true,"id":"SH-2026-0009"}'
            await route.fulfill(status=200, body=body, content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://script.google.com/**', gas)

        await run(pg, variant(), 'file:///home/claude/site/product.html#balcony-bench')
        print('summary (no zone):', ' | '.join((await pg.inner_text('#order [data-summary]')).split('\n')[:6]))
        await pg.select_option('#po-zone', 'center')
        await pg.fill('#po-coupon', 'old5'); await pg.click('#order [data-apply]'); await pg.wait_for_timeout(300)
        print('bad coupon:', await pg.inner_text('#po-coupon-msg'))
        await pg.fill('#po-coupon', 'welcome10'); await pg.click('#order [data-apply]'); await pg.wait_for_timeout(300)
        print('good coupon:', await pg.inner_text('#po-coupon-msg'))
        print('summary:', ' | '.join((await pg.inner_text('#order [data-summary]')).split('\n')))
        await pg.screenshot(path='/home/claude/shots/order-summary.png', clip={'x':0,'y':0,'width':1280,'height':1000}) if False else None
        el = await pg.query_selector('#order'); await el.screenshot(path='/home/claude/shots/order-summary.png')
        await pg.fill('#po-name', 'דנה'); await pg.fill('#po-phone', '0501234567')
        await pg.evaluate("document.querySelector('#order form').requestSubmit()"); await pg.wait_for_timeout(400)
        sent = posted[-1]
        print('posted:', {k: sent.get(k) for k in ['product_id','room','subtotal','coupon','shipping_zone','shipping_name','shipping_price']})
        print('status:', await pg.inner_text('#order [data-status]'))

        # studio form: zone required
        await run(pg, variant(), 'file:///home/claude/site/studio.html')
        await pg.fill('#c-name','x'); await pg.fill('#c-phone','0501234567')
        await pg.evaluate("document.querySelector('#contact form').requestSubmit()"); await pg.wait_for_timeout(200)
        print('studio without zone ->', await pg.evaluate("[...document.querySelectorAll('#contact .field-error:not([hidden])')].map(e=>e.textContent)"))

        # no sheets provider -> no coupon field
        await run(pg, variant(sheets=False), 'file:///home/claude/site/product.html#balcony-bench')
        print('coupon field without sheets:', await pg.query_selector('#po-coupon') is not None)

        # closed
        await run(pg, variant(closed=True), 'file:///home/claude/site/product.html#balcony-bench')
        print('errs so far', errs, await pg.evaluate('window.ORDERS_CLOSED'), await pg.evaluate('SITE.orders.open')); print('closed banner:', await pg.inner_text('.site-banner'))
        print('closed box:', (await pg.inner_text('.closed-box')).replace('\n',' / '), '| form hidden:', await pg.evaluate("document.querySelector('#order form').hidden"), '| order btn hidden:', await pg.evaluate("document.querySelector('a[href=\"#order\"]').hidden"))
        await pg.screenshot(path='/home/claude/shots/closed.png')
        await run(pg, variant(closed=True), 'file:///home/claude/site/en/index.html')
        await pg.screenshot(path='/home/claude/shots/closed-home-en.png')
        print('en banner:', await pg.inner_text('.site-banner'))
        # closing window
        await run(pg, variant(window=True), 'file:///home/claude/site/studio.html')
        print('window closed:', await pg.evaluate("!!document.querySelector('.closed-box')"))
        print('errors:', errs)
        await b.close()
asyncio.run(main())
