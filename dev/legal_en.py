# English legal pages (/en/). A translation of dev/legal.py: keep both in sync.
# Placeholders in [brackets] must be filled in. The Hebrew version is the binding one.
UPDATED = '3 December 2026'

BIZ = '''<p><strong>Business details:</strong> [Business name / owner's name], [exempt/licensed] dealer no. [number], [full address], phone <a data-phone href="#">phone</a>, email <a data-email href="#">email</a>.</p>'''

def wrap(title, intro, body, updated=None):
    return f'''
<article class="legal" dir="ltr" lang="en">
<div class="wrap">
<p class="eyebrow">Legal</p>
<h1>{title}</h1>
<p class="legal-updated">Last updated: {updated or UPDATED}</p>
<p class="legal-lead">{intro}</p>
<nav class="legal-nav" aria-label="Legal documents">
<a href="terms.html">Terms of use</a><a href="terms.html#cancel">Cancellations</a><a href="privacy.html">Privacy policy</a><a href="accessibility.html">Accessibility statement</a>
</nav>
<p class="legal-note" style="margin-top:0">This is an English translation for convenience. If it differs from the <a href="../{{HE}}" lang="he" hreflang="he">Hebrew version</a>, the Hebrew version applies.</p>
{body}
<div class="legal-note">This document is a draft and is not legal advice. A lawyer should review it before the site goes live.</div>
</div>
</article>
'''

def page(title, intro, body, he_name, updated=None):
    return wrap(title, intro, body, updated).replace('{HE}', he_name)

ACCESSIBILITY = page('Accessibility statement',
 'We want every customer to get equal service, and we work to make this site easy and accessible for people with disabilities.',
 f'''
<h2>Accessibility level</h2>
<p>The site was adapted according to the Israeli Equal Rights for Persons with Disabilities (Service Accessibility Adjustments) Regulations, 5773-2013, and Israeli Standard IS 5568, which is based on WCAG 2.0, level AA. We also applied and tested criteria added in WCAG 2.2 level AA, such as minimum target size, focus not obscured and consistent help. The adjustments were tested in Chrome on a computer and in a mobile phone view. [Complete testing in Firefox, Safari and Edge and update here.]</p>

<h2>What we did</h2>
<ul>
<li>Full keyboard navigation (Tab, Shift+Tab, Enter, Esc), with a clear outline on the item in focus.</li>
<li>A "Skip to content" link at the top of every page.</li>
<li>A clear heading structure, labels on form fields, and text descriptions for buttons and icons.</li>
<li>Colour contrast of at least 4.5:1 between text and background.</li>
<li>The site works on phones and supports larger text.</li>
<li>The 3D build animations can be paused, and stop automatically for anyone who set "reduce motion" on their device.</li>
<li>Accessibility menu (the blue button in the corner of the screen): larger and smaller text, high contrast, greyscale, highlighted links and headings, readable font, text spacing, stop animations, large cursor and a strong keyboard focus outline.</li>
</ul>

<h2>Parts that are not yet fully accessible</h2>
<p>We keep improving the site. Some content, such as build-plan PDF files, videos and payment pages of outside providers, may not yet be fully accessible. [Update to match the actual situation.] If you run into a problem, we will gladly give you the information another way.</p>

<h2>Accessibility at the business</h2>
<p>[Accessibility arrangements at the workshop / pick-up point, if any: parking, entrance, toilets. If there is no walk-in service, say so.]</p>

<h2>Contact about accessibility</h2>
<p>Found a problem or have a suggestion? We would like to hear it. So we can deal with it, please tell us the page, the problem, and your browser and device.</p>
<p><strong>Accessibility coordinator:</strong> [name], phone <a data-phone href="#">phone</a>, email <a data-email href="#">email</a>.</p>
{BIZ}
''', 'accessibility.html')

PRIVACY_UPDATED = '30 December 2026'
PRIVACY_BIZ = '''<p><strong>Database controller (responsible for the information):</strong> [to fill in: business name or owner's name], [to fill in: exempt/licensed] dealer no. [to fill in: number], [to fill in: address], phone <a data-phone href="#">phone</a>, email <a data-email href="#">email</a>.</p>
<p><strong>Privacy protection officer:</strong> Almog Itzkovich, phone <a href="tel:+972545410844">054-5410844</a>, email <a data-email href="#">email</a>.</p>'''

PRIVACY = page('Privacy policy',
 'This policy explains what personal information the site collects, why, where it goes, how long it is kept, and what your rights are. It follows the Israeli Protection of Privacy Law, 5741-1981, including Amendment 13, in force since 14 August 2025. This policy applies from 30 December 2026.',
 f'''
<h2>1. Who is responsible for the information</h2>
{PRIVACY_BIZ}

<h2>2. Do you have to give us information</h2>
<p>No law requires you to give us personal information. It is up to you and your consent. If you leave out the details a form marks as required, we cannot handle the order, sign-up or review. You can always contact us on WhatsApp or by phone instead.</p>

<h2>3. What we collect and why</h2>
<ul>
<li><strong>Order form:</strong> name, phone, email, city, the product and its details (quantity, size, finish, delivery or assembly), coupon code and a free-text message. Purpose: to handle, price and make the order, arrange pickup or delivery, and give after-sales service. If you ticked the consent box, we also send order updates on WhatsApp, including photos from the workshop.</li>
<li><strong>Workshop photos:</strong> photos of your piece being made are kept in a private order folder and sent to you by email or WhatsApp.</li>
<li><strong>Newsletter:</strong> email address and language. The sign-up only takes effect after you confirm it with the link we email you. We do not send a newsletter yet. If we start, it will go only to people who signed up and confirmed, and every email will have an unsubscribe link.</li>
<li><strong>Review:</strong> first name, rating, text and an optional photo. A review is published only after we approve it and only with your consent. The photo stays private until then.</li>
<li><strong>Order status check:</strong> the order number and phone are only compared with the existing order and are not stored again.</li>
<li><strong>"My room" page:</strong> the photo you choose stays on your device and is not sent to us.</li>
<li><strong>WhatsApp, phone or email contact:</strong> whatever you choose to send us, to answer you.</li>
<li><strong>Spam and flood protection:</strong> temporary counters (for example, how many orders came from one phone in the last hour) are deleted automatically within six hours at most.</li>
<li><strong>Legal duties:</strong> order and payment details are also kept for bookkeeping and tax.</li>
</ul>

<h2>4. Where the information goes</h2>
<p>We do not sell personal information or pass it on for advertising. It goes only to parties that help us run the business, and only as far as each purpose needs:</p>
<ul>
<li><strong>Google</strong> (Google Sheets, Google Drive, Gmail and Google Apps Script), in the business's account: receiving forms, managing orders, storing photos and sending email.</li>
<li><strong>Kapso and Meta (WhatsApp)</strong>: order updates on WhatsApp, only for people who agreed. Name, phone, order number, product details and workshop photos are sent.</li>
<li><strong>Cloudflare (Turnstile)</strong>: checks that a form was sent by a person, not a bot. Cloudflare receives your IP address and technical browser data.</li>
<li><strong>Deliveries</strong>: for now the business makes its own deliveries, and delivery details are not passed to a delivery company. If we switch to one, we will update this page first.</li>
<li><strong>Payment provider</strong>: [to fill in: provider name]. Payment details go straight to the provider and are not stored by us.</li>
<li><strong>Employee or partner in the business</strong>: [to fill in: role]. Sees order details only to handle the orders.</li>
<li><strong>Authorities</strong>: when the law requires it.</li>
</ul>
<p>Google, Meta, Kapso and Cloudflare also operate outside Israel, so the information may be stored on servers abroad, subject to the Israeli regulations on transferring data to databases outside the country.</p>

<h2>5. Technical data, cookies and outside services</h2>
<ul>
<li>The site has no analytics, pixels or advertising tools, and the site itself sets no cookies.</li>
<li>The site is hosted on GitHub Pages, and fonts load from Google Fonts. Both automatically receive your IP address and browser type to show the site.</li>
<li>Pages with a form load Cloudflare Turnstile, which may keep its own cookies or technical data to detect bots.</li>
<li>When an email address is checked, only its domain (for example gmail.com) is sent to Google's DNS service, not the full address.</li>
<li>Accessibility settings and a temporary product list are kept in your browser (localStorage) and are not sent to us. You can clear them in your browser settings.</li>
<li>Links to WhatsApp or Instagram take you to a Meta service, which has its own privacy policy.</li>
</ul>

<h2>6. How long we keep information</h2>
<ul>
<li>Orders and customer details: 7 years, for tax.</li>
<li>Workshop photos: up to one year.</li>
<li>Newsletter: until you unsubscribe. An unconfirmed sign-up: [to fill in: how long].</li>
<li>Reviews: as long as they are published, or until you ask us to remove them. A review not approved for publishing: [to fill in: how long].</li>
</ul>
<p>After that, the information is deleted.</p>

<h2>7. Who sees the information and how it is protected</h2>
<p>Access is limited to the business owner and [to fill in: the employee's or partner's role], only to handle orders. The site is served over an encrypted connection (HTTPS). The accounts that hold the information are protected, and the keys for outside services are not exposed on the site. Forms have rate limits and a bot check. Photos are kept in private folders, and a review photo becomes visible only once it is approved for publishing. Still, no security on the internet is perfect.</p>

<h2>8. Your rights</h2>
<ul>
<li>To see the information we keep about you (section 13 of the law).</li>
<li>To ask us to correct or delete information that is wrong, incomplete, unclear or out of date (section 14 of the law).</li>
<li>To unsubscribe from the newsletter, with the link in every email or by contacting us, and to ask us to remove a published review.</li>
<li>To withdraw consent to WhatsApp updates, by contacting us.</li>
</ul>
<p>To make a request, contact the privacy protection officer using the details in section 1. We will answer within the time the law sets. You can also complain to the Privacy Protection Authority at the Ministry of Justice.</p>

<h2>9. Age</h2>
<p>There is no age limit for using the site or giving details.</p>

<h2>10. Changes to this policy</h2>
<p>If we change this policy, the new version will be posted on this page with the update date. If we start collecting new information or using it for a new purpose, we will update this page first.</p>
''', 'privacy.html', PRIVACY_UPDATED)

TERMS = page('Terms of use',
 'Using the site and ordering through it are subject to the terms below.',
 f'''
<h2>1. General</h2>
{BIZ}
<p>The site offers (a) handmade furniture and wood pieces sold and delivered in Israel, and (b) digital build plans (PDF files and guides) to download. If these terms conflict with the Israeli Consumer Protection Law, the law applies.</p>

<h2>2. Ordering furniture and pieces</h2>
<ul>
<li>You order by WhatsApp, by phone or with the form on the site. After we go over the details, we send you a transaction document with the description of the piece, the total price, payment terms, delivery date and cancellation terms. The transaction takes effect after you confirm it and pay [the deposit / the payment].</li>
<li>Prices on the site are in Israeli new shekels [and include VAT / the business is VAT-exempt and does not charge VAT]. Delivery and assembly fees are given before you confirm the order.</li>
<li>Every piece is handmade from solid wood. Differences in colour, grain and texture between the photos and the piece are natural and are not a defect.</li>
<li>Estimated making time: up to 2 weeks, unless the product page says otherwise. Delivery and assembly: to all of Israel; the cost is shown in the order form before you send it.</li>
</ul>

<h2>3. Buying digital build plans</h2>
<ul>
<li>Payment is made on the secure payment page of an outside provider ([Payhip / other provider]). A download link is emailed to you right after payment.</li>
<li><strong>Licence:</strong> buying a plan gives you a personal, non-exclusive, non-transferable licence. You may build from the plan, and you may also sell the furniture you build. You may not copy, share, distribute, sell or publish the files, in whole or in part.</li>
<li>Dimensions are given in millimetres and inches. The builder must check dimensions and materials before cutting.</li>
</ul>

<h2 id="cancel">4. Cancellations and returns</h2>
<p><strong>How to cancel:</strong> send us an email at <a data-email href="#">email</a>, a WhatsApp message <a data-wa="Hello, I would like to cancel my order. Name: ___, order number: ___">by tapping here</a>, call <a data-phone href="#">phone</a>, or write to the business address. Please give your full name and the order details.</p>
<ul>
<li>Under the Israeli Consumer Protection Law, 5741-1981, a distance sale can be cancelled within 14 days from the day you receive the piece or the transaction document, whichever is later.</li>
<li>If you cancel for a reason other than a defect or a mismatch, we may charge a cancellation fee of up to 5% of the price or 100 ₪, whichever is lower, plus the cost of return delivery as the law allows.</li>
<li><strong>Exceptions to the right to cancel, as far as the law allows:</strong> pieces made to your personal request (such as a personal engraving), and digital content such as build plans that were downloaded. If an exception applies to a particular order, we will tell you before you confirm it.</li>
<li>A piece that arrives damaged or does not match the order will be replaced or repaired, or fully refunded, with no cancellation fee.</li>
<li>People with disabilities, senior citizens (over 65) and new immigrants are entitled, under the conditions set by law, to a longer cancellation period.</li>
<li>Refunds are made within 14 days of receiving the cancellation notice, to the payment method used.</li>
</ul>

<h2>5. Guarantee</h2>
<p>[Guarantee period, for example one year from delivery] on making defects and joints. The guarantee does not cover natural wear, exposure to weather without care according to the care instructions, unreasonable use, or changes made by the customer. Outdoor furniture needs regular oiling according to the care instructions supplied with the piece.</p>

<h2>6. Safety and building it yourself</h2>
<p>Working with tools involves risk. Anyone building from a plan is responsible for wearing protective equipment, using tools safely and checking that the furniture is stable before use. Our liability for the results of self-building is limited as far as the law allows.</p>

<h2>7. Intellectual property</h2>
<p>All content on the site, including designs, photos, texts, plans and 3D models, belongs to [business name] and is protected by copyright. Do not copy it or use it commercially without written permission.</p>

<h2>8. Site availability and changes</h2>
<p>We try to keep the information on the site accurate and up to date, but mistakes may happen. We may update prices, pieces and terms. A confirmed order is honoured under the terms that applied when it was confirmed.</p>

<h2>9. Privacy and accessibility</h2>
<p>See the <a href="privacy.html">privacy policy</a> and the <a href="accessibility.html">accessibility statement</a>.</p>

<h2>10. Law and jurisdiction</h2>
<p>These terms are governed by the laws of the State of Israel. The competent courts in [city] have jurisdiction, subject to consumers' rights under the law.</p>
''', 'terms.html')
