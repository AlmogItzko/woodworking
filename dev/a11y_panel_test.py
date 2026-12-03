# Accessibility menu: reachable early by keyboard, every option works, A-/A+ limits, Esc, both languages, 390/1280.
import asyncio
from playwright.async_api import async_playwright
sd = open('/home/claude/site/assets/site-data.js', encoding='utf-8').read().replace("products: { source: 'sheet' }", "products: { source: 'file' }")
TOGGLES = ['contrast', 'mono', 'links', 'font', 'spacing', 'motion', 'cursor', 'headings', 'focus']
async def main():
    ok = True
    def need(cond, msg):
        nonlocal ok
        if not cond: ok = False; print('  FAIL:', msg)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w in (390, 1280):
            for lang, pre in (('he', ''), ('en', 'en/')):
                pg = await b.new_page(viewport={'width': w, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                await pg.route('**/assets/site-data.js', lambda r: r.fulfill(body=sd, content_type='application/javascript'))
                await pg.goto('file:///home/claude/site/' + pre + 'studio.html'); await pg.wait_for_timeout(700)
                tabs = 0
                for i in range(10):
                    await pg.keyboard.press('Tab')
                    if 'a11y-btn' in str(await pg.evaluate('document.activeElement.className')): tabs = i + 1; break
                print(lang, w, '| Tab presses to reach the menu:', tabs)
                need(0 < tabs <= 3, 'menu button should be reached within 3 Tab presses')
                await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
                need(await pg.evaluate("!document.getElementById('a11y-panel').hidden"), 'Enter opens the panel')
                await pg.screenshot(path=f'/home/claude/shots/a11y-panel-{lang}-{w}.png')
                for k in TOGGLES:
                    await pg.click(f'[data-a11y={k}]')
                    on = await pg.evaluate(f"[document.documentElement.classList.contains('a11y-{k}'), document.querySelector('[data-a11y={k}]').getAttribute('aria-pressed')]")
                    need(on == [True, 'true'], f'{k} turns on')
                    await pg.click(f'[data-a11y={k}]')
                    off = await pg.evaluate(f"document.documentElement.classList.contains('a11y-{k}')")
                    need(not off, f'{k} turns off')
                # focus highlight really changes the outline
                await pg.click('[data-a11y=focus]'); await pg.focus('.a11y-reset')
                need('255, 235, 59' in await pg.evaluate("getComputedStyle(document.activeElement).outlineColor"), 'focus highlight is yellow')
                await pg.click('[data-a11y=focus]')
                for i in range(4): await pg.click('[data-size="1"]')
                await pg.click('[data-size="1"]', force=True)  # one more press at the limit changes nothing
                lvl = await pg.inner_text('.a11y-level')
                need(lvl == '150%' and await pg.get_attribute('[data-size="1"]', 'aria-disabled') == 'true', 'A+ stops at 150% and says so')
                need(await pg.evaluate("document.documentElement.scrollWidth - innerWidth") <= 1, 'no sideways scroll at 150%')
                await pg.click('.a11y-reset')
                need(await pg.inner_text('.a11y-level') == '100%' and await pg.get_attribute('[data-size="1"]', 'aria-disabled') is None, 'reset')
                await pg.click('[data-size="-1"]')
                need(await pg.get_attribute('[data-size="-1"]', 'aria-disabled') == 'true', 'A- says when at the limit')
                await pg.click('.a11y-reset')
                href = await pg.get_attribute('.a11y-foot a', 'href')
                need(href.endswith('accessibility.html'), 'statement link')
                await pg.keyboard.press('Escape')
                need('a11y-btn' in str(await pg.evaluate('document.activeElement.className')), 'Esc closes and returns focus')
                need(not errs, 'no page errors: ' + str(errs))
                await pg.close()
        await b.close()
    print('A11Y PANEL TEST', 'PASSED' if ok else 'FAILED')
asyncio.run(main())
