#!/usr/bin/env python3
"""Checks that every page has the same footer as the home page.

The site has no build step, so each page carries its own copy of the footer. Run by
.github/workflows/footers.yml on every pull request; run it by hand with
    python3 design/check-footers.py
To change the footer, change it in public/index.html and paste the same <footer> into every
page it lists. /status/ keeps a footer of its own, and /how-its-built/ is only a redirect.
"""
import pathlib, re, sys

PUBLIC = pathlib.Path(__file__).resolve().parent.parent / 'public'
SKIP = {'status/index.html', 'how-its-built/index.html'}
NEEDS = ['<link rel="stylesheet" href="/footer.css">', '<script src="/contact/box.js" defer></script>']
FOOTER = re.compile(r'<footer\b.*?</footer>', re.S)

def footers(path):
    return FOOTER.findall(path.read_text(encoding='utf-8'))

home = footers(PUBLIC / 'index.html')
if len(home) != 1:
    sys.exit('public/index.html should have exactly one <footer>.')
problems = []
for page in sorted(PUBLIC.rglob('*.html')):
    rel = page.relative_to(PUBLIC).as_posix()
    if rel in SKIP:
        continue
    text = page.read_text(encoding='utf-8')
    found = footers(page)
    if not found:
        problems.append(f'{rel}: has no footer')
    elif len(found) > 1:
        problems.append(f'{rel}: has {len(found)} footers')
    elif found[0] != home[0]:
        problems.append(f'{rel}: footer differs from the one in public/index.html')
    for need in NEEDS:
        if need not in text:
            problems.append(f'{rel}: missing {need}')
if problems:
    print('\n'.join(problems))
    sys.exit(1)
print('Every page has the same footer.')
