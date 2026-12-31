import asyncio, sys
from playwright.async_api import async_playwright
SD=open('/home/claude/site/assets/site-data.js',encoding='utf-8').read().replace("products: { source: 'sheet' }","products: { source: 'file' }")
BAD=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for size in [4, 0]:
          for vw in [390, 1280]:
            res=[]
            for u in ['index.html','product.html#wall-shelf','collection.html','studio.html','plans.html','plan.html#balcony-bench','terms.html','en/index.html','en/plans.html']:
                pg = await b.new_page(viewport={'width':vw,'height':900})
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.add_init_script(f"localStorage.setItem('a11y-settings', JSON.stringify({{size:{size}}}))")
                await pg.goto('file:///home/claude/site/'+u); await pg.wait_for_timeout(500)
                r = await pg.evaluate("""(() => { const W = innerWidth; const out=[]; document.querySelectorAll('body *').forEach(e => { if (e.closest('.scene,.stage,.floor,.face,.cuboid,.rig,[data-model],.skip,.gallery-track,.gallery-thumbs')) return; const b=e.getBoundingClientRect(); if ((b.right > W+1 || b.left < -1) && b.width>0 && getComputedStyle(e).position!=='fixed') out.push(e.tagName+'.'+(e.className||'').toString().slice(0,25)+' '+(b.left|0)+'..'+(b.right|0)); }); return {sw: document.documentElement.scrollWidth, out: out.slice(0,3)}; })()""")
                if r['sw']>vw or r['out']: res.append((u,r))
                if size==4 and vw==390 and u=='plans.html': await pg.screenshot(path='/home/claude/shots/zoom-plans-m.png', full_page=False)
                await pg.close()
            print('size', size, 'vw', vw, 'problems:', res or 'none')
            BAD.extend(res)
        await b.close()
asyncio.run(main())
print('ZOOM OVERFLOW TEST', 'FAILED' if BAD else 'PASSED')
sys.exit(1 if BAD else 0)
