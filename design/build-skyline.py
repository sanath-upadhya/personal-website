#!/usr/bin/env python3
"""Draws the New York skyline at the bottom of the home page's first section.

Run it after changing the drawing:
    python3 design/build-skyline.py
It writes the SVG between the "skyline" markers in public/index.html. The colors, the sun and
moon, the stars and how many windows are lit come from the script right below those markers,
which works out where the sun is over New York at that moment; clouds, fog, rain and snow come from
public/skyline-weather.js.
"""
import random
import re
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / 'public' / 'index.html'
W, H = 1600, 240
rng = random.Random(12)

# Windows fall into three groups, so they light up a few at a time as it gets dark.
windows = [[], [], []]
back, front, roofs = [], [], []


def block(x, w, top, floor=H, lit=.42):
    """A building in the front row, with some of its windows, down to floor, ready to light up."""
    front.append(f'M{x} {H}V{top}h{w}V{H}z')
    roofs.append(f'M{x + 1} {top}h{w - 2}')
    for wy in range(top + 8, floor - 8, 11):
        for wx in range(x + 5, x + w - 6, 9):
            if rng.random() < lit:
                rng.choice(windows).append(f'M{wx} {wy}h4v5h-4z')


x = -10
while x < W:
    w = rng.randint(26, 46)
    back.append(f'M{x} {H}V{H - rng.randint(56, 118)}h{w}V{H}z')
    x += w + rng.randint(-2, 8)
x = -10
while x < W:
    w = rng.randint(28, 48)
    # the landmarks fill these gaps
    if not any(a - w < x < b for a, b in ((556, 606), (764, 840), (956, 1000))):
        block(x, w, H - rng.randint(32, 84))
    x += w + rng.randint(0, 12)

# One World Trade Center
front.append(f'M556 {H}V96L566 62H596L606 96V{H}zM579.5 62V18h3V62z')
# Empire State Building
for bx, bw, top, floor in ((764, 76, 136, H), (774, 56, 102, 140), (784, 36, 72, 106)):
    block(bx, bw, top, floor)
front.append('M790 72V60h24V72zM800 48V8h4V48z')
# Chrysler Building
block(956, 44, 132)
block(962, 32, 112, 136)
crown = 'M962 112C963 91 972 77 978 38C984 77 993 91 994 112z'
ribs = ''.join(f'M{978 - s} {y}A{s} {s} 0 0 1 {978 + s} {y}' for y, s in ((109, 12), (99, 9), (90, 6)))

stars = ''.join(f'M{rng.randint(10, W - 10)} {rng.randint(14, 104)}h0' for _ in range(60))
clouds = ''.join(f'M{cx} {cy}a13 13 0 0 1 15-13a19 19 0 0 1 35-2a12 12 0 0 1 18 15z' for cx, cy in ((330, 74), (880, 52), (1290, 84)))



def cloud(x, y, s):
    return (f'M{x} {y}a{13 * s:g} {13 * s:g} 0 0 1 {15 * s:g}-{13 * s:g}a{19 * s:g} {19 * s:g} 0 0 1 {35 * s:g}-{2 * s:g}'
            f'a{12 * s:g} {12 * s:g} 0 0 1 {18 * s:g} {15 * s:g}z')


# an overcast sky: two rows of big clouds, the lower one lighter
gray = ''.join(cloud(x, 60, 2.4) for x in range(-40, W, 118))
pale = ''.join(cloud(x, 84 + (x * 5) % 17, 1.7) for x in range(-70, W, 171))
haze = ''.join(f'M0 {y}Q{W // 4} {y - 16} {W // 2} {y}T{W} {y}V{H}H0z' for y in (120, 165, 205))

svg = f'''<svg class="skyline" id="skyline" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The New York skyline">
      <defs><linearGradient id="nysky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2540"/><stop class="mid" offset=".5"/><stop class="low" offset="1"/></linearGradient></defs>
      <path fill="url(#nysky)" d="M0 0h{W}v{H}H0z"/>
      <path class="stars" d="{stars}"/>
      <circle class="sun" r="22"/>
      <g class="moon"><circle r="17"/></g>
      <path class="clouds" d="{clouds}"/>
      <path class="gray" d="{gray}"/><path class="pale" d="{pale}"/>
      <path class="bolt" d="M694 74L672 118H690L678 160L714 106H695L710 74z"/>
      <path class="back" d="{''.join(back)}"/>
      <path class="front" d="{''.join(front)}"/>
      <path class="back" opacity=".5" d="M581 62L606 {H}H556z"/>
      <path class="top" d="M795 60V46h14V60z"/>
      <path class="crown" d="{crown}"/><path class="ribs" d="{ribs}"/>
      {''.join(f'<path class="lit{" cool" if n == 2 else ""}" d="{"".join(g)}"/>' for n, g in enumerate(windows))}
      <path class="snowcaps" d="{''.join(roofs)}M566 62H596"/>
      {''.join(f'<path class="haze" d="{p}z"/>' for p in haze.split('z') if p)}
    </svg>'''

html = PAGE.read_text()
new, count = re.subn(r'(<!-- skyline: [^>]*-->\n).*?( *<!-- /skyline -->)', lambda m: f'{m[1]}    {svg}\n{m[2]}', html, flags=re.S)
if count != 1:
    raise SystemExit('No skyline markers in public/index.html')
PAGE.write_text(new)
print(f'Skyline written to public/index.html, {len(svg) / 1024:.1f} KB')
