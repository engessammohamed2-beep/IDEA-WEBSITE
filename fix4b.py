import re
for p in ['blog.html', 'article.html']:
    s = open(p, encoding='utf-8').read()
    s, n1 = re.subn(r'[ \t]*<a href="blog\.html"[^>]*data-i18n="nav\.blog">Blog</a>\n', '', s)
    s, n2 = re.subn(r'[ \t]*<a href="event\.html" data-en="Events &amp; Registration"[^>]*>Events &amp; Registration</a>\n', '', s)
    n3 = s.count('since 2020')
    s = s.replace('since 2020', 'since 2021')
    n4 = s.count('2022\u20132026')
    s = s.replace('2022\u20132026', '2021\u20132026')
    open(p, 'w', encoding='utf-8').write(s)
    print(p, 'blog', n1, 'event', n2, '2020', n3, 'rights', n4)
