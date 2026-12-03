"""Typography audit: computed text styles per element role, across pages, languages and widths."""
import asyncio, json, collections, sys
from playwright.async_api import async_playwright
SD = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
PAGES = ['index.html','collection.html','product.html#wall-shelf','plans.html','plan.html#balcony-bench','studio.html','terms.html','privacy.html','accessibility.html','404.html']
PAGES += ['en/'+p for p in ['index.html','collection.html','product.html#wall-shelf','plans.html','plan.html#balcony-bench','studio.html']]
JS = r"""() => {
  const out = [];
  const sel = 'h1,h2,h3,h4,p,li,dt,dd,label,legend,button,a.btn,.btn,small,blockquote,figcaption,th,td,summary,input,select,textarea,.eyebrow,.kicker,.lead';
  document.querySelectorAll(sel).forEach(e => {
    if (e.closest('.a11y-panel,.a11y-btn,[hidden]') || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
    const t = (e.innerText || e.value || e.placeholder || '').trim(); if (!t) return;
    const cs = getComputedStyle(e);
    const cls = (e.className && e.className.baseVal === undefined ? e.className : '').toString().split(/\s+/).filter(Boolean).slice(0,2).join('.');
    const sec = (e.closest('[class]:not(html):not(body)')||{}).className || '';
    out.push({role: e.tagName.toLowerCase() + (cls ? '.' + cls : ''), ff: cs.fontFamily.split(',')[0].replace(/["']/g,''), fs: cs.fontSize, fw: cs.fontWeight, lh: cs.lineHeight, ls: cs.letterSpacing, ta: cs.textAlign, tt: cs.textTransform, text: t.slice(0,40)});
  });
  return out;
}"""
async def main():
    roles = collections.defaultdict(lambda: collections.defaultdict(list))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for vw in [1280, 390]:
            for u in PAGES:
                pg = await b.new_page(viewport={'width': vw, 'height': 900})
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=SD, content_type='application/javascript'))
                await pg.goto('file:///home/claude/site/' + u); await pg.wait_for_timeout(500)
                for r in await pg.evaluate(JS):
                    key = (r['ff'], r['fs'], r['fw'], r['lh'], r['ls'], r['ta'], r['tt'])
                    roles[(vw, r['role'])][key].append(u + ' «' + r['text'] + '»')
                await pg.close()
        await b.close()
    for (vw, role), styles in sorted(roles.items()):
        if len(styles) > 1 or '-v' in sys.argv:
            print(f'\n[{vw}] {role}: {len(styles)} variants')
            for k, ex in sorted(styles.items(), key=lambda x: -len(x[1])):
                print('   ', ' | '.join(k), f'×{len(ex)}  e.g.', ex[0][:80])
asyncio.run(main())
