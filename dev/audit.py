import asyncio, json
from playwright.async_api import async_playwright
B = 'file:///home/claude/site/'
PAGES = ['index.html','collection.html#outdoor','product.html#balcony-bench','plans.html','plan.html#pergola-kit','studio.html','terms.html','404.html','en/index.html','en/collection.html','en/product.html#oak-bed','en/plans.html','en/plan.html#rail-table','en/studio.html','en/terms.html','en/privacy.html','en/accessibility.html','status.html','en/status.html','newsletter.html','en/newsletter.html','room.html#coffee-table','en/room.html','collection.html#deals']

JS = r"""
() => {
  const out = {contrast: [], names: [], labels: [], targets: [], headings: [], ids: [], imgs: [], lang: document.documentElement.lang, title: document.title};
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden],[aria-hidden="true"]'); };
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
  const bgOf = el => { let e = el; let layers = []; while (e) { const s = getComputedStyle(e); if (s.backgroundImage && s.backgroundImage !== 'none' && !s.backgroundImage.includes('gradient')) return null; const c = parse(s.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } e = e.parentElement; } let base = {r:255,g:255,b:255}; for (let i = layers.length-1; i >= 0; i--) { const c = layers[i]; base = {r: c.r*c.a + base.r*(1-c.a), g: c.g*c.a + base.g*(1-c.a), b: c.b*c.a + base.b*(1-c.a)}; } return base; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (seen.has(el) || !vis(el)) continue; seen.add(el);
    if (el.closest('.a11y-panel')) continue;
    const s = getComputedStyle(el); const fg = parse(s.color); const bg = bgOf(el); if (!fg || !bg) continue;
    const blend = {r: fg.r*fg.a + bg.r*(1-fg.a), g: fg.g*fg.a + bg.g*(1-fg.a), b: fg.b*fg.a + bg.b*(1-fg.a)};
    const L1 = lum(blend), L2 = lum(bg); const cr = (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    const size = parseFloat(s.fontSize), bold = parseInt(s.fontWeight) >= 700; const large = size >= 24 || (bold && size >= 18.66);
    if (cr < (large ? 3 : 4.5)) out.contrast.push({text: t.textContent.trim().slice(0,40), cr: cr.toFixed(2), size, cls: el.className});
  }
  document.querySelectorAll('a[href],button,input,select,textarea,[role=button]').forEach(el => {
    if (!vis(el)) return;
    const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
    if (!name && !(el.labels && el.labels.length)) out.names.push(el.outerHTML.slice(0,100));
    if (['INPUT','SELECT','TEXTAREA'].includes(el.tagName) && el.type !== 'submit' && !(el.labels && el.labels.length) && !el.getAttribute('aria-label')) out.labels.push(el.outerHTML.slice(0,100));
    const r = el.getBoundingClientRect();
    const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p,li,dd');
    if (!inline && (r.width < 24 || r.height < 24)) out.targets.push({el: el.outerHTML.slice(0,80), w: Math.round(r.width), h: Math.round(r.height)});
  });
  let prev = 0; document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => { if (!vis(h) || h.closest('.a11y-panel')) return; const l = +h.tagName[1]; if (prev && l > prev + 1) out.headings.push(h.tagName + ' after H' + prev + ': ' + h.textContent.trim().slice(0,30)); prev = l; });
  if (document.querySelectorAll('h1').length !== 1) out.headings.push('h1 count = ' + document.querySelectorAll('h1').length);
  const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id]||0) + 1; }); out.ids = Object.keys(ids).filter(k => ids[k] > 1);
  document.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) out.imgs.push(i.src); });
  return out;
}
"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (1440, 320):
            for url in PAGES:
                pg = await b.new_page(viewport={'width': w, 'height': 900})
                await pg.goto(B + url); await pg.wait_for_timeout(900)
                r = await pg.evaluate(JS)
                overflow = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                issues = {k: v for k, v in r.items() if isinstance(v, list) and v}
                if overflow > 0: issues['horizontal_scroll_px'] = overflow
                if not r['lang']: issues['lang'] = 'missing'
                print(f'--- {url} @{w}px:', 'OK' if not issues else json.dumps(issues, ensure_ascii=False)[:1500])
                await pg.close()
        # focus not obscured: tab through index and check focused element vs sticky header
        pg = await b.new_page(viewport={'width': 1440, 'height': 700})
        await pg.goto(B + 'collection.html'); await pg.wait_for_timeout(600)
        hidden = []
        for i in range(60):
            await pg.keyboard.press('Tab')
            r = await pg.evaluate("""() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const h = document.querySelector('.site-header').getBoundingClientRect(); return {t: e.outerHTML.slice(0,60), top: r.top, bottom: r.bottom, hb: h.bottom, sticky: getComputedStyle(document.querySelector('.site-header')).position}; }""")
            if r['sticky'] == 'sticky' and r['bottom'] <= r['hb'] + 1 and not r['t'].startswith('<a href="index') and r['top'] > -1 and 'site-header' not in r['t'] and r['top'] < r['hb'] and r['bottom'] > 0:
                pass
            if r['top'] < r['hb'] and r['bottom'] < r['hb'] + 2 and r['top'] >= 0 and i > 12:
                hidden.append(r['t'])
        print('focus possibly under sticky header:', hidden[:5])
        await b.close()
asyncio.run(main())
