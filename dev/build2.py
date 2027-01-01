"""Bilingual static site generator. Hebrew = root, English = /en/."""
import pathlib, importlib.util, shutil, re
OUT = pathlib.Path('/home/claude/site')
LANG = 'he'
def tr(en, he): return he if LANG == 'he' else en
NOINDEX = '\n<meta name="robots" content="noindex">'
def R(): return '' if LANG == 'he' else '../'

ICON_PREV = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>'
ICON_NEXT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
ICON_RE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
# WhatsApp logo (phone in a speech bubble), drawn in the button's text colour
WA_PATH = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z'
WA_ICON = f'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{WA_PATH}"/></svg>'
HONEY = '<p class="hp" aria-hidden="true"><label>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>'

HE_ONLY = {'404.html'}

# Content-Security-Policy (security review 28/12/2026, item 9): the browser runs scripts only from the site itself,
# Cloudflare Turnstile and the one inline script of 404.html (its sha256 below; change that script → update the hash).
# Inline onclick/onerror handlers are blocked: use addEventListener. A new outside service (fonts, forms, embeds)
# must be added here, or that part of the site stops working.
CSP = "default-src 'self'; script-src 'self' https://challenges.cloudflare.com 'sha256-bHfgc7UOG3IBCs5ZSYqrNj25d4CC/+tGhNgsyMe2BKI='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://script.google.com https://script.googleusercontent.com https://dns.google https://formspree.io https://api.web3forms.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com https://www.instagram.com; media-src 'self' https:; object-src 'none'; base-uri 'self'; form-action 'self'"

# Full site address: hreflang links must be absolute (PageSpeed SEO, 31/12/2026)
SITE_URL = 'https://almogitzko.github.io/woodworking/'
# 3D code only where a simulator, plan card or room model is shown (speed check 31/12/2026)
M3D_PAGES = {'plan.html', 'plans.html', 'product.html', 'room.html'}
# Pages built from the Sheet's products: start held (.site-loading) from the very first paint, so nothing jumps (CLS)
HOLD_PAGES = {'collection.html', 'product.html'}
# Fonts per language, loaded without blocking the first paint (products.js switches media to 'all')
FONTS = {'he': 'family=Assistant:wght@400;600;700;800&family=Frank+Ruhl+Libre:wght@400;500',
         'en': 'family=Inter+Tight:wght@400;500;600;700;800&family=Fraunces:ital,opsz,wght@1,9..144,400'}

def _site_data():
    return (pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'site-data.js').read_text(encoding='utf-8')

def photo_sizes():
    f = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'photo-sizes.js'
    if not f.exists(): return {}
    import json
    m = re.search(r'window\.PHOTO_SIZES\s*=\s*(\{.*\});', f.read_text(encoding='utf-8'), re.S)
    return json.loads(m.group(1)) if m else {}

def hero_img():
    """The hero photo as an <img> in the HTML, so it starts loading at once (it is the largest thing on the home page)."""
    m = re.search(r"hero:\s*\{\s*src:\s*'([^']*)',\s*alt:\s*'([^']*)',\s*alt_he:\s*'([^']*)'", _site_data())
    if not m or not m.group(1): return ''
    src, alt, alt_he = m.groups()
    ws = photo_sizes().get(src)
    ss = ''
    if ws and not re.match(r'^(https?:)?//', src):
        base = 'photos/_opt/' + re.sub(r'\.[a-z]+$', '', src[len('photos/'):], flags=re.I)
        ss = ' srcset="' + ', '.join(f'{R()}{base}-{w}.webp {w}w' for w in ws) + '" sizes="100vw"'
    return f'<img src="{R()}{src}"{ss} alt="{tr(alt, alt_he)}" fetchpriority="high" decoding="async" data-drop-broken>'

def head(name, title, desc, theme, cur, over):
    other = ('en/' + name) if LANG == 'he' else ('../' + name)
    # Hebrew-only pages (no English version yet): the language switch goes to the English home page
    he_only = LANG == 'he' and name in HE_ONLY
    if he_only: other = 'en/index.html'
    ac = ' aria-current="page"'
    c = lambda k: ac if cur == k else ''
    return f'''<!doctype html>
<html lang="{LANG}" dir="{'rtl' if LANG == 'he' else 'ltr'}" data-root="{R()}"{' class="site-loading"' if name in HOLD_PAGES else ''}>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
{BASE404 if name == '404.html' else ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">{NOINDEX if name == 'unsubscribe.html' else ''}
{'' if he_only else f'<link rel="alternate" hreflang="he" href="{SITE_URL}{name}">' + chr(10) + f'<link rel="alternate" hreflang="en" href="{SITE_URL}en/{name}">' + chr(10) + f'<link rel="alternate" hreflang="x-default" href="{SITE_URL}{name}">' + chr(10)}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?{FONTS[LANG]}&display=swap" rel="stylesheet" media="print" data-fonts>
<link rel="stylesheet" href="{R()}assets/style.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='6' y='6' width='20' height='20' rx='5' transform='rotate(45 16 16)' fill='%23FF9F43'/%3E%3C/svg%3E">
</head>
<body class="{theme}">
<a class="skip" href="#main">{tr('Skip to content', 'דילוג לתוכן')}</a>
<header class="site-header{' over' if over else ''}">
<div class="wrap">
<a href="index.html" class="logo" aria-label="{tr('shoresh home', 'שורש, דף הבית')}"><span class="logo-mark" aria-hidden="true"></span><span>{tr('shoresh', 'שורש')}<span class="dot">.</span></span></a>
<button type="button" class="btn btn-ghost menu-toggle" aria-expanded="false" aria-controls="nav">{tr('Menu', 'תפריט')}</button>
<nav id="nav" class="nav" aria-label="{tr('Main', 'ראשי')}">
<a href="collection.html"{c('shop')}>{tr('Shop', 'חנות')}</a>
<a href="plans.html"{c('plans')}>{tr('Plans', 'תוכניות בנייה')}</a>
<a href="studio.html"{c('studio')}>{tr('Studio', 'הסטודיו')}</a>
<a href="studio.html#contact" class="nav-mobile-only">{tr('Contact', 'צור קשר')}</a>
<a href="{other}" class="nav-mobile-only" data-lang-switch lang="{'en' if LANG == 'he' else 'he'}">{tr('עברית', 'English')}</a>
</nav>
<div class="header-actions">
<a href="{other}" class="btn btn-ghost lang-btn" data-lang-switch lang="{'en' if LANG == 'he' else 'he'}">{tr('עברית', 'English')}</a>
<a href="studio.html#contact" class="btn btn-ghost">{tr('Contact', 'צור קשר')}</a>
</div>
</div>
</header>
<main id="main">
'''

def newsletter(idp, big=False):
    return f'''<form class="newsletter-form" data-form="newsletter" name="newsletter" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="#">
<input type="hidden" name="form-name" value="newsletter">
<input type="hidden" name="language" value="{LANG}">
{HONEY}
<div class="newsletter">
<label for="{idp}-email" class="sr-only">{tr('Email address', 'כתובת אימייל')}</label>
<input id="{idp}-email" name="email" type="email" placeholder="{tr('Email address', 'כתובת אימייל')}" autocomplete="email" required>
<button class="btn btn-accent" type="submit">{tr('Send me the plan', 'שלחו לי את התוכנית') if big else tr('Join', 'הצטרפות')}</button>
</div>
<label class="check"><input type="checkbox" name="consent" value="yes" required> <span>{tr('I agree to receive emails with new pieces, plans and offers. Unsubscribe any time.', 'אני מסכים/ה לקבל מיילים על רהיטים, תוכניות ומבצעים. אפשר להסיר בכל עת.')}</span></label>
<p class="notice nl-privacy">{tr('Details are kept as described in the ', 'הפרטים נשמרים כמפורט ב')}<a href="privacy.html">{tr('privacy policy', 'מדיניות הפרטיות')}</a>.</p>
<p data-status></p>
</form>'''

def foot(name=""):
    legal = f'''<nav aria-label="{tr('Legal', 'מסמכים משפטיים')}" class="legal-links">
<a href="terms.html">{tr('Terms', 'תקנון')}</a><a href="terms.html#cancel"><strong>{tr('Cancellations', 'ביטול עסקה')}</strong></a><a href="privacy.html">{tr('Privacy policy', 'מדיניות פרטיות')}</a><a href="accessibility.html">{tr('Accessibility statement', 'הצהרת נגישות')}</a>
</nav>'''
    return f'''</main>
<footer class="site-footer">
<div class="wrap">
<div>
<p class="foot-title">{tr('Get a free plan', 'תוכנית בנייה במתנה')}</p>
<p style="margin:0 0 14px">{tr('New pieces, new plans and a free plan when you join.', 'רהיטים חדשים, תוכניות חדשות, ותוכנית במתנה כשמצטרפים.')}</p>
{newsletter('nl-foot')}
</div>
<div style="display:flex;flex-direction:column;gap:12px;align-items:flex-start">
<nav aria-label="{tr('Footer', 'תחתון')}">
<a href="collection.html">{tr('Shop', 'חנות')}</a><a href="plans.html">{tr('Plans', 'תוכניות')}</a><a href="studio.html">{tr('Studio', 'הסטודיו')}</a><a href="collection.html#deals">{tr('Deals', 'מבצעים')}</a><a href="studio.html#faq">{tr('FAQ', 'שאלות נפוצות')}</a><a href="status.html">{tr('Order status', 'מצב ההזמנה')}</a><a href="newsletter.html">{tr('Email updates', 'עדכונים במייל')}</a><a href="https://www.instagram.com/_wood.nuts_/" target="_blank" rel="noopener">Instagram<span class="sr-only">{tr(" (opens in a new tab)", " (נפתח בחלון חדש)")}</span></a>
</nav>
{legal}
<span>© <span data-year></span> {tr('shoresh · Handmade in Israel', 'שורש · עבודת יד בישראל')} · <a data-email href="#">email</a></span>
</div>
</div>
</footer>
<a class="wa-float" data-wa aria-label="{tr('Chat on WhatsApp', 'שיחה בוואטסאפ')}"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{WA_PATH}"/></svg></a>
<script src="{R()}assets/site-data.js" defer></script>
<script src="{R()}assets/photo-sizes.js" defer></script>
<script src="{R()}assets/checkout.js" defer></script>
{f'<script src="{R()}assets/model3d.js" defer></script>' + chr(10) if name in M3D_PAGES else ''}<script src="{R()}assets/products.js" defer></script>
<script src="{R()}assets/a11y.js" defer></script>
</body>
</html>
'''

# GitHub Pages shows 404.html at the wrong address itself (e.g. /woodworking/en/old-page), so its relative links and
# styles would point into a folder that doesn't exist. This sets the site root as the base for every link on that page.
BASE404 = """<script>(function(){var p=location.pathname,i=p.indexOf('/woodworking/');if(location.protocol!=='file:')document.write('<base href="'+(i>=0?p.slice(0,i+13):'/')+'">');})();</script>
"""

def page(name, title, desc, body, cur=None, theme='theme-light', over=False):
    folder = OUT if LANG == 'he' else OUT / 'en'
    folder.mkdir(exist_ok=True)
    # page scripts (status.js, room.js…) go after the shared ones: all scripts are 'defer' and run in page order
    extra = re.findall(r'<script src="[^"]*" defer></script>\n?', body)
    for x in extra: body = body.replace(x, '', 1)
    html = head(name, title, desc, theme + (' lang-he' if LANG == 'he' else ''), cur, over) + body + foot(name)
    html = html.replace('</body>', ''.join(x if x.endswith('\n') else x + '\n' for x in extra) + '</body>', 1)
    (folder / name).write_text(html, encoding='utf-8')

def sim_block(attr, tag_top, tag_title, done_href, done_text):
    return f'''<div class="sim" {attr}>
<div class="stage" data-stage dir="ltr">
<div class="tag" style="top:20px;left:20px" dir="auto"><span class="muted">{tag_top}</span>{tag_title}</div>
<div class="tag tag-accent" style="top:20px;right:20px" data-parts aria-live="polite" dir="auto"></div>
<a class="done-badge" data-done href="{done_href}" dir="auto">{done_text}</a>
</div>
<div class="controls">
<div class="controls-top">
<div style="flex:1 1 260px;min-width:0" aria-live="polite">
<p class="step-label" data-step-label></p>
<p class="step-title" data-step-title></p>
<p class="step-text" data-step-text></p>
</div>
<div class="ctl">
<button type="button" data-prev aria-label="{tr('Previous step', 'השלב הקודם')}">{ICON_PREV if LANG == 'en' else ICON_NEXT}</button>
<button type="button" class="play" data-play>{tr('Pause', 'השהיה')}</button>
<button type="button" data-next aria-label="{tr('Next step', 'השלב הבא')}">{ICON_NEXT if LANG == 'en' else ICON_PREV}</button>
<button type="button" data-restart aria-label="{tr('Restart build', 'התחלה מחדש')}">{ICON_RE}</button>
</div>
</div>
<div class="segs" data-segs></div>
</div>
</div>'''

def order_form(idp, product_select=True):
    opts = ''.join(f'<option>{o}</option>' for o in (tr('Balcony bench', 'ספסל מרפסת'), tr('Rail table', 'שולחן מעקה'), tr('Planter', 'אדנית'), tr('Pergola', 'פרגולה'), tr('Bed or nightstand', 'מיטה או שידה'), tr('Dining or coffee table', 'שולחן אוכל או קפה'), tr('Board or gift', 'קרש או מתנה')))
    product = (f'<div class="field"><label for="{idp}-piece">{tr("Piece", "רהיט")}</label><select id="{idp}-piece" name="product">{opts}</select></div>'
               if product_select else '<input type="hidden" name="product" value=""><input type="hidden" name="product_id" value="">')

    star = '<span aria-hidden="true" class="req">*</span>'
    # WhatsApp order updates (Hebrew site only; English orders keep email). Ticked by default; unticked = email as before.
    wa = (f'<div class="field full check-field"><label><input type="checkbox" id="{idp}-wa" name="whatsapp_updates" value="yes" checked> '
          '<span>אני רוצה לקבל עדכונים על ההזמנה בוואטסאפ (במקום מייל)</span></label></div>\n') if LANG == 'he' else ''
    return f'''<form class="form" data-form="order" name="order" method="POST" data-netlify="true" netlify-honeypot="bot-field" action="#" aria-label="{tr('Order enquiry', 'פנייה להזמנה')}">
<input type="hidden" name="form-name" value="order">
<input type="hidden" name="language" value="{LANG}">
{HONEY}
<p class="notice" style="margin:0;grid-column:1/-1">{tr('Fields marked', 'שדות המסומנים ב-')} {star} {tr('are required.', 'הם שדות חובה.')}</p>
<div class="field"><label for="{idp}-name">{tr('Full name', 'שם מלא')} {star}</label><input id="{idp}-name" name="name" autocomplete="name" maxlength="40" required></div>
<div class="field"><label for="{idp}-phone">{tr('Phone', 'טלפון')} {star}</label><input id="{idp}-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required dir="ltr"></div>
<div class="field"><label for="{idp}-email">{tr('Email', 'אימייל')} {star}</label><input id="{idp}-email" name="email" type="email" autocomplete="email" required dir="ltr"></div>
<div class="field"><label for="{idp}-city">{tr('City', 'עיר')}</label><input id="{idp}-city" name="city" autocomplete="address-level2"></div>
{product}
<div data-order-extras></div>
<div class="field full"><label for="{idp}-msg">{tr('Notes (e.g. floor, access, delivery times)', 'הערות (למשל קומה, גישה לבית, זמני משלוח)')}</label><textarea id="{idp}-msg" name="message" rows="4"></textarea></div>
{wa}<div class="field full">
<button class="btn btn-accent" type="submit">{tr('Send', 'שליחה')}</button>
<p class="notice">{tr('We use these details only to handle your request.', 'נשתמש בפרטים רק כדי לטפל בפנייה.')} <a href="privacy.html">{tr('Privacy policy', 'מדיניות פרטיות')}</a></p>
<p data-status></p>
</div>
</form>'''

# ------------------------------------------------------------------ pages
def home():
    return f'''
<section class="l-hero">
<div class="ph" data-photo="hero">{hero_img()}<span class="ph-note">{tr('Photo: oak bed and nightstand, linen, morning light through a window', 'תמונה: מיטת אלון ושידת לילה, מצעי פשתן, אור בוקר מהחלון')}</span></div>
<div class="wrap">
<h1>{tr('Wood, made for the way you live.', 'עץ, בדיוק לאופן שבו אתם חיים.')}</h1>
</div>
</section>
<section class="l-section" id="categories">
<div class="wrap">
<div class="l-head"><h2>{tr('What are you looking for?', 'מה אתם מחפשים?')}</h2><a href="collection.html">{tr('All products', 'לכל המוצרים')}</a></div>
<div class="cats" data-cats></div>
</div>
</section>
<section class="l-section" id="ready" hidden>
<div class="wrap">
<div class="l-head"><h2>{tr('Ready now', 'מוכן עכשיו')}</h2><a href="collection.html#ready">{tr('All ready pieces', 'לכל הרהיטים המוכנים')}</a></div>
<p class="muted" style="margin:-8px 0 24px;max-width:560px">{tr('Finished pieces already in the workshop. One of each.', 'רהיטים גמורים שכבר נמצאים בסדנה. יחידה אחת מכל אחד.')}</p>
<div class="products" data-ready></div>
</div>
</section>
<section class="l-section" id="products">
<div class="wrap">
<div class="l-head"><h2>{tr('New in the workshop', 'חדש בסדנה')}</h2><a href="collection.html">{tr('All products', 'לכל המוצרים')}</a></div>
<div class="products" data-new></div>
</div>
</section>
<section class="l-section" id="reviews">
<div class="wrap">
<div class="l-head"><h2>{tr('What customers say', 'ממליצים עלינו')}</h2><p class="rev-summary" data-rev-summary hidden></p></div>
<div class="reviews" data-reviews></div>
<p class="muted rev-empty" data-rev-empty hidden>{tr('No recommendations on the site yet. Bought from us? We would love you to be the first.', 'עוד אין המלצות באתר. קניתם אצלנו? נשמח שתהיו הראשונים.')}</p>
<details class="rev-write" data-rev-write>
<summary class="btn btn-ghost">{tr('Write a recommendation', 'כתבו המלצה')}</summary>
<form class="rev-form" name="review" data-review-form novalidate action="#">
<input type="hidden" name="language" value="{LANG}">
{HONEY}
<div class="field"><label for="rev-name">{tr('Your name', 'השם שלך')} <span class="req" aria-hidden="true">*</span></label>
<input id="rev-name" dir="auto" name="name" type="text" maxlength="40" autocomplete="given-name" required aria-describedby="rev-name-err"><p class="field-error" id="rev-name-err" hidden></p></div>
<fieldset class="rev-stars-in" aria-describedby="rev-stars-err"><legend>{tr('Rating', 'דירוג')} <span class="req" aria-hidden="true">*</span></legend>
<div class="rev-star-row"><input type="radio" id="rev-s1" name="stars" value="1" required><label for="rev-s1" data-star="1"><span aria-hidden="true">★</span><span class="sr-only">{tr('1 out of 5 stars', '1 מתוך 5 כוכבים')}</span></label><input type="radio" id="rev-s2" name="stars" value="2" required><label for="rev-s2" data-star="2"><span aria-hidden="true">★</span><span class="sr-only">{tr('2 out of 5 stars', '2 מתוך 5 כוכבים')}</span></label><input type="radio" id="rev-s3" name="stars" value="3" required><label for="rev-s3" data-star="3"><span aria-hidden="true">★</span><span class="sr-only">{tr('3 out of 5 stars', '3 מתוך 5 כוכבים')}</span></label><input type="radio" id="rev-s4" name="stars" value="4" required><label for="rev-s4" data-star="4"><span aria-hidden="true">★</span><span class="sr-only">{tr('4 out of 5 stars', '4 מתוך 5 כוכבים')}</span></label><input type="radio" id="rev-s5" name="stars" value="5" required><label for="rev-s5" data-star="5"><span aria-hidden="true">★</span><span class="sr-only">{tr('5 out of 5 stars', '5 מתוך 5 כוכבים')}</span></label></div>
<p class="field-error" id="rev-stars-err" hidden></p></fieldset>
<div class="field"><label for="rev-text">{tr('Your recommendation', 'ההמלצה שלך')} <span class="req" aria-hidden="true">*</span></label>
<textarea id="rev-text" dir="auto" name="text" rows="4" minlength="10" maxlength="600" required aria-describedby="rev-text-count rev-text-err"></textarea>
<p class="rev-count muted" id="rev-text-count" data-rev-count>0/600</p><p class="field-error" id="rev-text-err" hidden></p></div>
<div class="field"><label for="rev-photo">{tr('A photo (optional, one)', 'תמונה (לא חובה, אחת)')}</label>
<input id="rev-photo" type="file" accept="image/jpeg,image/png,image/heic,image/heif,image/webp" aria-describedby="rev-photo-err">
<img class="rev-preview" data-rev-preview alt="{tr('The photo you chose', 'התמונה שבחרת')}" hidden><p class="field-error" id="rev-photo-err" hidden></p></div>
<label class="check"><input type="checkbox" name="consent" value="yes" required aria-describedby="rev-consent-err"> <span>{tr('I agree that my first name, recommendation and photo appear on the site.', 'אני מסכים/ה שהשם הפרטי, ההמלצה והתמונה יופיעו באתר.')}</span></label>
<p class="field-error" id="rev-consent-err" hidden></p>
<p class="notice">{tr('We use these details only to publish the review, after approval.', 'נשתמש בפרטים רק לפרסום ההמלצה, אחרי אישור.')} <a href="privacy.html">{tr('Privacy policy', 'מדיניות פרטיות')}</a></p>
<button class="btn btn-accent" type="submit">{tr('Send', 'שליחה')}</button>
<p class="form-status" data-status role="status"></p>
</form>
</details>
</div>
</section>
<section class="l-section" data-str>
<div class="wrap str">
<div class="str-copy">
<p class="eyebrow">{tr('SHOP THE ROOM', 'קנו את החדר')}</p>
<h2>{tr('A balcony in Tel Aviv', 'מרפסת בתל אביב')}</h2>
<p class="muted" style="margin:18px 0 0">{tr('Four pieces that turned a small balcony into the favourite room in the flat. Tap a point to see each one.', 'ארבעה רהיטים שהפכו מרפסת קטנה לחדר האהוב בבית. לחצו על נקודה כדי לראות כל אחד.')}</p>
<div class="spot-card" data-str-card aria-live="polite"></div>
</div>
<div class="str-photo" data-str-photo dir="ltr"></div>
</div>
</section>
<section class="l-section">
<div class="wrap maker">
<div class="ph" data-photo="maker"><span class="ph-note">{tr('Photo: you at the workbench, sawdust in the light', 'תמונה: אתה ליד שולחן העבודה, נסורת באור')}</span></div>
<div>
<p class="eyebrow">{tr('THE STUDIO', 'הסטודיו')}</p>
<p class="quote">{tr('“Every piece is made by one pair of hands, from the first cut to the last coat of oil.”', '"כל רהיט נבנה בידיים של אדם אחד, מהחיתוך הראשון ועד שכבת השמן האחרונה."')}</p>
<p class="muted" style="margin:0 0 28px">{tr('[Your name], founder and maker. A small workshop in [city] building furniture meant to last a lifetime in the Israeli sun.', '[השם שלך], מייסד ונגר. סדנה קטנה ב[עיר] שבונה רהיטים שנועדו להחזיק חיים שלמים בשמש הישראלית.')}</p>
<a href="studio.html" class="btn btn-ghost">{tr('Visit the studio', 'לסטודיו')}</a>
</div>
</div>
</section>
<section class="l-section" id="instagram" data-insta hidden>
<div class="wrap">
<div class="l-head"><h2>{tr('From the workshop on Instagram', 'מהסדנה באינסטגרם')}</h2><a href="https://www.instagram.com/_wood.nuts_/" target="_blank" rel="noopener">{tr('Follow us on Instagram', 'לעקוב אחרינו באינסטגרם')}<span class="sr-only">{tr(" (opens in a new tab)", " (נפתח בחלון חדש)")}</span></a></div>
<div class="insta-box" data-insta-box></div>
</div>
</section>
<section class="l-section" style="padding-bottom:64px">
<div class="wrap">
<a href="plans.html" class="plans-band">
<div style="flex:1 1 520px">
<p class="eyebrow">{tr('PREFER TO BUILD IT YOURSELF?', 'מעדיפים לבנות לבד?')}</p>
<p class="band-title">{tr('Every piece is also a plan, with a 3D build guide.', 'כל רהיט זמין גם כתוכנית בנייה, עם הדמיית הרכבה בתלת־ממד.')}</p>
</div>
<span class="pb-cta">{tr('See the plans', 'לתוכניות הבנייה')}</span>
</a>
</div>
</section>
'''

def collection():
    return f'''
<section class="l-section" style="padding-top:64px">
<div class="wrap">
<p class="eyebrow" data-coll-eyebrow hidden>{tr('SHOP', 'חנות')}</p>
<h1 class="page-title" data-coll-title>{tr('Shop', 'חנות')}</h1>
<p class="muted" style="margin:16px 0 0;max-width:560px" data-coll-line></p>
<nav class="cat-chips" data-cat-chips aria-label="{tr('Categories', 'קטגוריות')}"></nav>
<h2 class="sr-only">{tr('Products', 'מוצרים')}</h2>
<p class="muted small" style="margin:24px 0 18px" data-coll-count aria-live="polite"></p>
<div class="products" data-collection></div>
</div>
</section>
'''

def product():
    return f'''
<div data-product-page>
<nav class="wrap crumbs" aria-label="{tr('Breadcrumb', 'מיקום בעמוד')}"><a href="collection.html">{tr('Shop', 'חנות')}</a> / <span data-p="name" aria-current="page"></span></nav>
<section class="l-section" style="padding-top:28px">
<div class="wrap product-layout">
<div class="gallery" data-gallery>
<div class="gallery-main" data-gallery-main></div>
<div class="gallery-thumbs" data-gallery-thumbs role="group" aria-label="{tr('Photos', 'תמונות')}"></div>
</div>
<div class="product-info">
<h1 class="page-title" data-p="name"></h1>
<p class="muted subtitle" style="margin:12px 0 0" data-p="meta"></p>
<p class="p-big-price" data-p="price"></p>
<p class="muted small p-price-note" data-p="priceNote" hidden></p>
<p class="body-text" data-p="desc"></p>
<dl class="specs light">
<dt>{tr('Wood', 'עץ')}</dt><dd data-p="wood"></dd>
<dt>{tr('Size', 'מידות')}</dt><dd data-p="dims"></dd>
<dt>{tr('Made in', 'זמן ייצור')}</dt><dd data-p="lead"></dd>
<dt data-p-row="finish">{tr('Finish', 'גימור')}</dt><dd data-p="finish"></dd>
<dt data-p-row="assembly">{tr('Assembly', 'הרכבה')}</dt><dd data-p="assembly"></dd>
<dt>{tr('Delivery', 'משלוח')}</dt><dd data-p="delivery">{tr('Anywhere in Israel, or pickup from the workshop.', 'לכל הארץ, או איסוף עצמי מהסדנה.')}</dd>
</dl>
<div class="btn-row">
<a class="btn btn-accent" data-pay hidden></a>
<a class="btn btn-accent" href="#order">{tr('Order', 'להזמנה')}</a>
<a class="btn btn-ghost" data-order-wa>{WA_ICON}{tr('Ask on WhatsApp', 'שאלה בוואטסאפ')}</a>
</div>
<p class="notice">{tr('Each piece is made to order. We confirm details and send a payment link before we start.', 'כל רהיט נבנה לפי הזמנה. נאשר איתכם את הפרטים ונשלח קישור לתשלום לפני שמתחילים.')}</p>
<details class="care fit" data-fit hidden open><summary>{tr('Will it fit?', 'האם זה ייכנס?')}</summary><div data-fit-body></div></details>
<p class="room-link"><a href="room.html" data-room-link>{tr('See it in your room (upload a photo)', 'איך זה ייראה אצלכם? (העלאת תמונה של החדר)')}</a></p>
<details class="care"><summary>{tr('Care instructions', 'הוראות תחזוקה')}</summary><p data-p="care"></p></details>
<p class="plan-teaser" data-plan-teaser hidden><a href="#">{tr('Prefer to build it yourself? Get the plan with a 3D build guide', 'מעדיפים לבנות לבד? לתוכנית הבנייה עם הדמיה בתלת־ממד')}</a></p>
</div>
</div>
</section>
<section class="l-section" id="how-built" hidden>
<div class="wrap"><div class="dark-band">
<div class="l-head"><div><p class="eyebrow">{tr('3D', 'תלת־ממד')}</p><h2>{tr('See how it’s built', 'רואים איך זה בנוי')}</h2></div></div>
<p class="muted" style="margin:-8px 0 22px;max-width:620px">{tr('Every part, in the order we put it together in the workshop. Use the buttons to go step by step.', 'כל חלק, לפי הסדר שבו אנחנו מרכיבים אותו בסדנה. אפשר לעבור שלב אחר שלב בכפתורים.')}</p>
{sim_block('data-product-sim', tr('BUILD', 'הרכבה'), '<span data-p="name"></span>', '#order', tr('Built. Order yours', 'נבנה. להזמנה'))}
</div></div>
</section>
<section class="l-section" id="order" style="scroll-margin-top:90px">
<div class="wrap split white-box" style="align-items:flex-start">
<div><p class="eyebrow">{tr('ORDER', 'הזמנה')}</p><h2>{tr('Order', 'הזמנת')} <span data-order-for></span></h2><p class="muted" style="margin:14px 0 0">{tr('Leave your details and we’ll confirm the order and delivery date with you.', 'השאירו פרטים ונחזור אליכם לאישור ההזמנה ותיאום מועד המשלוח.')}</p></div>
{order_form('po', product_select=False)}
</div>
</section>
<section class="l-section" style="padding-bottom:40px">
<div class="wrap">
<div class="l-head"><h2>{tr('You might also like', 'אולי יעניין אתכם גם')}</h2><a href="collection.html">{tr('See everything', 'לכל המוצרים')}</a></div>
<div class="products" data-related></div>
<p class="small muted page-end-note">{tr('Changed your mind after ordering?', 'שיניתם את דעתכם אחרי ההזמנה?')} <a href="terms.html#cancel">{tr('Cancellation and returns policy', 'מדיניות ביטול והחזרות')}</a></p>
</div>
</section>
</div>
'''

def plans_page():
    return f'''
<section class="hero">
<div class="wrap">
<div class="hero-copy">
<p class="pill"><i aria-hidden="true"></i>{tr('Metric + imperial · instant PDF + 3D', 'מ"מ ואינצ\'ים · PDF מיידי + תלת־ממד')}</p>
<h1>{tr('Watch it come together.<br>Then build it.', 'רואים איך זה נבנה.<br>ואז בונים.')}</h1>
<p class="lead">{tr('Outdoor and home furniture plans, designed and built in Israel. Watch every part go in, in order, before you cut a single board.', 'תוכניות בנייה לרהיטי בית וחוץ, מתוכננות ונבנות בישראל. רואים כל חלק נכנס למקום, לפי הסדר, עוד לפני שחותכים קרש אחד.')}</p>
<div class="btn-row"><a href="#catalogue" class="btn btn-accent">{tr('Browse plans', 'לכל התוכניות')}</a><a href="#free-plan" class="btn btn-ghost">{tr('Get a free plan', 'תוכנית במתנה')}</a></div>
</div>
{sim_block('data-sim="bench"', tr('PLAN 014 · BUILD SIMULATION', 'תוכנית 014 · הדמיית בנייה'), tr('Balcony bench with storage', 'ספסל מרפסת עם אחסון'), 'plan.html#balcony-bench', tr('Built. Your turn: get the plan', 'נבנה. עכשיו תורכם: לתוכנית'))}
</div>
</section>
<section class="wrap" id="catalogue" style="scroll-margin-top:90px"><h2 style="margin:0 0 20px">{tr('All plans', 'כל התוכניות')}</h2></section>
<section class="wrap" aria-label="{tr('Filters', 'סינון')}">
<div class="chip-row" role="group" aria-label="{tr('Filters', 'סינון')}">
<button type="button" class="chip" data-filter="category:all">{tr('All', 'הכול')}</button>
<button type="button" class="chip" data-filter="category:balcony">{tr('Balcony', 'מרפסת')}</button>
<button type="button" class="chip" data-filter="category:garden">{tr('Garden', 'גינה')}</button>
<button type="button" class="chip" data-filter="category:indoor">{tr('Indoor', 'בית')}</button>
<label for="f-level" class="sr-only">{tr('Skill level', 'רמת קושי')}</label>
<select id="f-level" class="chip" data-select="level"><option value="all">{tr('Any skill', 'כל הרמות')}</option><option value="beginner">{tr('Beginner', 'מתחילים')}</option><option value="intermediate">{tr('Intermediate', 'מתקדמים')}</option></select>
<label for="f-time" class="sr-only">{tr('Build time', 'זמן בנייה')}</label>
<select id="f-time" class="chip" data-select="time"><option value="all">{tr('Any build time', 'כל זמן בנייה')}</option><option value="afternoon">{tr('One afternoon', 'אחר צהריים אחד')}</option><option value="weekend">{tr('A weekend', 'סוף שבוע')}</option><option value="longer">{tr('Longer project', 'פרויקט ארוך')}</option></select>
<label for="f-tools" class="sr-only">{tr('Tools', 'כלים')}</label>
<select id="f-tools" class="chip" data-select="tools"><option value="all">{tr('Any tools', 'כל הכלים')}</option><option value="drill">{tr('Drill only', 'מקדחה בלבד')}</option><option value="power">{tr('Basic power tools', 'כלים חשמליים בסיסיים')}</option></select>
<label for="f-q" class="sr-only">{tr('Search plans', 'חיפוש תוכניות')}</label>
<input id="f-q" type="search" class="search" placeholder="{tr('Search plans', 'חיפוש תוכניות')}" data-search>
</div>
</section>
<section class="section" style="padding-top:28px">
<div class="wrap">
<div class="section-head"><p class="mono muted" style="margin:0" data-count aria-live="polite"></p><button type="button" class="chip" data-reset>{tr('Clear filters', 'ניקוי סינון')}</button></div>
<div class="grid" data-catalogue></div>
<div class="empty" data-empty hidden>{tr('No plans match those filters yet.', 'אין עדיין תוכניות שמתאימות לסינון.')} <button type="button" class="chip" data-reset>{tr('Clear filters', 'ניקוי סינון')}</button></div>
</div>
</section>
<section class="band section">
<div class="wrap split">
<div class="stage ex-stage" data-exploded="bench" dir="ltr"></div>
<div>
<p class="eyebrow">{tr('INSIDE EVERY PLAN', 'מה יש בכל תוכנית')}</p>
<h2>{tr('Every part, exploded and measured.', 'כל חלק, מפורק וממודד.')}</h2>
<ol class="numbered">
<li><b>01</b>{tr('Interactive 3D build simulation', 'הדמיית בנייה אינטראקטיבית בתלת־ממד')}</li>
<li><b>02</b>{tr('Metric and imperial dimensions', 'מידות במילימטרים ובאינצ\'ים')}</li>
<li><b>03</b>{tr('Cut list and board layout', 'רשימת חיתוכים ופריסת קרשים')}</li>
<li><b>04</b>{tr('Materials for Israeli, European and US lumber', 'רשימת חומרים לפי מידות העץ בישראל, באירופה ובארה"ב')}</li>
<li><b>05</b>{tr('Step-by-step photos and build video', 'תמונות שלב אחר שלב וסרטון בנייה')}</li>
<li><b>06</b>{tr('Outdoor finishing guide', 'מדריך גימור לרהיטי חוץ')}</li>
</ol>
</div>
</div>
</section>
<section class="section" id="pricing">
<div class="wrap">
<h2 style="margin-bottom:32px">{tr('Pick how you build', 'בחרו איך לבנות')}</h2>
<div class="tiers">
<div class="tier"><p class="eyebrow" style="color:var(--muted)">{tr('SINGLE PLAN', 'תוכנית בודדת')}</p><p class="amount">{tr('Per plan', 'לפי תוכנית')}</p><p>{tr('One project, yours to keep, with free updates.', 'פרויקט אחד, שלכם לתמיד, עם עדכונים חינם.')}</p><a href="#catalogue" class="btn btn-ghost">{tr('Browse plans', 'לתוכניות')}</a></div>
<div class="tier featured"><p class="eyebrow">{tr('OUTDOOR BUNDLE · MOST POPULAR', 'חבילת חוץ · הכי פופולרית')}</p><p class="amount" data-bundle-price="outdoor">—</p><p>{tr('Bench, rail table, planter and pergola plans.', 'ספסל, שולחן מעקה, אדנית ופרגולה.')}</p><a class="btn btn-dark" data-bundle="outdoor">{tr('Get the bundle', 'לחבילה')}</a></div>
<div class="tier"><p class="eyebrow" style="color:var(--muted)">{tr('ALL-ACCESS', 'מנוי מלא')}</p><p class="amount" data-bundle-price="allAccess">—<small>{tr(' / year', ' / שנה')}</small></p><p>{tr('Every plan, a new one each month, live Q&amp;A.', 'כל התוכניות, תוכנית חדשה כל חודש ומפגשי שאלות ותשובות.')}</p><a class="btn btn-ghost" data-bundle="allAccess">{tr('Join', 'להצטרפות')}</a></div>
</div>
</div>
</section>
<section class="wrap" style="padding-bottom:72px">
<div class="cta"><div style="flex:1 1 480px"><h2>{tr("In Israel? We'll build it for you.", 'בישראל? נבנה את זה בשבילכם.')}</h2><p>{tr('Every plan is also sold finished, oiled and delivered. Up to 12 payments.', 'כל תוכנית נמכרת גם כרהיט מוגמר, משומן ומסופק עד הבית. עד 12 תשלומים.')}</p></div><a href="collection.html" class="btn btn-dark">{tr('Shop finished pieces', 'לרהיטים המוגמרים')}</a></div>
</section>
<section class="wrap" id="free-plan" style="padding-bottom:72px">
<div class="split free-box">
<div><p class="eyebrow">{tr('FREE PLAN', 'תוכנית במתנה')}</p><h2>{tr('Build your first one free.', 'את הראשונה בונים בחינם.')}</h2><p class="muted" style="margin:14px 0 0">{tr('Get the serving board plan, with its full build guide, when you join the list.', 'הצטרפו לרשימה וקבלו את תוכנית קרש ההגשה, עם מדריך הבנייה המלא.')}</p></div>
{newsletter('nl-free', big=True)}
</div>
</section>
'''

def plan_page():
    return f'''
<div data-plan-page>
<nav class="wrap crumbs" aria-label="{tr('Breadcrumb', 'מיקום בעמוד')}"><a href="plans.html#catalogue">{tr('Plans', 'תוכניות')}</a> / <span data-plan="category"></span> / <span data-plan="name" aria-current="page"></span></nav>
<section class="section" style="padding-top:28px">
<div class="wrap split" style="align-items:flex-start">
{sim_block('data-plan-sim', tr('BUILD SIMULATION', 'הדמיית בנייה'), '<span data-plan="name"></span>', '#buy', tr('Built. Get the plan', 'נבנה. לתוכנית'))}
<div style="flex:1 1 380px;display:flex;flex-direction:column;gap:22px">
<div><p class="eyebrow" data-plan="level"></p><h1 class="page-title" data-plan="name"></h1><p class="muted subtitle" style="margin:16px 0 0" data-plan="blurb"></p></div>
<div class="buy-box" id="buy">
<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
<span class="price" style="font-size:34px" data-plan="price"></span>
<div class="units" role="group" aria-label="{tr('Units', 'יחידות מידה')}"><button type="button" class="chip" data-units="metric" aria-pressed="true">{tr('mm', 'מ"מ')}</button><button type="button" class="chip" data-units="imperial" aria-pressed="false">{tr('inches', 'אינצ\'ים')}</button></div>
</div>
<dl class="specs">
<dt>{tr('SIZE', 'מידות')}</dt><dd data-size dir="ltr"></dd>
<dt>{tr('PARTS', 'חלקים')}</dt><dd data-plan="parts"></dd>
<dt>{tr('TIME', 'זמן')}</dt><dd data-plan="time"></dd>
<dt>{tr('TOOLS', 'כלים')}</dt><dd data-plan="tools"></dd>
<dt>{tr('FORMAT', 'פורמט')}</dt><dd>{tr('PDF + 3D build guide, instant download', 'PDF ומדריך בנייה בתלת־ממד, הורדה מיידית')}</dd>
</dl>
<a class="btn btn-accent" data-buy-plan style="width:100%">{tr('Buy the plan', 'לקניית התוכנית')}</a>
<p class="notice" style="margin:0">{tr('Secure checkout. You may sell what you build; please don’t share the file.', 'תשלום מאובטח. מותר למכור את מה שבניתם, אבל לא לשתף את הקובץ.')} <a href="terms.html">{tr('Licence', 'רישיון שימוש')}</a></p>
<a class="btn btn-ghost" data-finished style="width:100%">{tr('In Israel? Order it finished', 'בישראל? להזמנת הרהיט מוגמר')}</a>
</div>
</div>
</div>
</section>
<section class="band section">
<div class="wrap split" style="align-items:flex-start">
<div><p class="eyebrow">{tr('THE BUILD', 'הבנייה')}</p><h2>{tr('Step by step', 'שלב אחר שלב')}</h2><p class="muted" style="margin:14px 0 0">{tr('The same steps as the simulation above, each with photos, measurements and tips in the PDF.', 'אותם שלבים כמו בהדמיה, ובקובץ ה-PDF כל אחד מהם עם תמונות, מידות וטיפים.')}</p></div>
<ol class="numbered" data-steps style="margin-top:0"></ol>
</div>
</section>
<section class="section">
<div class="wrap">
<h2 style="margin-bottom:24px">{tr("What's in the download", 'מה מקבלים בהורדה')}</h2>
<div class="tiers">
<div class="tier"><p class="eyebrow">PDF</p><p style="color:var(--ink)">{tr('Dimensioned drawings, cut list, board layout, materials and hardware list, step-by-step photos.', 'שרטוטים עם מידות, רשימת חיתוכים, פריסת קרשים, רשימת חומרים ופרזול, ותמונות שלב אחר שלב.')}</p></div>
<div class="tier"><p class="eyebrow">{tr('3D', 'תלת־ממד')}</p><p style="color:var(--ink)">{tr('The interactive build guide on this page, plus an exploded view of every part.', 'מדריך הבנייה האינטראקטיבי שבעמוד הזה, ותצוגה מפורקת של כל חלק.')}</p></div>
<div class="tier"><p class="eyebrow">{tr('VIDEO', 'וידאו')}</p><p style="color:var(--ink)">{tr('The full build filmed in our workshop, with the finishing routine for outdoor wood.', 'הבנייה המלאה מצולמת בסדנה שלנו, כולל שגרת הגימור לעץ בחוץ.')}</p></div>
</div>
</div>
</section>
<section class="section" style="padding-top:0">
<div class="wrap">
<div class="section-head"><h2>{tr('You might also build', 'אולי תבנו גם')}</h2><a href="plans.html#catalogue">{tr('All plans', 'כל התוכניות')}</a></div>
<div class="grid" data-more></div>
</div>
</section>
</div>
'''

def studio():
    faq = [
        (tr('How do I get the plan after paying?', 'איך מקבלים את התוכנית אחרי התשלום?'), tr('You get a download link straight away by email, and you can download it again any time.', 'קישור להורדה מגיע מיד למייל, ואפשר להוריד שוב בכל עת.')),
        (tr('Are the plans in metric?', 'התוכניות במילימטרים?'), tr('Yes. Every plan has millimetres and inches, and lists materials for Israeli, European and US lumber sizes.', 'כן. בכל תוכנית יש מילימטרים ואינצ\'ים, ורשימת חומרים לפי מידות העץ בישראל, באירופה ובארה"ב.')),
        (tr('Do I need a full workshop?', 'צריך סדנה מלאה?'), tr('No. Each plan lists the exact tools, and many need only a drill and a saw.', 'לא. בכל תוכנית מפורטים הכלים המדויקים, ורבות מהן דורשות רק מקדחה ומסור.')),
        (tr('Can I sell what I build?', 'מותר למכור את מה שבניתי?'), tr('Yes, you may sell pieces you build from our plans. You may not share, resell or republish the plan files.', 'כן, מותר למכור רהיטים שבניתם לפי התוכניות. אסור לשתף, למכור או לפרסם את הקבצים עצמם.')),
        (tr('How do the pieces arrive?', 'איך הרהיטים מגיעים?'), tr('As an easy-to-assemble kit: the parts are cut, sanded and finished, with clear step-by-step instructions. Prefer us to put it together? Add assembly at your home when you order, for an extra charge.', 'כקיט קל להרכבה: החלקים חתוכים, מלוטשים ומגומרים, עם הוראות ברורות צעד אחר צעד. מעדיפים שנרכיב? אפשר להוסיף בהזמנה הרכבה אצלכם בבית, בתשלום.')),
        (tr('How long does a finished piece take?', 'כמה זמן לוקח לקבל רהיט מוגמר?'), tr('Usually 1 to 6 weeks, depending on the piece. Each product page shows its time.', 'בדרך כלל שבוע עד שישה שבועות, לפי הרהיט. בכל עמוד מוצר מופיע הזמן שלו.')),
    ]
    faq_html = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in faq)
    return f'''
<section class="section">
<div class="wrap split">
<div>
<p class="eyebrow">{tr('THE STUDIO', 'הסטודיו')}</p>
<h1 class="page-title">{tr('One workshop. Every piece built here first.', 'סדנה אחת. כל רהיט נבנה כאן קודם.')}</h1>
<p class="muted subtitle" style="margin:22px 0 0">{tr('[Your name] designs and builds every piece in a small workshop in [city], Israel. Each plan is drawn from a piece that was actually built, oiled and used, so the measurements work.', '[השם שלך] מתכנן ובונה כל רהיט בסדנה קטנה ב[עיר]. כל תוכנית נכתבת מרהיט שנבנה, שומן והיה בשימוש, כך שהמידות באמת עובדות.')}</p>
</div>
<div class="ph" data-photo="studio" style="min-height:480px;background:#3D454D"><span class="ph-note">{tr('Photo: you at the workbench', 'תמונה: אתה ליד שולחן העבודה')}</span></div>
</div>
</section>
<section class="band section" id="contact" style="scroll-margin-top:80px">
<div class="wrap split" style="align-items:flex-start">
<div>
<p class="eyebrow">{tr('ORDER · CONTACT', 'הזמנה · יצירת קשר')}</p>
<h2>{tr('Want it built for you?', 'רוצים שנבנה בשבילכם?')}</h2>
<p class="muted" style="margin:14px 0 22px">{tr("Every plan can be ordered finished, oiled and delivered in Israel. Tell us what you need and we'll reply within a working day.", 'כל רהיט אפשר להזמין מוגמר, משומן ומסופק עד הבית. ספרו לנו מה אתם צריכים ונחזור תוך יום עבודה.')}</p>
<p style="margin:0 0 6px"><a class="tap" data-phone href="#">phone</a></p>
<p style="margin:0 0 14px"><a class="tap" data-email href="#">email</a></p>
<a class="btn btn-accent" data-wa="{tr("Hi! I'd like to order a finished piece.", 'שלום! אני מעוניין/ת להזמין רהיט.')}">{WA_ICON}{tr('Chat on WhatsApp', 'שיחה בוואטסאפ')}</a>
</div>
{order_form('c')}
</div>
</section>
<section class="section" id="faq">
<div class="wrap split" style="align-items:flex-start">
<div><p class="eyebrow">{tr('FAQ', 'שאלות נפוצות')}</p><h2>{tr('Good questions', 'שאלות טובות')}</h2></div>
<div class="faq">{faq_html}</div>
</div>
</section>
'''

def status_page():
    return f'''
<section class="l-section" style="padding-top:64px">
<div class="wrap status-wrap">
<p class="eyebrow">{tr('ORDER STATUS', 'מצב הזמנה')}</p>
<h1 class="page-title">{tr('Where is my order?', 'מה מצב ההזמנה שלי?')}</h1>
<p class="muted subtitle" style="margin:16px 0 28px">{tr('Enter the order number from your confirmation email and the phone number you ordered with.', 'הזינו את מספר ההזמנה מהמייל שקיבלתם ואת מספר הטלפון שאיתו הזמנתם.')}</p>
<form class="form status-form" data-status-form novalidate>
<div class="field"><label for="st-id">{tr('Order number', 'מספר הזמנה')} <span aria-hidden="true" class="req">*</span></label><input id="st-id" name="id" required dir="ltr" autocomplete="off" placeholder="SH-2026-0001" aria-describedby="st-id-hint"><p class="notice" id="st-id-hint" style="margin:4px 0 0">{tr('Starts with SH-', 'מתחיל ב-SH')}</p></div>
<div class="field"><label for="st-phone">{tr('Phone', 'טלפון')} <span aria-hidden="true" class="req">*</span></label><input id="st-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required dir="ltr"></div>
<div class="field full"><p class="notice" style="margin:0">{tr('The details are only checked against your order and are not saved.', 'הפרטים רק נבדקים מול ההזמנה ואינם נשמרים.')} <a href="privacy.html">{tr('Privacy policy', 'מדיניות פרטיות')}</a></p></div>
<div class="field full"><button class="btn btn-accent" type="submit">{tr('Check status', 'בדיקת מצב ההזמנה')}</button><p class="form-status" data-status role="status"></p></div>
</form>
<div class="status-result" data-status-result hidden tabindex="-1"></div>
<p class="muted small" style="margin:32px 0 0">{tr('Questions about your order?', 'שאלה על ההזמנה?')} <a data-wa="{tr('Hi! A question about my order.', 'שלום! יש לי שאלה לגבי ההזמנה שלי.')}">{tr('Message us on WhatsApp', 'כתבו לנו בוואטסאפ')}</a></p>
</div>
</section>
<script src="{R()}assets/status.js" defer></script>
'''

def unsubscribe_page():
    return f'''
<section class="l-section" style="padding-top:64px">
<div class="wrap status-wrap">
<p class="eyebrow">{tr('EMAIL UPDATES', 'עדכונים במייל')}</p>
<h1 class="page-title">{tr('Unsubscribe', 'הסרה מרשימת התפוצה')}</h1>
<div data-unsub>
<p class="muted subtitle" style="margin:16px 0 28px" data-unsub-text>{tr('Press the button to stop getting our email updates.', 'לחצו על הכפתור כדי להפסיק לקבל מאיתנו עדכונים במייל.')}</p>
<p><button class="btn btn-accent" type="button" data-unsub-btn>{tr('Unsubscribe me', 'הסירו אותי מהרשימה')}</button></p>
<p class="form-status" data-status role="status"></p>
</div>
<p class="muted small" style="margin:32px 0 0"><a class="tap" href="index.html">{tr('Back to the home page', 'חזרה לדף הבית')}</a></p>
</div>
</section>
<script src="{R()}assets/unsubscribe.js" defer></script>
'''

def newsletter_page():
    items = [(tr('New pieces first', 'רהיטים חדשים ראשונים'), tr('When a new piece or plan goes up, subscribers hear first.', 'כשרהיט או תוכנית חדשים עולים לאתר, הרשומים שומעים ראשונים.')),
             (tr('Ready-now pieces', 'רהיטים מוכנים במלאי'), tr('Display pieces and one-offs from the workshop, often at a lower price.', 'דגמי תצוגה ויחידות בודדות מהסדנה, לפעמים במחיר מופחת.')),
             (tr('A free build plan', 'תוכנית בנייה במתנה'), tr('A plan with a 3D build guide when you join.', 'תוכנית עם הדמיית בנייה בתלת־ממד כשמצטרפים.'))]
    lis = ''.join(f'<li><strong>{a}</strong><br><span class="muted">{b}</span></li>' for a, b in items)
    return f'''
<section class="l-section" style="padding-top:64px">
<div class="wrap split" style="align-items:flex-start">
<div>
<p class="eyebrow">{tr('EMAIL UPDATES', 'עדכונים במייל')}</p>
<h1 class="page-title">{tr('Hear about new pieces first', 'שומעים ראשונים על רהיטים חדשים')}</h1>
<p class="muted subtitle" style="margin:16px 0 0">{tr('About one email a month. No spam, and you can leave with one click.', 'בערך מייל אחד בחודש. בלי ספאם, ואפשר לצאת בלחיצה אחת.')}</p>
<ul class="nl-points">{lis}</ul>
</div>
<div class="white-box nl-box">
{newsletter('nl-page')}
</div>
</div>
</section>
'''

def room_page():
    return f'''
<section class="l-section" style="padding-top:56px">
<div class="wrap">
<p class="eyebrow">{tr('IN YOUR ROOM', 'אצלכם בחדר')}</p>
<h1 class="page-title">{tr('See it in your room', 'איך זה ייראה אצלכם?')}</h1>
<p class="muted subtitle" style="margin:14px 0 0;max-width:720px">{tr('Upload a photo of your room, choose a piece and place it. The photo stays on your device: nothing is uploaded.', 'העלו תמונה של החדר, בחרו רהיט והזיזו אותו למקום. התמונה נשארת אצלכם במכשיר: שום דבר לא נשלח.')}</p>
<div class="room-tool" data-room-tool>
<div class="room-controls">
<div class="field"><label for="rm-photo">{tr('1. Photo of your room', '1. תמונה של החדר')}</label><input id="rm-photo" type="file" accept="image/*"></div>
<div class="field"><label for="rm-product">{tr('2. Piece', '2. רהיט')}</label><select id="rm-product"></select></div>
<div class="field"><label for="rm-size">{tr('Size', 'גודל')}</label><input id="rm-size" type="range" min="20" max="400" value="100" aria-describedby="rm-size-hint"><p class="notice" id="rm-size-hint" style="margin:4px 0 0">{tr('Or set the true scale below.', 'או קבעו קנה מידה אמיתי למטה.')}</p></div>
<div class="field"><label for="rm-turn">{tr('Turn', 'סיבוב')}</label><input id="rm-turn" type="range" min="-180" max="180" value="-35"></div>
<details class="care room-scale"><summary>{tr('3. True scale (optional)', '3. קנה מידה אמיתי (לא חובה)')}</summary>
<p class="small">{tr('Tap “Measure”, then tap the two ends of something you know the length of (a door is usually 80 cm wide, a sofa, a wall). Enter its length and the piece gets its real size.', 'לחצו "מדידה", ואז על שני הקצוות של משהו שאתם יודעים את אורכו (דלת היא בדרך כלל 80 ס"מ, ספה, קיר). הזינו את האורך, והרהיט יקבל את הגודל האמיתי.')}</p>
<div class="room-measure"><button type="button" class="btn btn-ghost" data-measure>{tr('Measure', 'מדידה')}</button>
<label for="rm-cm" class="sr-only">{tr('Length in cm', 'אורך בס"מ')}</label><input id="rm-cm" type="number" inputmode="numeric" min="10" max="2000" value="80" dir="ltr"><span>{tr('cm', 'ס"מ')}</span></div>
<p class="small" data-measure-msg aria-live="polite"></p>
</details>
<p class="notice" style="margin:0">{tr('Drag the piece with a finger or the mouse. With the keyboard: focus it and use the arrow keys.', 'גוררים את הרהיט באצבע או בעכבר. במקלדת: עוברים אליו ומזיזים בחיצים.')}</p>
<p class="notice" style="margin:0">{tr('A rough preview, not an exact render. Check the measurements on the product page.', 'הדמיה בקירוב, לא מדויקת. את המידות כדאי לבדוק בעמוד המוצר.')}</p>
<p style="margin:0"><a href="#" data-room-product-link>{tr('To the product page', 'לעמוד המוצר')}</a></p>
</div>
<div class="room-canvas" data-room-canvas>
<p class="room-empty" data-room-empty>{tr('Your room photo will appear here', 'כאן תופיע התמונה של החדר')}</p>
<svg class="room-line" data-room-line aria-hidden="true"></svg>
<div class="room-piece" data-room-piece tabindex="0" role="img"></div>
</div>
</div>
</div>
</section>
<script src="{R()}assets/room.js" defer></script>
'''

def notfound():
    return f'''
<section class="l-section" style="padding:120px 0 80px">
<div class="wrap">
<p class="eyebrow">{tr('PAGE NOT FOUND', 'העמוד לא נמצא')}</p>
<h1 class="page-title">{tr('This page has <span class="serif">moved.</span>', 'העמוד <span class="serif">עבר דירה.</span>')}</h1>
<p class="muted" style="margin:18px 0 32px;max-width:520px">{tr('The link may be old, or the page may have a new address.', 'ייתכן שהקישור ישן, או שלעמוד יש כתובת חדשה.')}</p>
<div class="btn-row"><a class="btn btn-accent" href="{R()}index.html">{tr('Go to the home page', 'לדף הבית')}</a><a class="btn btn-ghost" href="{R()}collection.html">{tr('Go to the shop', 'לחנות')}</a></div>
</div>
</section>
'''

# ------------------------------------------------------------------ build
for old in list(OUT.glob('*.html')):
    old.unlink()
if (OUT / 'en').exists(): shutil.rmtree(OUT / 'en')

for LANG in ('he', 'en'):
    page('index.html', tr('shoresh — handmade wood furniture for the way you live', 'שורש — רהיטי עץ בעבודת יד'),
         tr('Solid-wood furniture for the bedroom, kitchen, living room, balcony and garden. Handmade in Israel, delivered and assembled.', 'רהיטים מעץ מלא לחדר השינה, למטבח, לסלון, למרפסת ולגינה. עבודת יד בישראל, עם משלוח והרכבה.'),
         home(), over=True)
    page('collection.html', tr('Shop | shoresh', 'חנות | שורש'), tr('Handmade solid-wood furniture, built to order in Israel.', 'רהיטים מעץ מלא בעבודת יד, נבנים לפי הזמנה בישראל.'), collection(), cur='shop')
    page('product.html', tr('Product | shoresh', 'מוצר | שורש'), tr('Handmade solid-wood furniture, built to order in Israel.', 'רהיט מעץ מלא בעבודת יד, נבנה לפי הזמנה בישראל.'), product(), cur='shop')
    page('plans.html', tr('Woodworking plans with 3D build guides | shoresh', 'תוכניות בנייה עם הדמיה בתלת־ממד | שורש'),
         tr('Metric and imperial woodworking plans for outdoor and home furniture, each with a 3D build simulation.', 'תוכניות בנייה לרהיטי בית וחוץ במילימטרים ובאינצ\'ים, כל אחת עם הדמיית בנייה בתלת־ממד.'), plans_page(), cur='plans', theme='theme-dark')
    page('plan.html', tr('Woodworking plan | shoresh', 'תוכנית בנייה | שורש'), tr('A woodworking plan with a cut list and a 3D build simulation.', 'תוכנית בנייה עם רשימת חיתוכים והדמיית בנייה בתלת־ממד.'), plan_page(), cur='plans', theme='theme-dark')
    page('newsletter.html', tr('Email updates | shoresh', 'עדכונים במייל | שורש'), tr('New pieces, ready-now pieces and a free build plan, by email.', 'רהיטים חדשים, רהיטים מוכנים ותוכנית בנייה במתנה, במייל.'), newsletter_page())
    page('room.html', tr('See it in your room | shoresh', 'איך זה ייראה אצלכם | שורש'), tr('Place our furniture on a photo of your room.', 'מניחים את הרהיט על תמונה של החדר שלכם.'), room_page())
    page('status.html', tr('Order status | shoresh', 'מצב ההזמנה | שורש'), tr('Check the status of your order with your order number and phone.', 'בדיקת מצב ההזמנה לפי מספר הזמנה וטלפון.'), status_page())
    page('unsubscribe.html', tr('Unsubscribe | shoresh', 'הסרה מרשימת התפוצה | שורש'), tr('Stop getting email updates.', 'הסרה מרשימת התפוצה.'), unsubscribe_page())
    page('studio.html', tr('Studio and contact | shoresh', 'הסטודיו ויצירת קשר | שורש'), tr('The workshop, ordering a finished piece, and FAQ.', 'הסדנה, הזמנת רהיט מוגמר ושאלות נפוצות.'), studio(), cur='studio')
    if LANG == 'he':
        page('404.html', 'העמוד לא נמצא | שורש', 'העמוד לא נמצא.', notfound())

LANG = 'he'
spec = importlib.util.spec_from_file_location('legal', str(pathlib.Path(__file__).resolve().parent / 'legal.py')); legal = importlib.util.module_from_spec(spec); spec.loader.exec_module(legal)
page('accessibility.html', 'הצהרת נגישות | שורש', 'הצהרת הנגישות של האתר ופרטי רכז הנגישות.', legal.ACCESSIBILITY)
page('privacy.html', 'מדיניות פרטיות | שורש', 'איזה מידע נאסף באתר, למה, ומה הזכויות שלכם.', legal.PRIVACY)
page('terms.html', 'תקנון האתר וביטול עסקה | שורש', 'תנאי השימוש, ההזמנה, הביטול וההחזרות באתר.', legal.TERMS)
LANG = 'en'
spec = importlib.util.spec_from_file_location('legal_en', str(pathlib.Path(__file__).resolve().parent / 'legal_en.py')); legal_en = importlib.util.module_from_spec(spec); spec.loader.exec_module(legal_en)
page('accessibility.html', 'Accessibility statement | shoresh', 'The site accessibility statement and the accessibility coordinator.', legal_en.ACCESSIBILITY)
page('privacy.html', 'Privacy policy | shoresh', 'What information the site collects, why, and your rights.', legal_en.PRIVACY)
page('terms.html', 'Terms of use and cancellations | shoresh', 'Terms of use, ordering, cancellations and returns.', legal_en.TERMS)
print('built:', sorted(p.relative_to(OUT).as_posix() for p in OUT.rglob('*.html')))
