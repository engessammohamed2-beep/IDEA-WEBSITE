import glob, re
n = 0
files = []
for p in sorted(glob.glob('*.html')):
    if p.startswith('idea-eg-website'):
        continue
    s = open(p, encoding='utf-8').read()
    s2, k = re.subn(r'<a class="nav-cta" href="contact\.html" data-i18n="nav\.cta">Get a quote</a>',
                    '<a class="nav-cta" href="rfp.html" data-i18n="nav.cta">Get a quote</a>', s)
    if k:
        open(p, 'w', encoding='utf-8').write(s2)
        files.append(p)
        n += k
print('changed', n, 'links in', len(files), 'files')
print(', '.join(files))
