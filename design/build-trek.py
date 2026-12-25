#!/usr/bin/env python3
"""Draws the walk from Lukla to Everest Base Camp at the end of the About page.

Run it after changing the drawing or a stop:
    python3 design/build-trek.py
It writes the drawing to public/about/trek.svg and the section around it between the "trek"
markers in public/about/index.html. The page shows the drawing as a picture of the finished climb.
public/about/trek.js, once the section comes near, puts the drawing itself into the page and walks
the hiker up the trail as the page scrolls; public/about/trek.css lays it out. The drawing is kept
out of the page's HTML so the page stays small and quick to load.

The trail's height follows the real altitudes: a stop's y comes from its height in metres, and
trek.js turns the hiker's y back into metres with the same numbers (data-base, data-low, data-per).
Altitudes are from Wikivoyage and trekking guides, which differ by up to about 30 m; the dip after
Namche Bazaar is an estimate.
"""
import random
import re
from pathlib import Path

ABOUT = Path(__file__).resolve().parent.parent / 'public' / 'about'
PAGE, ART = ABOUT / 'index.html', ABOUT / 'trek.svg'

SEA, SKY, PINK = '#0a2540', '#8fd3ff', '#ff5c8a'
GRASS, LEAF, PINE = '#57ab8d', '#3f8f7a', '#2f7566'
STONE, GOLD, RIVER = '#f4efe6', '#ffd27a', '#4aa3df'

# y of the lowest stop (Phakding, 2,610 m), and how many drawing units one metre climbs
BASE, LOW, PER = 780, 2610, 355 / 2754
Y = lambda m: BASE - (m - LOW) * PER

# name, x on the drawing, altitude in metres
STOPS = [
    ('Lukla', 130, 2860),
    ('Phakding', 300, 2610),
    ('Namche Bazaar', 540, 3440),
    ('Tengboche', 765, 3860),
    ('Dingboche', 950, 4410),
    ('Lobuche', 1140, 4930),
    ('Gorak Shep', 1310, 5160),
    ('Everest Base Camp', 1480, 5364),
]

# The ground's profile: the stops, a dip down to the river after Namche, and the edges.
prof = [(-20, 2880)] + [(x, m) for _, x, m in STOPS[:3]] + [(640, 3250)] + [(x, m) for _, x, m in STOPS[3:]] + [(1620, 5420)]
xs = [p[0] for p in prof]
ys = [Y(p[1]) for p in prof]
# a monotone cubic through those points, so the trail never overshoots a stop
n = len(xs)
h = [xs[i + 1] - xs[i] for i in range(n - 1)]
s = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
t = [s[0]] + [0 if s[i - 1] * s[i] <= 0 else 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]) for i in range(1, n - 1)] + [s[-1]]


def at(x):
    """The ground's height at x."""
    i = max(j for j in range(n - 1) if xs[j] <= x)
    u = (x - xs[i]) / h[i]
    return ((2 * u**3 - 3 * u * u + 1) * ys[i] + (u**3 - 2 * u * u + u) * h[i] * t[i]
            + (3 * u * u - 2 * u**3) * ys[i + 1] + (u**3 - u * u) * h[i] * t[i + 1])


f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
P = lambda d, c, e='': f'<path d="{d}" fill="{c}"{e}/>'
L = lambda d, c, w, e='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"{e}/>'
B = lambda x, y, w, hh, c: f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(hh)}" fill="{c}"/>'
poly = lambda pts: 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts)
G1, G2 = 392, 452  # the gorge under the hanging bridge


def edge(a, b, off=0, step=10):
    return [(x, at(x) + off) for x in range(a, b + 1, step)]


def peak(x, y, w, b, c, d, k=.36):
    """A mountain: its lit side, its shaded side and a snow cap."""
    l, r = x - w / 2, x + w / 2
    q = lambda sx, u: (x + (sx - x) * u, y + (b - y) * u)
    a, z = q(l, k), q(r, k)
    return (P(poly([(l, b), (x, y), (r, b)]) + 'Z', c)
            + P(poly([(x, y), (r, b), (x + w * .1, b), (x - w * .04, y + (b - y) * .5)]) + 'Z', d)
            + P(poly([(x, y), z, (x + w * k * .26, y + (b - y) * k * .82), (x + w * k * .1, y + (b - y) * k * 1.15),
                      (x - w * k * .14, y + (b - y) * k * .8), (x - w * k * .3, y + (b - y) * k * 1.12), a]) + 'Z', '#fff'))


def cloud(x, y, k):
    return f'<g transform="translate({x} {y}) scale({k})">' + P('M0 0Q4-18 24-16Q34-36 58-28Q74-40 90-22Q112-22 114 0Z', '#fff', ' opacity=".9"') + '</g>'


def pine(x, y, k, c):
    return P(f'M{f(x - 9 * k)} {f(y)}L{f(x)} {f(y - 22 * k)}L{f(x + 9 * k)} {f(y)}Z'
             f'M{f(x - 7 * k)} {f(y - 11 * k)}L{f(x)} {f(y - 32 * k)}L{f(x + 7 * k)} {f(y - 11 * k)}Z', c)


def house(x, y, w, hh, wall, roof, nw=2):
    o = B(x, y - hh, w, hh + 8, wall) + P(poly([(x - 5, y - hh), (x + 7, y - hh - 13), (x + w - 7, y - hh - 13), (x + w + 5, y - hh)]) + 'Z', roof)
    for i in range(nw):
        o += B(x + w * (i + .5) / nw - 4, y - hh + 7, 8, 9, SEA)
    return o


def flags(x1, y1, x2, y2, sag, k):
    """A string of prayer flags."""
    c = (PINK, '#fff', GRASS, GOLD, RIVER)
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2 + 2 * sag
    o = L(f'M{f(x1)} {f(y1)}Q{f(mx)} {f(my)} {f(x2)} {f(y2)}', SEA, 1.2)
    for i in range(k):
        u = (i + .5) / k
        o += B((1 - u)**2 * x1 + 2 * u * (1 - u) * mx + u * u * x2 - 4.5, (1 - u)**2 * y1 + 2 * u * (1 - u) * my + u * u * y2, 9, 10, c[i % 5])
    return o


def tent(x, y, k, c, d):
    return (f'<g transform="translate({f(x)} {f(y)}) scale({k})">' + P('M-40 0Q-34-44 0-46Q34-44 40 0Z', c)
            + P('M0-46Q34-44 40 0H16Q16-30 0-46Z', d) + P('M-18 0Q-14-28-6-30Q4-26 6 0Z', SEA) + '</g>')


out = []
# far peaks, two clouds, then the big peaks behind the trail
out.append(''.join(peak(x, y, w, 900, '#b9e2fb', '#a3d3f2', .3) for x, y, w in ((60, 560, 380), (330, 500, 420), (560, 500, 380))))
out.append(cloud(700, 330, 1) + cloud(1120, 250, .8))
out.append(peak(1035, 350, 380, 760, '#8ea6cf', '#6c86b5', .24) + peak(890, 420, 340, 760, '#a5badb', '#8ea6cf', .2)
           + peak(1160, 380, 340, 760, '#a5badb', '#8ea6cf', .2) + peak(1575, 290, 420, 760, '#8ea6cf', '#6c86b5', .2))
# Everest, from the site's own base camp drawing, with its plume
out.append('<g transform="translate(872 142) scale(1.92)">'
           + P('M256 34Q312 22 372 38Q324 36 300 46Q276 46 256 34Z', '#fff', ' opacity=".85"')
           + P('M96 230L176 128L204 108L252 32L300 104L330 122L396 230Z', '#5a6f9c')
           + P('M252 32L300 104L330 122L396 230H286L262 150L274 104Z', '#43557f')
           + P('M252 32L228 70L236 84L224 100L240 96L246 118L258 92L268 104L276 68ZM176 128L204 108L214 122L198 140L186 134L160 164ZM300 104L330 122L352 160L330 146L318 152L308 128Z', '#fff')
           + '</g>')
out.append('<text x="1356" y="184" text-anchor="middle"><tspan class="n">Everest</tspan> 8,849 m</text>')

# the ground: green low down, then stone, then snow
out.append(P(poly(edge(-20, G1 - 2) + [(G1 + 6, 850), (G2 - 8, 850)] + edge(G2 - 2, 1620) + [(1620, 900), (-20, 900)]) + 'Z', GRASS))


def over(a, c, seed, low):
    """A band of ground colour from x=a to the end, hugging the trail."""
    r = random.Random(seed)
    z, x = [], 1620
    while x > a + 30:
        z.append((x, at(x) + low * min(1, (x - a) / 170) * (.72 + .5 * r.random())))
        x -= 38
    return P(poly(edge(a, 1620) + z) + 'Z', c)


out.append(over(830, '#c9c5b4', 3, 190) + over(1040, '#e3e4e4', 8, 150) + over(1210, '#fff', 5, 118))
by1, by2 = at(G1 - 4), at(G2 + 4)
out.append(P(f'M{G1 + 4} 850H{G2 - 4}V900H{G1 - 10}Z', RIVER))

# trees below the treeline (about 4,000 m)
r = random.Random(12)
for x in (18, 36, 58, 222, 240, 352, 372, 376, 470, 484, 622, 640, 652, 668, 836, 852):
    out.append(pine(x, at(x) + 3, 1 + r.random() * .6, r.choice((LEAF, PINE))))

# Lukla: control tower, a hut and a small plane coming in to land
y = at(100)
out.append(B(84, y - 62, 16, 68, STONE) + B(77, y - 78, 30, 18, SEA) + B(80, y - 74, 24, 8, SKY) + house(24, at(40), 44, 24, '#fff', PINK))
out.append('<g transform="translate(212 560) rotate(8)">' + P('M-46 0Q-44-9-26-10H30Q46-8 50 2Q46 9 28 9H-26Q-44 8-46 0Z', '#fff')
           + P('M-44-3L-56-24H-44L-28-8Z', PINK) + P('M-8-12H16L12-7H-12Z', SEA) + B(-4, -15, 34, 5, PINK) + B(48, -12, 3, 28, SEA)
           + ''.join(B(x, -5, 6, 5, SEA) for x in (-22, -11, 0, 11, 22)) + '</g>')
# Phakding
y = at(300)
out.append(house(262, y, 40, 26, STONE, RIVER) + house(308, y, 32, 20, '#fff', PINK, 1))
# the hanging bridge, with flags
out.append(L(f'M{G1 - 4} {f(by1)}Q{(G1 + G2) / 2} {f((by1 + by2) / 2 + 12)} {G2 + 4} {f(by2)}', SEA, 4)
           + flags(G1 - 6, by1 - 34, G2 + 6, by2 - 34, 14, 6) + L(f'M{G1 - 6} {f(by1)}v-36M{G2 + 6} {f(by2)}v-36', SEA, 3))
# Namche Bazaar: houses stepping up the bowl
for x, up, w, c, d in ((506, 30, 28, STONE, LEAF), (540, 42, 30, '#fff', PINK), (576, 28, 28, STONE, RIVER),
                       (486, 2, 34, '#fff', RIVER), (526, 6, 36, STONE, PINK), (568, 0, 36, '#fff', LEAF)):
    out.append(house(x, at(x + w / 2) - up, w, 22, c, d))
# Tengboche monastery
y = at(765)
out.append(B(724, y - 40, 82, 50, '#b5483f') + B(724, y - 48, 82, 9, '#fff')
           + P(f'M716 {f(y - 48)}Q765 {f(y - 60)} 814 {f(y - 48)}L800 {f(y - 62)}H730Z', GOLD) + B(745, y - 82, 40, 22, '#b5483f')
           + P(f'M736 {f(y - 80)}Q765 {f(y - 92)} 794 {f(y - 80)}L782 {f(y - 96)}H748Z', GOLD)
           + P(f'M761 {f(y - 96)}L765 {f(y - 112)}L769 {f(y - 96)}Z', GOLD)
           + ''.join(B(x, y - 32, 10, 13, '#fff') for x in (734, 786)) + B(756, y - 26, 18, 36, SEA))
# Dingboche: a stupa with flags
y = at(912)
out.append('<g transform="translate(-38 0)">' + B(918, y - 14, 64, 24, '#fff') + B(926, y - 24, 48, 11, STONE)
           + P(f'M930 {f(y - 24)}Q930 {f(y - 56)} 950 {f(y - 56)}Q970 {f(y - 56)} 970 {f(y - 24)}Z', '#fff')
           + B(942, y - 70, 16, 15, GOLD) + B(945, y - 65, 3, 3, SEA) + B(952, y - 65, 3, 3, SEA)
           + P(f'M943 {f(y - 70)}L950 {f(y - 96)}L957 {f(y - 70)}Z', GOLD)
           + flags(950, y - 94, 1010, at(972) - 6, 8, 6) + flags(950, y - 94, 890, at(852) - 4, 4, 6) + '</g>')
# a yak on the way up to Lobuche
y = at(1050) + 2
out.append(f'<g transform="translate(1050 {f(y)}) rotate(-12)">'
           + P('M-26 0V-18Q-26-32-8-32Q8-38 18-28Q32-28 34-16Q32-10 24-12Q20-8 18-8V0H12V-8H-14V0Z', '#4a3630')
           + L('M24-27Q22-38 32-39', STONE, 3) + B(-14, -36, 22, 13, PINK) + B(-14, -30, 22, 3, GOLD) + '</g>')
# Lobuche and Gorak Shep: lodges
out.append(house(1104, at(1120), 40, 24, STONE, LEAF) + house(1150, at(1168) + 3, 34, 20, '#c4b8a6', PINK, 1))
out.append(house(1272, at(1290), 40, 24, STONE, RIVER) + house(1318, at(1336) + 2, 42, 28, '#c4b8a6', PINK))
# Base camp: tents and flags
for x, k, c, d in ((1416, .6, GOLD, '#e0a93f'), (1462, .78, '#f08a35', '#cf6d20'), (1530, .8, GOLD, '#e0a93f'), (1582, .6, '#f08a35', '#cf6d20')):
    out.append(tent(x, at(x) + 4, k, c, d))
y = at(1498)
out.append(L(f'M1498 {f(y + 4)}V{f(y - 84)}', SEA, 3) + flags(1498, y - 82, 1392, at(1392) - 6, 8, 10) + flags(1498, y - 82, 1600, at(1600) - 10, 8, 9))


# near hills in front, with pines
def hill(pts, c):
    d = f'M{pts[0][0]} {pts[0][1]}'
    for (a, b), (x, z) in zip(pts, pts[1:]):
        m = (a + x) / 2
        d += f'C{m} {b} {m} {z} {x} {z}'
    return P(d + 'V900H-20Z', c)


def hy(pts, x):
    for (a, b), (c, d) in zip(pts, pts[1:]):
        if a <= x <= c:
            u = (x - a) / (c - a)
            u = 3 * u * u - 2 * u**3
            return b + (d - b) * u


h1 = [(-20, 872), (180, 858), (360, 886), (560, 850), (760, 770), (960, 738), (1160, 690), (1380, 672), (1620, 622)]
h2 = [(-20, 896), (300, 892), (560, 880), (780, 838), (1000, 800), (1240, 764), (1440, 756), (1620, 716)]
front = [hill(h1, LEAF)]
for x in range(610, 1600, 34):
    x += r.randint(-9, 9)
    front.append(pine(x, hy(h1, x) + 4, 1 + r.random() * .7, PINE))
front.append(hill(h2, PINE))
for x in range(500, 1610, 41):
    x += r.randint(-12, 12)
    front.append(pine(x, hy(h2, x) + 5, 1.4 + r.random() * .9, '#235a50'))

# the trail, the part already walked (trek.js draws it as you scroll), the stops and the hiker
trail = poly(edge(130, 1480, 5, 5))
marks = ''
for i, (name, x, m) in enumerate(STOPS):
    y = at(x) + 5
    a, tx, ty = 'start', x + 4, y + 36
    if i == 0:
        a, tx = 'middle', x
    if i == 1:
        a, tx, ty = 'middle', x - 6, y + 36
    if i == 2:
        tx, ty = x - 40, y + 44
    if i == 5:
        a, tx = 'middle', x + 8
    if i == 6:
        a, tx, ty = 'middle', x - 22, y + 38
    if i == 7:
        a, tx, ty = 'middle', x + 6, y + 40
    marks += (f'<g class="stop done" data-x="{x}" data-m="{m}" data-name="{name}"><circle cx="{x}" cy="{f(y)}" r="7"/>'
              f'<text text-anchor="{a}" x="{f(tx)}" y="{f(ty)}"><tspan class="n">{name}</tspan><tspan x="{f(tx)}" dy="1.15em">{m:,} m</tspan></text></g>')
leg = lambda c: f'<g class="leg"><path d="M0-25V-2H7" fill="none" stroke="{c}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/></g>'
hiker = (f'<g class="hiker" transform="translate(1480 {f(at(1480) + 5)})">' + leg('#1f4366') + leg(SEA) + L('M14-38L24 0', SEA, 2.5)
         + '<rect x="-21" y="-53" width="15" height="27" rx="5" fill="#ffd27a"/><rect x="-21" y="-59" width="15" height="7" rx="3.5" fill="#fff"/>'
         + '<rect x="-9" y="-54" width="18" height="32" rx="8" fill="#ff5c8a"/>' + L('M1-46L15-36', '#d83a6b', 6, ' stroke-linecap="round"')
         + '<circle cx="2" cy="-63" r="9" fill="#a9714b"/><path d="M-8-63Q-8-75 2-75Q12-75 12-65Z" fill="#0a2540"/><circle cx="2" cy="-76" r="3" fill="#ff5c8a"/></g>')

# Only for the picture shown before trek.js puts the drawing in the page (or with no script);
# trek.js drops it, and public/about/trek.css styles the drawing from then on.
style = (f'<style>text{{font-family:"Hanken Grotesk",Arial,sans-serif;fill:{SEA};font-size:20px}}.n{{font-weight:700}}'
         f'.stop circle{{fill:{PINK};stroke:{SEA};stroke-width:3}}</style>')
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" aria-hidden="true">' + style + ''.join(out) + ''.join(front)
       + f'<path d="{trail}" fill="none" stroke="{SEA}" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>'
       + f'<path class="walked" d="{trail}" fill="none" stroke="{PINK}" stroke-width="7" stroke-linejoin="round"/>'
       + marks + hiker + f'<path d="M-20 899H1620V1200H-20Z" fill="{PINE}"/></svg>')

top, end = STOPS[-1][2], STOPS[-1][2] - STOPS[0][2]
section = f'''<section class="trek" data-base="{BASE + 5}" data-low="{LOW}" data-per="{PER}" aria-labelledby="trek-h">
    <div class="stage">
      <div class="wrap say">
        <div class="lab">On foot</div>
        <h2 id="trek-h">The walk to <span>Everest Base Camp</span></h2>
        <div aria-hidden="true"><p class="alt"><span>{top:,}</span><small>m</small></p><p class="at">Everest Base Camp, {end:,} m above Lukla</p></div>
      </div>
      <div class="pan"><img src="/about/trek.svg" width="1600" height="900" alt="" loading="lazy" decoding="async"></div>
      <div class="wrap"><ol class="stops">{"".join(f"<li><b>{a}</b>{m:,} m</li>" for a, _, m in STOPS)}</ol></div>
    </div>
  </section>'''

html = PAGE.read_text()
new, count = re.subn(r'(<!-- trek: [^>]*-->\n).*?( *<!-- /trek -->)', lambda m: f'{m[1]}  {section}\n{m[2]}', html, flags=re.S)
if count != 1:
    raise SystemExit('No trek markers in public/about/index.html')
PAGE.write_text(new)
ART.write_text(svg + '\n')
print(f'trek: {len(section):,} bytes in the page, {len(svg):,} in trek.svg')
