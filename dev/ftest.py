import asyncio, shutil
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }").replace("provider: 'sheets'", "provider: 'none'")
B='file:///home/claude/site/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs=[]
        pg = await b.new_page(viewport={'width':1440,'height':900})
        await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B+'product.html#balcony-bench'); await pg.wait_for_timeout(800)
        await pg.click('#order [type=submit]'); await pg.wait_for_timeout(200)
        print('empty submit -> status:', await pg.inner_text('#order [data-status]'))
        print('  focused:', await pg.evaluate('document.activeElement.id'), '| errors shown:', await pg.evaluate("[...document.querySelectorAll('#order .field-error:not([hidden])')].map(e=>e.textContent)"))
        print('  describedby:', await pg.get_attribute('#po-name','aria-describedby'))
        await pg.fill('#po-name','בדיקה'); await pg.fill('#po-phone','abc'); await pg.click('#order [type=submit]'); await pg.wait_for_timeout(200)
        print('bad phone ->', await pg.evaluate("[...document.querySelectorAll('#order .field-error:not([hidden])')].map(e=>e.textContent)"))
        await pg.fill('#po-phone','050-1234567'); await pg.fill('#po-email','test.user@gmail.com'); await pg.check('#order [name="delivery"][value="pickup"]'); await pg.click('#order [type=submit]'); await pg.wait_for_timeout(300)
        print('valid ->', await pg.inner_text('#order [data-status]'))
        print('hidden product field:', await pg.input_value('#order input[name=product]'))
        await pg.screenshot(path='/home/claude/shots/he-product.png', full_page=False)
        # newsletter consent
        await pg.fill('#nl-foot-email','a@b.co'); await pg.click('.site-footer [type=submit]'); await pg.wait_for_timeout(200)
        print('newsletter no consent ->', await pg.evaluate("[...document.querySelectorAll('.site-footer .field-error:not([hidden])')].map(e=>e.textContent)"))
        # language switch keeps the item
        await pg.click('.header-actions [data-lang-switch]'); await pg.wait_for_timeout(800)
        print('switched to:', pg.url.split('/site/')[1], '| title:', await pg.title())
        await pg.screenshot(path='/home/claude/shots/en-product.png')
        for u,n in [('index.html','he-home'),('collection.html','he-coll'),('plans.html','he-plans'),('studio.html','he-studio')]:
            await pg.goto(B+u); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'/home/claude/shots/{n}.png', full_page=(n=='he-home'))
        m = await b.new_page(viewport={'width':390,'height':844})
        await m.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
        await m.goto(B+'product.html#oak-bed'); await m.wait_for_timeout(800); await m.screenshot(path='/home/claude/shots/he-product-m.png', full_page=True)
        print('errors:', errs)
        await b.close()
asyncio.run(main())
