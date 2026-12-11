#!/usr/bin/env python3
"""Point the header CTA at the RFP page across every page of the site.

Run from the repo root after cloning IDEA-WEBSITE:
    python3 cta-pass.py
It rewrites only the header anchor, the one with class="nav-cta",
leaving every other contact.html link (footer, body CTAs, the form) alone.
rfp.html keeps its own CTA pointing at contact.html so it does not self-link.
"""
import pathlib, re, sys

root = pathlib.Path('.')
changed, skipped = [], []
pat = re.compile(r'(<a class="nav-cta" href=")contact\.html(")')
for p in sorted(root.glob('*.html')):
    if p.name in {'rfp.html'}:
        skipped.append(p.name)
        continue
    s = p.read_text(encoding='utf-8')
    new, n = pat.subn(r'\1rfp.html\2', s)
    if n:
        p.write_text(new, encoding='utf-8')
        changed.append((p.name, n))
    else:
        skipped.append(p.name)
print('changed:', changed)
print('skipped:', skipped)
print('total pages changed:', len(changed))
