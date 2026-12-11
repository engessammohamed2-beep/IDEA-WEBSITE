import glob, re
n = 0
for p in sorted(glob.glob('*.html')):
    if p.startswith('idea-eg-website'):
        continue
    s = open(p, encoding='utf-8').read()
    s2, k = re.subn(r'<script src="js/i18n\.js"></script>',
                    '<script src="js/i18n.js?v=20261212"></script>', s)
    if k:
        open(p, 'w', encoding='utf-8').write(s2)
        n += k
print('pages updated', n)
