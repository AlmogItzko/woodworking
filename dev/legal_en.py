# English legal pages (/en/). A translation of dev/legal.py: keep both in sync.
# Placeholders in [brackets] must be filled in. The Hebrew version is the binding one.
UPDATED = '3 December 2026'

BIZ = '''<p><strong>Business details:</strong> [Business name / owner's name], [exempt/licensed] dealer no. [number], [full address], phone <a data-phone href="#">phone</a>, email <a data-email href="#">email</a>.</p>'''

def wrap(title, intro, body):
    return f'''
<article class="legal" dir="ltr" lang="en">
<div class="wrap">
<p class="eyebrow">Legal</p>
<h1>{title}</h1>
<p class="legal-updated">Last updated: {UPDATED}</p>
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

def page(title, intro, body, he_name):
    return wrap(title, intro, body).replace('{HE}', he_name)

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

PRIVACY = page('Privacy policy',
 'This policy explains what information the site collects, why, who it is shared with, and what your rights are. It follows the Israeli Protection of Privacy Law, 5741-1981, including Amendment 13, in force since 14 August 2025.',
 f'''
<h2>1. Who is responsible for the information</h2>
{BIZ}
<p>You do not have to give us personal information. Without contact details we cannot handle an order or a request.</p>

<h2>2. What information we collect</h2>
<ul>
<li><strong>Order or contact form:</strong> name, phone, city, order details and the message.</li>
<li><strong>Mailing list:</strong> email address, only if you signed up.</li>
<li><strong>A recommendation on the site:</strong> first name, rating, text and a photo (optional). It appears on the home page only after we approve it, and you can ask us to remove it at any time.</li>
<li><strong>WhatsApp or email:</strong> the information you chose to send us.</li>
<li><strong>Buying a plan or a piece:</strong> name, email, and delivery details for a physical piece. Card details go directly to the payment provider and are not stored by us.</li>
<li><strong>Technical information:</strong> the hosting servers and the font provider (Google Fonts) automatically receive your IP address and browser type in order to show the site. We do not currently use tracking, advertising or analytics tools. [If any are added, for example Google Analytics or a Meta pixel, update this section and add a cookie notice.]</li>
<li><strong>Accessibility settings:</strong> stored only in your browser (localStorage) and never sent to us.</li>
</ul>

<h2>3. How we use the information</h2>
<ul>
<li>Handling orders, making, delivery, assembly and after-sales service.</li>
<li>Answering questions and requests.</li>
<li>Sending the build plan you bought and updates about it.</li>
<li>Sending marketing emails, only if you agreed. You can unsubscribe any time with the link in every email or by contacting us.</li>
<li>Meeting legal duties, such as bookkeeping and tax.</li>
</ul>

<h2>4. Who we share information with</h2>
<p>We do not sell personal information. We share it only with providers that help us run the business, and only as much as needed:</p>
<ul>
<li>Website hosting: GitHub Pages.</li>
<li>Payments and digital file sales: [Payhip / other provider].</li>
<li>Forms, order management and notifications: Google (Google Sheets, Google Drive and Gmail), in the business account.</li>
<li>Mailing list (when active): Google (Gmail).</li>
<li>Delivery: [delivery company].</li>
<li>Bookkeeping: [accountant / invoicing software].</li>
</ul>
<p>Some providers operate outside Israel, so the information may be stored on servers abroad, subject to the law on transferring information outside Israel. We will also give information when the law requires it.</p>

<h2>5. How long we keep information</h2>
<p>We keep information as long as it is needed for the purpose it was collected for, and for the periods the law requires (for example, accounting records). Information that is no longer needed is deleted.</p>

<h2>6. Information security</h2>
<p>The site is served over an encrypted connection (HTTPS). We use well-established providers and limit access to the information. Still, no security on the internet is perfect.</p>

<h2>7. Your rights</h2>
<p>Under the Protection of Privacy Law, you may see the information kept about you, ask us to correct information that is not accurate, complete, clear or up to date, and ask us to delete information or remove you from the mailing list. Contact: <a data-email href="#">email</a>. We will reply within the time set by law.</p>

<h2>8. Minors</h2>
<p>The site is not meant for collecting information from children under 18 without a parent's consent.</p>

<h2>9. Changes to this policy</h2>
<p>We may update this policy. The current version is always published on this page, with the date of the update.</p>
''', 'privacy.html')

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
