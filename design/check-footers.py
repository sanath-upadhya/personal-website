#!/usr/bin/env python3
"""Checks that every page has the same footer, the same header, and the same note at the top of
its source, as the home page.

The site has no build step, so each page carries its own copy of the footer. Run by
.github/workflows/footers.yml on every pull request; run it by hand with
    python3 design/check-footers.py
To change the footer, change it in public/index.html and paste the same <footer> into every
page it lists. /status/ keeps a footer of its own, but its line of site links (the <small>) must
match the home page's, and /how-its-built/ is only a redirect. Every page links to every other
page from that line, so a new page goes into it (see AGENTS.md).
Headers: every page but /status/ has the same <header class="top"> as /about/, apart from
aria-current on the page you're on. The home page links to its own sections (#apps), so only its
link names are compared.
The source note is the <!-- comment --> with Vasuki right after <!DOCTYPE html>, for anyone who
views the source; /status/ has it too. To change it, change it in public/index.html and paste it
into every page.
"""
import pathlib, re, sys

PUBLIC = pathlib.Path(__file__).resolve().parent.parent / 'public'
SKIP = {'status/index.html', 'how-its-built/index.html'}
NEEDS = ['<link rel="stylesheet" href="/footer.css">', '<script src="/contact/box.js" defer></script>']
FOOTER = re.compile(r'<footer\b.*?</footer>', re.S)
SMALL = re.compile(r'<small>.*?</small>', re.S)
HEADER = re.compile(r'<header class="top">.*?</header>', re.S)
NAMES = re.compile(r'<nav\b.*?</nav>', re.S)

def header(text):
    found = HEADER.findall(text)
    return found[0].replace(' aria-current="page"', '') if len(found) == 1 else None

def names(block):
    return re.findall(r'>([^<>]+)</a>', NAMES.search(block).group(0)) if block else None
DOCTYPE = '<!DOCTYPE html>\n'
NOTE = re.compile(re.escape(DOCTYPE) + r'(<!--.*?-->\n)', re.S)

def footers(path):
    return FOOTER.findall(path.read_text(encoding='utf-8'))

home = footers(PUBLIC / 'index.html')
if len(home) != 1:
    sys.exit('public/index.html should have exactly one <footer>.')
note = NOTE.match((PUBLIC / 'index.html').read_text(encoding='utf-8'))
if not note:
    sys.exit('public/index.html should start with <!DOCTYPE html> and then the source note.')
problems = []
home_small = SMALL.findall(home[0])
site_header = header((PUBLIC / 'about' / 'index.html').read_text(encoding='utf-8'))
for page in sorted(PUBLIC.rglob('*.html')):
    rel = page.relative_to(PUBLIC).as_posix()
    text = page.read_text(encoding='utf-8')
    if rel != 'how-its-built/index.html' and not text.startswith(DOCTYPE + note.group(1)):
        problems.append(f'{rel}: the note at the top of the source differs from the one in public/index.html')
    if rel == 'status/index.html':
        found = footers(page)
        if len(found) != 1 or SMALL.findall(found[0]) != home_small:
            problems.append(f'{rel}: the line of site links in its footer differs from the one in public/index.html')
    elif rel != 'how-its-built/index.html':
        mine = header(text)
        if mine is None:
            problems.append(f'{rel}: should have exactly one <header class="top">')
        elif rel == 'index.html':
            if names(mine) != names(site_header):
                problems.append(f'{rel}: header links differ from the other pages')
        elif mine != site_header:
            problems.append(f'{rel}: header differs from the one in public/about/index.html')
    if rel in SKIP:
        continue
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
print('Every page has the same header, footer and source note.')
