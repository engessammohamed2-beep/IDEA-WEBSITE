import re, io

PAGES = ['index', 'about', 'services', 'event-management', 'media-production', 'branding-digital',
         'software-development', 'impact', 'clients', 'team', 'blog', 'contact', 'event',
         'privacy', 'terms']

problems = []
rows = []

for name in PAGES:
    p = name + '.html'
    s = open(p, encoding='utf-8').read()

    s, n_blog = re.subn(r'[ \t]*<a href="blog\.html" data-i18n="nav\.blog">Blog</a>\n', '', s)
    s, n_event = re.subn(
        r'[ \t]*<a href="event\.html" data-en="Events &amp; Registration"[^>]*>Events &amp; Registration</a>\n',
        '', s)
    n_2020 = s.count('since 2020') + s.count('Since 2020')
    s = s.replace('since 2020', 'since 2021').replace('Since 2020', 'Since 2021')
    n_rights = s.count('2022\u20132026')
    s = s.replace('2022\u20132026', '2021\u20132026')

    if name == 'services':
        s, n_incl = re.subn(
            r'\n[ \t]*<div class="included"><span>&#10003;</span> <span data-i18n="services\.included">Included in proposals</span></div>',
            '', s)
    else:
        n_incl = 0

    if name == 'index':
        before = s
        s = s.replace('<div class="num">5+</div><div class="lbl" data-i18n="home.stat3">',
                      '<div class="num">5</div><div class="lbl" data-i18n="home.stat3">')
        s = s.replace('<h2 data-i18n="home.h2-1">Three practices, one team</h2>',
                      '<h2 data-i18n="home.h2-1">Four practices, one team</h2>')
        s = s.replace('with three practices under one roof: full-scale conference &amp; event production, '
                      'live broadcast/media technology, and custom software development',
                      'with four practices under one roof: full-scale conference &amp; event production, '
                      'live broadcast/media technology, event branding &amp; digital design, and custom '
                      'software development')
        s = s.replace('Most agencies pick one lane. We run three &mdash;',
                      'Most agencies pick one lane. We run four &mdash;')
        # fourth pillar card, inserted before the software card, and grid-3 -> grid-4
        card = (
            '      <div class="glow-card-wrapper">\n'
            '      <a class="pillar-link" href="branding-digital.html">\n'
            '        <div class="tag">03 \u00b7 Branding</div>\n'
            '        <h3 data-en="Branding &amp; digital design" data-ar="\u0627\u0644\u0647\u0648\u064a\u0629 \u0627\u0644\u0628\u0635\u0631\u064a\u0629 \u0648\u0627\u0644\u062a\u0635\u0645\u064a\u0645 \u0627\u0644\u0631\u0642\u0645\u064a">Branding &amp; digital design</h3>\n'
            '        <p style="color:var(--ink-soft);font-size:.94rem" data-en="Identity, spatial design, printing and 360\u00b0 digital marketing." data-ar="\u0627\u0644\u0647\u0648\u064a\u0629 \u0627\u0644\u0628\u0635\u0631\u064a\u0629\u060c \u0648\u0627\u0644\u062a\u0635\u0645\u064a\u0645 \u0627\u0644\u0645\u0643\u0627\u0646\u064a\u060c \u0648\u0627\u0644\u0637\u0628\u0627\u0639\u0629\u060c \u0648\u0627\u0644\u062a\u0633\u0648\u064a\u0642 \u0627\u0644\u0631\u0642\u0645\u064a \u0627\u0644\u0634\u0627\u0645\u0644.">Identity, spatial design, printing and 360\u00b0 digital marketing.</p>\n'
            '        <span class="readmore" data-i18n="services.readmore">Read more &#8594;</span>\n'
            '      </a>\n'
            '      </div>\n')
        anchor = ('      <div class="glow-card-wrapper">\n'
                  '      <a class="pillar-link" href="software-development.html">\n'
                  '        <div class="tag">03 \u00b7 Software</div>')
        new_anchor = card + ('      <div class="glow-card-wrapper">\n'
                             '      <a class="pillar-link" href="software-development.html">\n'
                             '        <div class="tag">04 \u00b7 Software</div>')
        if anchor in s:
            s = s.replace(anchor, new_anchor, 1)
            n_card = 1
        else:
            n_card = 0
            problems.append('index: software pillar anchor not found')
        # the pillar grid
        pillar_grid = ('<h2 data-i18n="home.h2-1">Four practices, one team</h2>')
        idx = s.find(pillar_grid)
        g = s.find('<div class="grid-3">', idx)
        if g != -1 and g - idx < 1200:
            s = s[:g] + '<div class="grid-4">' + s[g + len('<div class="grid-3">'):]
            n_grid = 1
        else:
            n_grid = 0
            problems.append('index: pillar grid not found')
    else:
        n_card = n_grid = 0

    open(p, 'w', encoding='utf-8').write(s)
    rows.append((p, n_blog, n_event, n_2020, n_rights, n_incl, n_card, n_grid))

print('%-26s blog event 2020 rights incl card grid' % 'file')
for r in rows:
    print('%-26s %4d %5d %4d %6d %4d %4d %4d' % r)
print('PROBLEMS:', problems if problems else 'none')
