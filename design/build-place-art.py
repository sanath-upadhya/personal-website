#!/usr/bin/env python3
"""Draws the picture for each place in "Where I've been" on the About page.

Run it after changing a drawing:
    python3 design/build-place-art.py
It writes one small SVG per place to public/about/places/, named after the place, such as
new-york.svg. design/build-places.mjs links each dot to its drawing by that name.

Every drawing is 480 by 300, flat shapes only, in the site's own colors plus a few warm ones.
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'public' / 'about' / 'places'

SEA, DEEP, SKY, PINK, WHITE = '#0a2540', '#071a2e', '#8fd3ff', '#ff5c8a', '#ffffff'
LINE, MID, SOFT, GOLD, CREAM = '#1f4366', '#30608c', '#b9cde0', '#ffd27a', '#fff4d6'
DAY, NIGHT, ROSE, PEACH = '#a9dcff', '#0d2f52', '#ff8fae', '#ffc2a8'
GRASS, LEAF, PINE, MINT = '#57ab8d', '#3f8f7a', '#2f7566', '#8fcfae'
STONE, SHADE, SLATE, BARK = '#f4efe6', '#d3cdc4', '#5b6f86', '#6d4a3a'
BRICK, SAND, CLAY = '#c4694f', '#f0cf9f', '#d9a07c'

PLACES = {}


def place(slug):
    """Registers a function that returns the shapes of one drawing, back to front."""
    def add(draw):
        PLACES[slug] = draw
        return draw
    return add


# ---- shapes ----

def rect(x, y, w, h, fill, extra=''):
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}"{extra}/>'


def path(d, fill, extra=''):
    return f'<path d="{d}" fill="{fill}"{extra}/>'


def line(d, color, width, extra=''):
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width:g}"{extra}/>'


def dot(x, y, r, fill, extra=''):
    return f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" fill="{fill}"{extra}/>'


def oval(x, y, rx, ry, fill, extra=''):
    return f'<ellipse cx="{x:g}" cy="{y:g}" rx="{rx:g}" ry="{ry:g}" fill="{fill}"{extra}/>'


def words(text, x, y, size, width, fill):
    """Text squeezed to a set width, so it looks the same in any font."""
    return (f'<text x="{x:g}" y="{y:g}" text-anchor="middle" font-family="Hanken Grotesk,Arial,sans-serif" '
            f'font-size="{size:g}" font-weight="700" textLength="{width:g}" fill="{fill}">{text}</text>')


def turn(shapes, degrees, x, y):
    return f'<g transform="rotate({degrees:g} {x:g} {y:g})">{"".join(shapes)}</g>'


def move(shapes, x, y, scale=1):
    return f'<g transform="translate({x:g} {y:g}) scale({scale:g})">{"".join(shapes)}</g>'


def flip(shapes):
    """The same shapes mirrored left to right."""
    return f'<g transform="matrix(-1 0 0 1 480 0)">{"".join(shapes)}</g>'


# ---- things that turn up in many drawings ----

def sky(color, low=None, at=120):
    return [rect(0, 0, 480, 300, color)] + ([rect(0, at, 480, 300 - at, low)] if low else [])


def cloud(x, y, s=1, fill=WHITE):
    return path(f'M{x - 34 * s:g} {y:g}a{12 * s:g} {12 * s:g} 0 0 1 {14 * s:g} {-12 * s:g}'
                f'a{17 * s:g} {17 * s:g} 0 0 1 {32 * s:g} {-2 * s:g}a{11 * s:g} {11 * s:g} 0 0 1 {16 * s:g} {14 * s:g}Z', fill)


def stars(*spots):
    return [dot(x, y, 1.8, WHITE) for x, y in spots]


def birds(*spots, color=WHITE):
    return [line(f'M{x - 7} {y - 3}q4-3 7 2q3-5 7-2', color, 2) for x, y in spots]


def hill(points, fill, base=300):
    """A smooth ridge through the points, filled down to the base."""
    d = f'M{points[0][0]} {points[0][1]}'
    for (a, b), (c, e) in zip(points, points[1:]):
        d += f'C{(a + c) / 2:g} {b} {(a + c) / 2:g} {e} {c} {e}'
    return path(f'{d}V{base}H{points[0][0]}Z', fill)


def peak(x, y, w, base, fill, shade, snow=None, cap=.32):
    """A mountain with one side in shade and, if asked, snow on top."""
    h = base - y
    out = [path(f'M{x - w / 2:g} {base}L{x} {y}L{x + w / 2:g} {base}Z', fill),
           path(f'M{x} {y}L{x + w / 2:g} {base}H{x + w * .08:g}L{x - w * .05:g} {y + h * .55:g}Z', shade)]
    if snow:
        k = w / 2 * cap
        low = y + h * cap
        out.append(path(f'M{x} {y}L{x + k:g} {low:g}L{x + k * .5:g} {low - h * .06:g}L{x + k * .15:g} {low + h * .07:g}'
                        f'L{x - k * .3:g} {low - h * .05:g}L{x - k * .6:g} {low + h * .05:g}L{x - k:g} {low:g}Z', snow))
    return out


def tree(x, y, s=1, fill=PINE, blooms=None):
    """A round tree whose trunk stands at x, y."""
    out = [rect(x - 3 * s, y - 36 * s, 6 * s, 36 * s, BARK)]
    out += [dot(x, y - 50 * s, 20 * s, fill), dot(x - 13 * s, y - 38 * s, 14 * s, fill), dot(x + 13 * s, y - 38 * s, 14 * s, fill)]
    if blooms:
        out += [dot(x + a * s, y + b * s, 3 * s, blooms) for a, b in ((-6, -58), (9, -48), (-14, -38), (2, -36), (16, -34))]
    return out


def pine(x, y, s=1, fill=PINE):
    return [rect(x - 2.5 * s, y - 8 * s, 5 * s, 8 * s, BARK)] + [
        path(f'M{x - w * s:g} {y - low * s:g}L{x} {y - top * s:g}L{x + w * s:g} {y - low * s:g}Z', fill)
        for w, low, top in ((17, 7, 36), (14, 22, 50), (10, 38, 64))]


def palm(x, y, s=1, fill=PINE, lean=8):
    top = (x + lean * s, y - 74 * s)
    out = [line(f'M{x} {y}Q{x} {y - 40 * s:g} {top[0]:g} {top[1]:g}', BARK, 5 * s)]
    for dx, dy, bend in ((-34, 8, -14), (-26, -14, -16), (0, -26, -12), (26, -14, -16), (34, 8, -14)):
        out.append(path(f'M{top[0]:g} {top[1]:g}Q{top[0] + dx * .5 * s:g} {top[1] + (dy * .5 + bend) * s:g} {top[0] + dx * s:g} {top[1] + dy * s:g}'
                        f'Q{top[0] + dx * .45 * s:g} {top[1] + (dy * .5 - bend * .2) * s:g} {top[0]:g} {top[1]:g}Z', fill))
    return out


def tower(x, w, top, base, fill, rng, lit=.4, lights=(GOLD, GOLD, SKY)):
    """A city block with some windows lit."""
    out = [rect(x, top, w, base - top, fill)]
    for wy in range(int(top + 8), int(base - 8), 11):
        for wx in range(int(x + 5), int(x + w - 6), 9):
            if rng.random() < lit:
                out.append(rect(wx, wy, 4, 5, rng.choice(lights)))
    return out


def water(y, fill, glints, color=WHITE, opacity=.6, seed=1, bottom=300):
    rng = random.Random(seed)
    out = [rect(0, y, 480, bottom - y, fill)]
    for _ in range(glints):
        w = rng.randint(18, 50)
        out.append(rect(rng.randint(0, 480 - w), rng.randint(int(y) + 8, bottom - 8), w, 2.4, color, f' opacity="{opacity}"'))
    return out


def dome(x, y, r, light=STONE, dark=SHADE, tip=GOLD):
    """An onion dome standing on y."""
    return [rect(x - r * .9, y - r * .35, r * 1.8, r * .4, dark),
            path(f'M{x - r * .85:g} {y - r * .3:g}C{x - r * 1.15:g} {y - r * 1.1:g} {x - r * .45:g} {y - r * 1.5:g} {x:g} {y - r * 1.75:g}'
                 f'C{x + r * .45:g} {y - r * 1.5:g} {x + r * 1.15:g} {y - r * 1.1:g} {x + r * .85:g} {y - r * .3:g}Z', light),
            path(f'M{x:g} {y - r * 1.75:g}C{x + r * .45:g} {y - r * 1.5:g} {x + r * 1.15:g} {y - r * 1.1:g} {x + r * .85:g} {y - r * .3:g}'
                 f'H{x + r * .3:g}C{x + r * .6:g} {y - r:g} {x + r * .3:g} {y - r * 1.4:g} {x:g} {y - r * 1.75:g}Z', dark),
            line(f'M{x:g} {y - r * 1.7:g}v{-r * .45:g}', tip, max(2, r * .09))]


def arch(x, base, w, h, fill):
    """A pointed Indian arch, centered on x."""
    k = w / 2
    return path(f'M{x - k:g} {base:g}V{base - h + k:g}Q{x - k:g} {base - h + k * .35:g} {x:g} {base - h:g}'
                f'Q{x + k:g} {base - h + k * .35:g} {x + k:g} {base - h + k:g}V{base:g}Z', fill)


def bow(x, base, w, h, fill):
    """A round-topped opening, centered on x."""
    k = w / 2
    return path(f'M{x - k:g} {base:g}V{base - h + k:g}a{k:g} {k:g} 0 0 1 {w:g} 0V{base:g}Z', fill)


def pavilion(x, y, w, light=STONE, dark=SHADE):
    """A small domed rooftop pavilion (a chhatri) standing on y."""
    h = w * .55
    return [rect(x - w / 2 + i * w * .28, y - h, w * .12, h, light) for i in (0, 1.05, 2.1, 3.1)] + [
        rect(x - w * .6, y - h - w * .1, w * 1.2, w * .12, dark)] + dome(x, y - h - w * .08, w * .42, light, dark)


def gopuram(x, base, w, h, tiers, colors, dark):
    """A stepped South Indian gateway tower."""
    out = []
    step = h / (tiers + 1.6)
    out += [rect(x - w / 2, base - step * 1.4, w, step * 1.4, CLAY), bow(x, base, w * .22, step * 1.15, dark)]
    for i in range(tiers):
        a, b = w * (1 - i * .62 / tiers), w * (1 - (i + 1) * .62 / tiers)
        y = base - step * (1.4 + i)
        out.append(path(f'M{x - a / 2:g} {y:g}L{x - b / 2:g} {y - step:g}H{x + b / 2:g}L{x + a / 2:g} {y:g}Z', colors[i % len(colors)]))
        out.append(rect(x - a / 2 - 2, y - 3, a + 4, 4, CREAM))
        n = max(3, 9 - i)
        for k in range(n):
            if abs(k - (n - 1) / 2) > .6:
                out.append(bow(x + (k - (n - 1) / 2) * b / n, y - step * .16, b / n * .5, step * .6, CREAM if (i + k) % 2 else GOLD))
        out.append(rect(x - b * .06, y - step * .75, b * .12, step * .6, dark))
    top = base - step * (1.4 + tiers)
    b = w * .38
    out += [path(f'M{x - b * .6:g} {top:g}Q{x - b * .6:g} {top - step * .8:g} {x - b * .3:g} {top - step * .8:g}H{x + b * .3:g}Q{x + b * .6:g} {top - step * .8:g} {x + b * .6:g} {top:g}Z', GOLD)]
    out += [line(f'M{x + b * k:g} {top - step * .75:g}v{-step * .45:g}', GOLD, 2.4) for k in (-.32, -.11, .11, .32)]
    return out


def flags(x0, y0, x1, y1, sag, n, colors=('#4aa3df', WHITE, PINK, GRASS, GOLD), size=9):
    """A string of prayer flags."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + sag * 2
    out = [line(f'M{x0} {y0}Q{cx:g} {cy:g} {x1} {y1}', WHITE, 1.2)]
    for i in range(1, n):
        t = i / n
        x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1
        y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1
        out.append(rect(round(x - size / 2, 1), round(y, 1), size, size * 1.15, colors[i % len(colors)]))
    return out


# ---- United States ----

@place('seattle')
def seattle():
    rng = random.Random(2)
    b = sky(ROSE, PEACH, 130) + [cloud(70, 60, .8, '#ffd9cf'), cloud(410, 46, .7, '#ffd9cf')]
    b += peak(330, 62, 330, 236, '#7f8fc0', '#6677aa', WHITE, .42)
    b += [hill([(0, 206), (90, 188), (200, 208), (330, 196), (480, 206)], PINE)]
    for x, w, top in ((8, 30, 158), (42, 26, 120), (72, 34, 142), (232, 28, 150), (264, 34, 112), (302, 26, 138), (332, 34, 164), (370, 28, 146), (402, 36, 172)):
        b += tower(x, w, top, 244, SEA, rng, .35)
    b += [path('M150 244L163 104H177L190 244H181L172 168H168L159 244Z', STONE), path('M170 104H177L190 244H181L172 168H170Z', SHADE),
          rect(158, 176, 24, 5, SHADE), path('M124 88Q170 72 216 88Q196 104 170 104Q144 104 124 88Z', WHITE), path('M136 82Q170 58 204 82Z', PINK),
          path('M124 88Q170 100 216 88Q196 104 170 104Q144 104 124 88Z', SHADE), line('M170 70V28', STONE, 3.4)]
    b += [hill([(0, 238), (120, 232), (240, 240), (360, 232), (480, 240)], LEAF, 256)] + water(250, '#2a6a92', 12)
    b += [path('M296 270H380L370 284H306Z', WHITE), rect(312, 258, 50, 12, WHITE), rect(326, 249, 20, 9, PINE)] + [rect(x, 262, 5, 4, SEA) for x in range(318, 358, 9)]
    return b


@place('san-francisco')
def san_francisco():
    b = sky(DAY, '#cfeaff', 140) + [dot(392, 60, 26, CREAM)]
    b += [hill([(0, 190), (90, 150), (190, 196), (300, 210), (480, 196)], LEAF), hill([(250, 214), (360, 168), (480, 140)], PINE)]
    b += water(222, '#3f8fbe', 14)
    red, dark = '#e2553f', '#b53d2d'
    for x in range(12, 480, 11):
        y = 80 + (130 - x) * .82 if x < 130 else 80 + (x - 350) * .9 if x > 350 else 190 - 110 * ((x - 240) / 110) ** 2
        if y < 198:
            b.append(line(f'M{x} {y:.0f}V200', red, 1))
    b += [line('M0 187L130 80Q240 300 350 80L480 197', red, 4), rect(0, 198, 480, 9, red), rect(0, 207, 480, 3, dark)]
    for x in (130, 350):
        b += [rect(x - 15, 58, 9, 196, red), rect(x + 6, 58, 9, 196, dark)] + [rect(x - 15, y, 30, 9, red) for y in (62, 96, 132, 168, 222)]
        b += [rect(x - 22, 250, 44, 14, SHADE)]
    b += [cloud(60, 222, 1.7), cloud(238, 232, 1.5), cloud(424, 226, 1.8), cloud(330, 214, .9)] + birds((210, 50), (232, 38), (66, 66), color=SLATE)
    b += [path('M218 276H262L254 288H226Z', SEA), path('M238 272V240L258 272Z', WHITE), path('M235 272V246L221 272Z', SHADE)]
    return b


@place('las-vegas')
def las_vegas():
    rng = random.Random(7)
    b = sky('#2b1a55', '#5a2a72', 150) + stars((36, 40), (88, 78), (128, 30), (352, 34), (446, 60), (410, 24), (66, 116))
    b += [hill([(0, 214), (110, 186), (240, 208), (380, 182), (480, 206)], '#3d2160')]
    b += tower(14, 38, 150, 256, '#1c1140', rng, .55, (GOLD, PINK, SKY)) + tower(56, 28, 118, 256, '#24164d', rng, .5, (GOLD, PINK, SKY))
    b += [path('M86 256L128 176L170 256Z', SEA), path('M128 176L170 256H136Z', LINE), line('M128 176V0', SKY, 5, ' opacity=".55"')]
    b += [dot(396, 172, 62, 'none', f' stroke="{PINK}" stroke-width="4"'), dot(396, 172, 5, WHITE)]
    for i in range(12):
        a = math.pi * i / 6
        b += [line(f'M396 172L{396 + 60 * math.cos(a):.1f} {172 + 60 * math.sin(a):.1f}', '#a06bd0', 1.4), dot(396 + 62 * math.cos(a), 172 + 62 * math.sin(a), 5.5, (GOLD, SKY, WHITE)[i % 3])]
    b += [line('M396 172L366 256M396 172L426 256', SOFT, 4)] + tower(444, 36, 140, 256, '#1c1140', rng, .55, (GOLD, PINK, SKY))
    b += [rect(0, 254, 480, 46, '#1a1036')]
    b += [rect(188, 74, 8, 200, SOFT), rect(284, 74, 8, 200, SOFT)]
    b += [path('M240 76Q318 82 346 134Q318 184 240 212Q162 184 134 134Q162 82 240 76Z', GOLD), path('M240 86Q308 92 332 134Q308 176 240 201Q172 176 148 134Q172 92 240 86Z', WHITE)]
    for i in range(24):
        a = math.pi * i / 12
        b.append(dot(240 + 98 * math.cos(a) * (1 - .08 * abs(math.sin(2 * a))), 142 + 62 * math.sin(a), 2.8, PINK if i % 2 else WHITE))
    b += [path('M240 24L247 46L270 46L252 60L259 82L240 68L221 82L228 60L210 46L233 46Z', PINK)]
    b += [dot(x, 104, 10, SKY) for x in (186, 204, 222, 240, 258, 276, 294)] + [words('WELCOME', 240, 108, 12, 116, SEA)]
    b += [words('LAS VEGAS', 240, 148, 29, 162, PINK), words('NEVADA', 240, 172, 14, 74, SEA)]
    return b


@place('salt-lake-city')
def salt_lake_city():
    b = sky(DAY, '#d6eeff', 130) + [cloud(90, 50, .9), cloud(300, 34, .7)]
    for x, y, w in ((60, 96, 230), (196, 66, 250), (330, 84, 240), (450, 58, 240)):
        b += peak(x, y, w, 220, '#7d93bd', '#6279a6', WHITE, .36)
    b += [hill([(0, 204), (120, 192), (260, 208), (380, 194), (480, 204)], '#8a9f6a')]
    gray, dark = '#e9e6df', '#c4c2bd'
    b += [rect(170, 176, 140, 78, gray), rect(170, 170, 140, 7, dark)]
    for x in range(184, 302, 18):
        b += [bow(x + 5, 206, 9, 20, SLATE), bow(x + 5, 242, 9, 22, SLATE)]
    for x, top in ((158, 128), (182, 112), (298, 118), (322, 128)):
        b += [rect(x - 11, top, 22, 254 - top, gray), rect(x + 3, top, 8, 254 - top, dark), path(f'M{x - 11} {top}L{x} {top - 36}L{x + 11} {top}Z', SLATE), line(f'M{x} {top - 34}v-9', GOLD, 2)]
        b += [bow(x - 2, y, 7, 16, SLATE) for y in (top + 30, top + 62)]
    b += [rect(158, 254, 164, 6, dark), rect(0, 258, 480, 42, GRASS)]
    b += [path('M206 258H274L300 300H180Z', '#cfe6f2'), path('M232 258H248L256 300H224Z', '#9ccbe6')]
    for x in (28, 78, 402, 452):
        b += tree(x, 284, .9, LEAF, PINK)
    b += tree(124, 272, .6, PINE) + tree(356, 272, .6, PINE)
    return b


@place('san-antonio')
def san_antonio():
    b = sky('#ffb27a', '#ffd3a1', 130) + [dot(378, 84, 34, CREAM), cloud(96, 52, .9, '#ffe3c4'), cloud(276, 40, .6, '#ffe3c4')]
    wall, dark, deep = '#ecd9b8', '#d0b68e', '#7a5a44'
    b += [hill([(0, 214), (160, 200), (330, 212), (480, 200)], '#c98a5a')]
    b += [rect(16, 176, 112, 74, wall), rect(16, 170, 112, 7, dark), rect(352, 176, 112, 74, wall), rect(352, 170, 112, 7, dark)]
    b += [bow(x, 250, 20, 44, deep) for x in (44, 100, 380, 436)]
    b += [path('M124 250V126H168C170 106 186 108 194 96C200 76 218 66 240 66C262 66 280 76 286 96C294 108 310 106 312 126H356V250Z', wall)]
    b += [line('M124 128H168C170 106 186 108 194 96C200 76 218 66 240 66C262 66 280 76 286 96C294 108 310 106 312 126H356', dark, 6), rect(124, 168, 232, 5, dark)]
    b += [bow(240, 250, 40, 66, deep), bow(240, 250, 28, 58, '#5a3d2e'), rect(236, 192, 3, 58, deep)]
    b += [rect(x, 178, 7, 72, dark) for x in (176, 204, 269, 297)]
    b += [bow(x, 222, 12, 30, deep) for x in (193, 287)] + [rect(x, 138, 18, 22, deep) for x in (178, 231, 284)] + [rect(142, 196, 14, 26, deep), rect(324, 196, 14, 26, deep)]
    b += [rect(0, 248, 480, 52, '#e3b682'), path('M206 248H274L322 300H158Z', '#f6dcb4')]
    for x, s in ((40, 1), (440, 1), (92, .7), (392, .7)):
        b += [oval(x, 280, 9 * s, 26 * s, LEAF), oval(x - 13 * s, 274, 6 * s, 14 * s, LEAF), oval(x + 13 * s, 268, 6 * s, 14 * s, LEAF), dot(x, 280 - 28 * s, 3.4, PINK), dot(x + 13 * s, 268 - 15 * s, 3, PINK)]
    b += [line('M74 170V104', SLATE, 3), rect(76, 105, 14, 24, '#2c4f86'), rect(90, 105, 26, 12, WHITE), rect(90, 117, 26, 12, '#d2413f'), dot(83, 117, 3, WHITE)]
    return b


@place('austin')
def austin():
    b = sky('#6c4b8f', '#ff9a8a', 150) + [rect(0, 110, 480, 44, '#c46a92'), dot(240, 150, 74, '#ffd0a0')]
    wall, dark = '#e8b8a4', '#c98f80'
    b += [rect(36, 196, 408, 54, wall), rect(30, 190, 420, 8, dark)]
    for x in list(range(52, 176, 17)) + list(range(316, 436, 17)):
        b += [rect(x, 204, 7, 14, SLATE), rect(x, 226, 7, 16, SLATE)]
    for x in (62, 418):
        b += [path(f'M{x - 30} 190L{x} 176L{x + 30} 190Z', wall)]
    b += [rect(178, 178, 124, 72, wall), path('M170 180L240 154L310 180Z', dark), path('M190 178L240 160L290 178Z', wall)]
    b += [rect(x, 184, 7, 60, CREAM) for x in range(190, 292, 15)] + [bow(240, 250, 18, 34, SLATE)]
    b += [rect(202, 140, 76, 18, wall), rect(196, 136, 88, 6, dark), rect(208, 106, 64, 32, wall)] + [rect(x, 110, 5, 26, CREAM) for x in range(212, 270, 9)]
    b += [rect(203, 101, 74, 6, dark), path('M208 102Q208 58 240 54Q272 58 272 102Z', wall), path('M240 54Q272 58 272 102H252Q256 66 240 54Z', dark)]
    b += [line('M224 100Q224 68 236 57', dark, 1.6), rect(231, 38, 18, 18, wall), path('M229 40Q240 26 251 40Z', dark), line('M240 32V14', GOLD, 3), dot(240, 14, 3.6, GOLD)]
    b += [rect(0, 248, 480, 52, PINE), path('M214 250H266L306 300H174Z', '#f3cdb8')]
    for x, s in ((22, 1), (92, .8), (152, .6), (328, .6), (388, .8), (458, 1)):
        b += tree(x, 288, s, '#1f5a58')
    rng = random.Random(5)
    for i in range(24):
        x, y = 300 + i * 7 + rng.randint(-10, 10), 96 - i * 3 + rng.randint(-12, 12)
        b.append(path(f'M{x} {y}q-4-5-9-3q3 1 3 4q3-1 6 2q3-3 6-2q0-3 3-4q-5-2-9 3Z', '#2b1a40'))
    return b


@place('dallas')
def dallas():
    rng = random.Random(11)
    b = sky('#ffa98f', '#ffd0a8', 110) + [dot(92, 74, 30, CREAM)]
    for x, w, top in ((176, 34, 84), (214, 26, 62), (244, 38, 92), (286, 30, 52), (320, 36, 80), (360, 28, 104), (392, 40, 90)):
        b += tower(x, w, top, 190, LINE, rng, .3)
    b += [path('M286 52L301 34L316 52Z', LINE), line('M214 62H240', GRASS, 3)]
    b += [rect(141, 78, 6, 112, SEA), rect(134, 84, 3, 106, SEA), rect(151, 84, 3, 106, SEA), dot(144, 66, 18, SEA)]
    b += [dot(144 + r * math.cos(a), 66 + r * math.sin(a), 1.7, GOLD) for r in (7, 13.5) for a in [math.pi * k / 4 + r for k in range(8)]]
    b += [rect(0, 186, 480, 114, '#8fae7c')]
    road, edge, under = '#74829a', '#dfe5ec', '#4e5c73'
    # the wide highway underneath
    b += [path('M150 186H300L480 300H0Z', road)]
    for k in range(1, 9):
        a, z = 150 + 150 * k / 9, 480 * k / 9
        b.append(line(f'M{a:.0f} 186L{z:.0f} 300', GOLD if k in (4, 5) else edge, 1.8, '' if k in (4, 5) else ' stroke-dasharray="9 9"'))
    # the flyovers, stacked, each on its own pillars
    for d, pillars in (('M-10 206Q150 172 300 196T490 178', ((60, 196), (170, 188), (300, 196), (412, 192))),
                       ('M-10 166Q120 214 250 176T490 142', ((54, 188), (134, 194), (262, 174), (380, 154))),
                       ('M-10 130Q90 120 190 148T360 214T490 262', ((44, 128), (150, 138), (256, 172), (344, 210)))):
        b += [rect(x - 5, y, 10, 262 - y, under) + rect(x - 11, y + 6, 22, 6, under) for x, y in pillars]
        b += [line(d, under, 24), line(d, road, 19), line(d, edge, 1.6, ' stroke-dasharray="8 8"')]
    car = lambda x, y, c, s=1: rect(x, y, 16 * s, 7 * s, c, f' rx="{2 * s:g}"') + rect(x + 3 * s, y - 4 * s, 9 * s, 5 * s, c, f' rx="{1.6 * s:g}"')
    b += [car(86, 180, PINK), car(206, 180, WHITE), car(400, 148, GOLD), car(320, 188, SKY), car(94, 124, WHITE), car(200, 144, PINK)]
    b += [car(x, y, c, s) for x, y, c, s in ((92, 272, WHITE, 1.7), (172, 254, SKY, 1.4), (300, 266, GOLD, 1.6), (372, 280, PINK, 1.8), (238, 282, WHITE, 1.8))]
    return b


@place('houston')
def houston():
    b = sky('#081c36') + stars((30, 30), (74, 88), (142, 44), (196, 22), (252, 66), (330, 24), (450, 110), (430, 36), (288, 116), (30, 160), (110, 130), (366, 78))
    b += [dot(104, 82, 44, '#3f9bd6'), path('M72 62Q92 40 116 52Q108 70 92 74Q90 92 76 94Q62 82 72 62ZM112 88Q136 74 146 92Q138 116 118 120Q106 106 112 88Z', GRASS), path('M104 38A44 44 0 0 1 104 126A66 66 0 0 0 104 38Z', '#0a2540', ' opacity=".3"')]
    b += [hill([(0, 236), (110, 222), (250, 238), (380, 220), (480, 232)], '#c9ced8')]
    b += [oval(x, y, r, r * .28, '#a7aebd') for x, y, r in ((60, 262, 34), (190, 284, 26), (420, 280, 40), (344, 248, 18))]
    # rocket
    b += [path('M384 228L372 236V206L384 194ZM420 228L432 236V206L420 194Z', PINK), path('M384 228V112Q386 72 402 56Q418 72 420 112V228Z', WHITE), path('M402 56Q418 72 420 112V228H406V112Q408 78 402 56Z', SHADE)]
    b += [path('M388 92Q392 68 402 56Q412 68 416 92Z', PINK), dot(402, 118, 8, SEA), dot(402, 118, 5, SKY), rect(384, 150, 36, 6, SEA), rect(394, 228, 16, 8, SLATE)]
    # astronaut and flag
    b += [line('M304 250V146', SOFT, 3.4), rect(306, 148, 54, 34, WHITE)] + [rect(306, 148 + i * 9.7, 54, 4.9, '#e2553f') for i in range(4)] + [rect(306, 148, 22, 19, '#2c4f86')] + [dot(310 + i * 5, 152 + j * 5, 1, WHITE) for i in range(4) for j in range(3)]
    b += [rect(196, 154, 64, 62, SOFT, ' rx="12"'), rect(206, 162, 44, 60, WHITE, ' rx="14"'), rect(208, 208, 18, 44, WHITE, ' rx="7"'), rect(231, 208, 18, 44, WHITE, ' rx="7"'), rect(204, 244, 24, 12, SLATE, ' rx="5"'), rect(230, 244, 24, 12, SLATE, ' rx="5"')]
    b += [line('M208 174Q188 188 194 208', WHITE, 14, ' stroke-linecap="round"'), line('M248 174Q276 170 300 158', WHITE, 14, ' stroke-linecap="round"'), dot(303, 157, 7, PINK), dot(194, 211, 7, PINK)]
    b += [dot(228, 134, 29, WHITE), rect(207, 118, 42, 31, SEA, ' rx="15"'), path('M214 134Q214 123 226 122', 'none', f' stroke="{SKY}" stroke-width="4" stroke-linecap="round"'), rect(217, 180, 22, 14, SHADE, ' rx="3"'), dot(223, 187, 2.4, PINK), dot(232, 187, 2.4, GOLD)]
    return b


@place('st-louis')
def st_louis():
    rng = random.Random(3)
    b = sky('#ffb8a0', '#ffd9b8', 130) + [dot(240, 176, 58, CREAM)]
    for x, w, top in ((60, 30, 170), (96, 26, 142), (126, 34, 158), (164, 28, 128), (286, 30, 136), (320, 36, 154), (360, 26, 124), (390, 34, 164)):
        b += tower(x, w, top, 240, LINE, rng, .35)
    b += [rect(206, 206, 68, 34, STONE), rect(202, 202, 76, 5, SHADE), rect(224, 188, 32, 15, STONE), path('M222 189Q222 164 240 160Q258 164 258 189Z', '#6fb3a4'), line('M240 160V150', GOLD, 2.4)] + [rect(x, 211, 5, 27, SHADE) for x in range(212, 270, 10)]
    b += [path('M84 246C116 84 176 24 240 24C304 24 364 84 396 246H376C350 104 300 38 240 38C180 38 130 104 104 246Z', WHITE), path('M240 24C304 24 364 84 396 246H376C350 104 300 38 240 38Z', SOFT)]
    b += [rect(0, 240, 480, 14, LEAF)]
    for x, s in ((20, .7), (56, .6), (424, .6), (460, .7)):
        b += tree(x, 250, s)
    b += water(254, '#3a7ca5', 9)
    b += [path('M150 276H330L322 290H158Z', WHITE), rect(170, 262, 140, 14, WHITE), rect(186, 250, 106, 12, STONE), rect(206, 232, 7, 20, SEA), rect(224, 232, 7, 20, SEA), rect(306, 258, 26, 26, PINK, ' rx="4"')] + [rect(x, 266, 6, 6, SEA) for x in range(178, 300, 13)]
    return b


@place('nashville')
def nashville():
    rng = random.Random(9)
    b = sky('#241b4d', '#4b2a6b', 140) + stars((40, 34), (110, 62), (300, 30), (420, 26), (452, 84), (190, 26))
    for x, w, top in ((8, 32, 150), (44, 28, 118), (76, 34, 138), (348, 30, 128), (440, 34, 146)):
        b += tower(x, w, top, 250, '#17123a', rng, .45, (GOLD, PINK, SKY))
    b += tower(384, 50, 104, 250, '#1d2350', rng, .4) + [path('M384 104V56L396 92H422L434 56V104Z', '#1d2350')]
    b += [rect(0, 246, 480, 54, '#150f30')] + [rect(x, 270, 34, 4, GOLD, ' opacity=".7"') for x in range(14, 480, 70)]
    # neon signs
    b += [rect(20, 176, 86, 34, SEA, f' rx="8" stroke="{SKY}" stroke-width="3"'), words('MUSIC', 63, 199, 18, 62, SKY), rect(364, 182, 96, 34, SEA, f' rx="8" stroke="{PINK}" stroke-width="3"'), words('HONKY TONK', 412, 204, 12, 80, PINK)]
    # guitar
    g = [rect(-9, -168, 18, 130, BARK), rect(-9, -168, 6, 130, '#8a604b'), path('M-15 -206H15L11 -166H-11Z', BARK)]
    g += [dot(s * 18, y, 4.4, GOLD) for s in (-1, 1) for y in (-198, -186, -174)] + [rect(-9, y, 18, 2, SOFT) for y in range(-156, -46, 14)]
    g += [path('M0 -52C34 -58 50 -34 40 -8C34 8 40 14 52 28C72 62 40 98 0 98C-40 98 -72 62 -52 28C-40 14 -34 8 -40 -8C-50 -34 -34 -58 0 -52Z', '#e08a3c')]
    g += [path('M0 -44C28 -50 41 -30 33 -8C27 9 32 17 44 32C60 60 34 89 0 89C-34 89 -60 60 -44 32C-32 17 -27 9 -33 -8C-41 -30 -28 -50 0 -44Z', '#f5b45f'), dot(0, 12, 17, BARK), dot(0, 12, 21, 'none', f' stroke="{CREAM}" stroke-width="2"'), path('M14 14Q38 28 34 58Q18 52 14 14Z', PINK), rect(-22, 56, 44, 8, BARK, ' rx="3"')]
    g += [line(f'M{x} -166V58', CREAM, 1) for x in (-5, -2, 2, 5)]
    b += [turn([move(g, 222, 194, .86)], 24, 222, 194)]
    note = lambda x, y, c, s=1: oval(x, y, 7 * s, 5.4 * s, c, f' transform="rotate(-20 {x} {y})"') + line(f'M{x + 6 * s:g} {y - 2 * s:g}v{-28 * s:g}q3 9 12 11', c, 3 * s)
    b += [note(140, 92, GOLD, 1.1), note(176, 138, PINK, .8), note(334, 90, SKY, 1)]
    return b


@place('birmingham')
def birmingham():
    b = sky('#ffc79a', '#ffe0ba', 120) + [dot(388, 82, 34, CREAM), cloud(110, 52, 1, WHITE), cloud(280, 40, .7, WHITE)]
    b += [hill([(0, 190), (110, 160), (230, 188), (350, 156), (480, 184)], MINT), hill([(0, 214), (150, 196), (320, 214), (480, 198)], GRASS)]
    b += tree(74, 252, 1.7, LEAF) + tree(420, 254, 1.8, LEAF)
    b += [rect(310, 88, 18, 40, BRICK), rect(306, 84, 26, 7, '#9c4d3a')]
    b += [rect(140, 150, 200, 104, WHITE), path('M124 154L240 84L356 154Z', '#4c6b8a'), path('M146 152L240 95L334 152Z', '#5f80a1')] + [line(f'M140 {y}H340', '#e2e8ee', 1.4) for y in range(160, 250, 9)]
    b += [rect(214, 116, 52, 34, WHITE), path('M206 120L240 96L274 120Z', '#4c6b8a'), rect(228, 124, 24, 20, GOLD), line('M240 124V144M228 134H252', WHITE, 2)]
    b += [rect(116, 176, 248, 10, '#4c6b8a')] + [rect(x, 186, 8, 62, WHITE) for x in (124, 176, 206, 266, 296, 348)]
    b += [rect(226, 194, 28, 54, PINK), dot(248, 222, 2, GOLD), rect(230, 198, 20, 14, GOLD)] + [rect(x, 196, 26, 30, GOLD, f' stroke="{SEA}" stroke-width="2.4"') + line(f'M{x + 13} 196v30M{x} 211h26', SEA, 1.8) for x in (143, 311)]
    b += [rect(112, 246, 256, 8, SHADE), rect(206, 254, 68, 7, SHADE), rect(198, 261, 84, 7, STONE)] + [line(f'M{x} 228V246', WHITE, 2.4) for x in list(range(134, 206, 8)) + list(range(276, 348, 8))] + [line('M128 228H206M274 228H352', WHITE, 3)]
    b += [rect(0, 254, 480, 46, LEAF), rect(206, 254, 68, 7, SHADE), rect(198, 261, 84, 7, STONE), path('M204 268H276L306 300H174Z', SAND)]
    for x in list(range(116, 194, 15)) + list(range(292, 372, 15)):
        b += [dot(x, 256, 9, PINE), dot(x - 2, 253, 2.8, PINK), dot(x + 4, 258, 2.6, WHITE)]
    b += [path('M318 92q-6-14 4-22q8-10 0-22', 'none', f' stroke="{WHITE}" stroke-width="6" stroke-linecap="round" opacity=".8"'), path('M322 40q-6-8-1-12q4-2 5 2q3-4 7-1q3 5-6 11q-3 2-5 0Z', PINK)]
    return b


@place('great-smoky-mountains-national-park')
def smokies():
    b = sky('#ffc9b5', '#ffe0cc', 90) + [dot(352, 82, 28, CREAM)]
    for pts, c in (([(0, 116), (90, 92), (190, 124), (300, 96), (400, 122), (480, 104)], '#b8c8e4'), ([(0, 146), (110, 122), (220, 152), (330, 124), (480, 150)], '#94abd2'),
                   ([(0, 160), (80, 172), (190, 148), (310, 180), (410, 154), (480, 170)], '#7190bd'), ([(0, 200), (120, 178), (250, 208), (370, 184), (480, 206)], '#4f74a3')):
        b += [hill(pts, c), hill([(x, y + 22) for x, y in pts], WHITE, 300).replace('/>', ' opacity=".13"/>')]
    b += [hill([(0, 226), (130, 212), (280, 236), (480, 214)], '#2f6170')]
    for x, y, s in ((14, 256, 1.1), (48, 262, .85), (430, 256, 1), (466, 262, 1.25), (396, 260, .75), (84, 264, .65)):
        b += pine(x, y, s, '#1f4a55')
    b += [hill([(0, 256), (160, 246), (320, 258), (480, 246)], '#2f7566')]
    k = '#1f2430'
    b += [oval(238, 226, 48, 30, k), oval(202, 214, 26, 24, k), rect(200, 232, 17, 38, k, ' rx="7"'), rect(224, 238, 16, 32, k, ' rx="7"'), rect(250, 238, 16, 32, k, ' rx="7"'), rect(268, 230, 17, 40, k, ' rx="7"')]
    b += [dot(170, 204, 21, k), dot(159, 185, 7.5, k), dot(181, 184, 7.5, k), oval(154, 211, 13, 9, '#b98b66'), oval(145, 208, 4.4, 3.4, k), dot(163, 199, 2.3, WHITE)]
    b += [line(f'M{x} 278l-3-11M{x} 278l3-12M{x} 278v-13', MINT, 2) for x in range(16, 480, 38)]
    return b


@place('universal-orlando-resort')
def universal():
    b = sky('#5cc0f2', '#a9dcff', 150) + [cloud(76, 60, 1), cloud(398, 48, .9)]
    # rollercoaster
    b += [line('M-10 214C40 214 44 104 88 104C132 104 120 214 170 214', PINK, 6)] + [line(f'M{x} {y}V246', SOFT, 3) for x, y in ((24, 196), (48, 144), (72, 110), (104, 110), (124, 152), (146, 202))]
    b += [turn([rect(56, 112, 13, 9, GOLD, ' rx="2"'), rect(71, 112, 13, 9, GOLD, ' rx="2"'), rect(41, 112, 13, 9, GOLD, ' rx="2"')], -52, 62, 122)]
    # castle on a crag
    c, d = '#8a87a8', '#6c698c'
    b += [path('M344 246Q356 206 380 196H452Q474 206 480 240V246Z', '#7a6a62'), rect(372, 150, 84, 50, c)]
    for x, w, top in ((362, 18, 132), (386, 16, 110), (408, 22, 86), (434, 16, 116), (452, 18, 136)):
        b += [rect(x, top, w, 200 - top, c), rect(x + w * .6, top, w * .4, 200 - top, d), path(f'M{x - 3} {top}L{x + w / 2:g} {top - 32}L{x + w + 3} {top}Z', SEA), rect(x + w / 2 - 2, top + 12, 4, 9, GOLD)]
    # globe
    b += [rect(0, 240, 480, 60, GRASS), oval(240, 262, 116, 20, '#dfeaf2'), oval(240, 259, 104, 15, '#3f9bd6'), path('M206 258L222 206H258L274 258Z', SLATE)]
    b += [dot(240, 146, 78, '#1f78b8'), path('M184 116Q196 84 230 80Q250 86 238 104Q226 112 228 126Q214 132 206 148Q188 140 184 116ZM212 158Q236 152 244 172Q238 198 224 212Q208 192 212 158ZM262 98Q292 90 308 118Q318 146 306 168Q290 168 284 150Q264 150 262 128Q270 112 262 98Z', GRASS), path('M240 68A78 78 0 0 1 240 224A112 112 0 0 0 240 68Z', SEA, ' opacity=".22"')]
    b += [turn([path('M136 146A104 26 0 0 0 344 146L352 146A112 34 0 0 1 128 146Z', GOLD)], -10, 240, 146)]
    b += [line(f'M{x} 262Q{x + k} 226 {x + 2 * k} 262', WHITE, 2.6, ' opacity=".9"') for x, k in ((150, 9), (174, 9), (306, -9), (330, -9), (196, 8), (286, -8))]
    b += palm(28, 292, 1.05, PINE, 8) + palm(452, 294, 1.05, PINE, -8) + palm(108, 280, .7, LEAF, -6) + palm(368, 280, .7, LEAF, 6)
    return b


@place('raleigh')
def raleigh():
    b = sky('#bfe6ff', '#def3ff', 100) + [dot(92, 62, 24, CREAM), cloud(214, 50, .9), cloud(390, 66, .8)]
    b += [hill([(0, 150), (120, 124), (250, 150), (370, 122), (480, 144)], MINT), hill([(0, 166), (90, 156), (210, 172), (340, 154), (480, 168)], GRASS)]
    for i, x in enumerate(range(6, 484, 27)):
        b += tree(x, 188 + (i % 3) * 3, .74 + (i * 7 % 4) * .1, (LEAF, PINE, '#4c9f7e', '#6bb58c')[i % 4])
    b += water(186, '#5fb4dc', 16, seed=4) + [path('M0 186H480V194Q400 200 330 193T170 195T0 192Z', LEAF)]
    b += [path('M0 246Q70 226 130 250Q176 272 160 300H0Z', GRASS), path('M480 232Q400 230 372 262Q356 282 370 300H480Z', GRASS)]
    b += [path('M130 240L262 226V234L138 250Z', CLAY), rect(150, 246, 5, 22, BARK), rect(198, 241, 5, 22, BARK), rect(246, 235, 5, 22, BARK)]
    b += [path('M276 252H360Q350 272 334 272H300Q284 270 276 252Z', PINK), rect(280, 249, 76, 5, WHITE), rect(300, 238, 6, 14, BARK), dot(303, 226, 7, CLAY), path('M296 252Q294 234 303 233Q312 234 312 252Z', SEA), dot(332, 228, 7, CLAY), path('M325 252Q323 236 332 235Q341 236 341 252Z', GOLD), line('M308 240L366 262', BARK, 3), path('M362 258l12 4l-6 6Z', BARK)]
    b += tree(34, 292, 1.5, PINE) + tree(92, 296, 1.05, LEAF) + tree(444, 294, 1.6, PINE)
    for x, y in ((180, 282), (206, 290), (232, 284)):
        b += [oval(x, y, 13, 4, LEAF), dot(x + 2, y - 4, 4, PINK)]
    return b + birds((300, 92), (322, 82), (166, 90), color=SLATE)


@place('washington-dc')
def washington_dc():
    b = sky('#a9dcff', '#ffdfe6', 130) + [cloud(74, 56, .9), cloud(250, 40, .7)]
    b += [path('M96 238L104 58L112 40L120 58L128 238Z', STONE), path('M112 40L120 58L128 238H114Z', SHADE), dot(108, 56, 1.4, PINK)]
    b += [rect(196, 196, 254, 48, STONE), rect(190, 190, 266, 7, SHADE)] + [rect(x, 202, 6, 14, SLATE) for x in list(range(206, 276, 14)) + list(range(376, 446, 14))] + [rect(x, 224, 6, 14, SLATE) for x in list(range(206, 276, 14)) + list(range(376, 446, 14))]
    b += [rect(280, 182, 86, 62, STONE), path('M274 184L323 164L372 184Z', SHADE), path('M288 183L323 169L358 183Z', STONE)] + [rect(x, 188, 6, 50, WHITE) + rect(x + 6, 188, 5, 50, SLATE) for x in range(286, 356, 13)]
    b += [rect(288, 150, 70, 16, STONE), rect(283, 146, 80, 5, SHADE), rect(294, 118, 58, 28, STONE)] + [rect(x, 121, 4, 24, SLATE) for x in range(298, 350, 8)]
    b += [rect(289, 113, 68, 6, SHADE), path('M294 114Q294 72 323 66Q352 72 352 114Z', STONE), path('M323 66Q352 72 352 114H334Q338 80 323 66Z', SHADE), rect(316, 50, 14, 17, STONE), path('M314 52Q323 40 332 52Z', SHADE), rect(321, 30, 4, 13, SLATE), dot(323, 29, 3, SLATE)]
    b += [rect(0, 240, 480, 60, GRASS)] + [path('M70 252H420L460 300H20Z', '#8cc9ea'), path('M104 252H120L118 300H98Z', STONE, ' opacity=".6"'), path('M296 252H350L356 286H290Z', STONE, ' opacity=".4"')]
    for x, y, s in ((16, 262, 1.3), (62, 256, .8), (168, 250, .7), (462, 264, 1.4), (420, 254, .8)):
        b += [rect(x - 3 * s, y - 36 * s, 6 * s, 36 * s, BARK)] + [dot(x + a * s, y + d * s, r * s, c) for a, d, r, c in ((0, -50, 20, '#ffb3c8'), (-15, -38, 15, '#ffb3c8'), (15, -38, 15, '#ff9ab6'), (-4, -56, 8, '#ffd3df'), (8, -40, 7, '#ffd3df'))]
    return b


@place('philadelphia')
def philadelphia():
    b = sky('#a9dcff', '#d8efff', 130) + [cloud(66, 60, .9), cloud(420, 48, .9)]
    b += [rect(56, 164, 368, 80, BRICK), rect(50, 156, 380, 9, WHITE), path('M62 156L92 132H388L418 156Z', '#6a7d8f')]
    b += [rect(x, y, 14, 21, WHITE) + rect(x + 2, y + 2, 10, 17, SLATE) for x in (72, 102, 132, 162, 304, 334, 364, 394) for y in (174, 208)]
    b += [rect(204, 82, 72, 82, BRICK), rect(198, 78, 84, 7, WHITE), dot(240, 106, 14, WHITE), dot(240, 106, 11, CREAM), line('M240 98V106L246 110', SEA, 2)]
    b += [rect(214, 54, 52, 25, WHITE), bow(228, 78, 10, 18, SLATE), bow(252, 78, 10, 18, SLATE), rect(222, 36, 36, 19, WHITE), bow(240, 54, 12, 15, SLATE), path('M222 37Q226 22 240 20Q254 22 258 37Z', WHITE), path('M236 22L240 2L244 22Z', GOLD)]
    b += [rect(0, 240, 480, 60, GRASS), path('M160 244H320L372 300H108Z', '#e0b08d')]
    for x, s in ((22, 1.2), (458, 1.2), (72, .7), (408, .7)):
        b += tree(x, 280, s, LEAF)
    # the bell
    m, d = '#a8703f', '#83532d'
    b += [rect(148, 158, 10, 128, BARK), rect(322, 158, 10, 128, BARK), path('M136 142Q240 118 344 142V164Q240 146 136 164Z', '#8a604b')]
    b += [rect(228, 148, 24, 24, SLATE), dot(240, 272, 9, SLATE)]
    b += [path('M240 168C268 168 276 180 278 200C280 226 286 240 304 254V264H176V254C194 240 200 226 202 200C204 180 212 168 240 168Z', m), path('M240 168C268 168 276 180 278 200C280 226 286 240 304 254V264H254C262 236 262 190 240 168Z', d)]
    b += [rect(172, 256, 136, 10, '#c08a55', ' rx="5"'), line('M204 192H277M201 212H279M192 238H288', '#d9a873', 2), line('M246 256L242 242L249 232L244 218L248 206', DEEP, 4)]
    return b


@place('new-york')
def new_york():
    rng = random.Random(4)
    b = sky(NIGHT, '#16456f', 150) + stars((30, 40), (92, 22), (150, 58), (205, 26), (300, 34), (352, 70), (452, 30), (420, 96), (60, 92)) + [dot(398, 58, 24, CREAM)]
    for x, w, h in ((0, 34, 80), (30, 30, 112), (58, 26, 92), (120, 30, 120), (146, 28, 96), (172, 34, 132), (262, 30, 126), (290, 28, 104), (360, 32, 116), (390, 30, 92), (416, 34, 124), (448, 32, 98)):
        b.append(rect(x, 238 - h, w, h, '#2a5f90'))
    for x, w, h in ((8, 28, 62), (40, 24, 84), (130, 30, 76), (160, 26, 100), (264, 28, 88), (292, 24, 66), (356, 28, 86), (384, 30, 64), (414, 26, 92), (440, 34, 70)):
        b += tower(x, w, 240 - h, 240, SEA, rng)
    # One World Trade Center
    b += [path('M70 240V112L78 78H104L112 112V240Z', SEA), path('M91 78L112 240H70Z', '#184a78'), line('M91 78V34', SEA, 3), dot(91, 33, 2.6, PINK)]
    # Empire State Building
    b += tower(196, 64, 148, 240, SEA, rng) + tower(204, 48, 112, 240, SEA, rng) + tower(212, 32, 82, 240, SEA, rng, .5)
    b += [rect(218, 72, 20, 12, SEA), rect(222, 60, 12, 14, PINK), line('M228 62V20', SEA, 4), line('M228 30V14', SOFT, 1.6)]
    # Chrysler Building
    b += tower(316, 38, 128, 240, SEA, rng) + tower(321, 28, 108, 240, SEA, rng, .5)
    b.append(path('M321 108C322 86 330 74 335 40C340 74 348 86 349 108Z', SOFT))
    b += [line(f'M{335 - s} {y}A{s} {s} 0 0 1 {335 + s} {y}', SEA, 2.2) for y, s in ((106, 11), (96, 8.5), (87, 6))]
    # the river and the Brooklyn Bridge
    b += [rect(0, 238, 480, 62, DEEP)]
    for x, y, w, c in ((76, 262, 30, '#184a78'), (212, 258, 34, PINK), (222, 270, 18, GOLD), (326, 262, 24, SOFT), (20, 280, 40, '#184a78'), (400, 284, 50, '#184a78'), (270, 286, 44, '#184a78'), (150, 276, 26, GOLD)):
        b.append(rect(x, y, w, 2.4, c, ' opacity=".7"'))
    for x in range(8, 480, 12):
        y = 176 + (120 - x) * .42 if x < 120 else 176 + (x - 390) * .42 if x > 390 else 236 - 60 * ((x - 255) / 135) ** 2
        b.append(line(f'M{x} {y:.0f}V246', SOFT, .9, ' opacity=".75"'))
    b += [line('M0 226Q60 206 120 176Q255 296 390 176Q430 200 480 214', WHITE, 2.4), rect(0, 244, 480, 7, SOFT), rect(0, 251, 480, 3, LINE)]
    for x in (120, 390):
        b += [path(f'M{x - 19} 290V174H{x + 19}V290Z', CLAY), rect(x - 22, 168, 44, 8, '#efbb98'), rect(x - 22, 284, 44, 16, '#b57f5f')]
        b += [path(f'M{x + o - 6} 244V204Q{x + o - 5} 194 {x + o} 188Q{x + o + 5} 194 {x + o + 6} 204V244Z', NIGHT) for o in (-9, 9)]
    return b


@place('niagara-falls')
def niagara():
    b = sky('#8fd0f5', '#c8e8fb', 90) + [cloud(70, 44, .9), cloud(412, 40, .8)]
    b += [hill([(0, 88), (120, 78), (240, 86), (360, 76), (480, 86)], LEAF, 120), rect(0, 100, 480, 40, '#4aa6cf')]
    for i, c in enumerate(('#ff7d7d', '#ffb36b', '#ffe07a', '#8fd6a0', '#7fb8f0', '#b49be8')):
        b.append(dot(330, 250, 176 - i * 7, 'none', f' stroke="{c}" stroke-width="7" opacity=".75"'))
    b += [path('M0 104H92Q96 150 84 236H0Z', '#7a6a5c'), path('M480 104H396Q388 150 398 236H480Z', '#7a6a5c'), path('M0 104H92L90 118H0ZM480 104H396L397 118H480Z', LEAF)]
    b += [path('M86 110Q240 168 402 110V236H78Z', '#d9f1fc'), path('M86 110Q240 168 402 110V124Q240 184 86 124Z', '#58b3da')]
    for x in range(98, 398, 15):
        y = 124 + 29 * (1 - ((x - 244) / 158) ** 2)
        b.append(line(f'M{x} {y:.0f}V{216 + (x * 7 % 20)}', ('#9fd8f0', WHITE, '#7cc6e6')[x % 3], 4.5, ' stroke-linecap="round"'))
    b += [rect(0, 226, 480, 74, '#2f86ad')] + [cloud(x, y, s, '#f4fbff') for x, y, s in ((90, 240, 1.2), (160, 246, 1.5), (250, 248, 1.8), (336, 246, 1.5), (404, 240, 1.2))]
    b += water(262, '#2f86ad', 10, seed=8)
    b += [path('M180 262H306L292 286H196Z', WHITE), rect(180, 260, 126, 5, SEA), rect(204, 242, 80, 19, WHITE), rect(204, 238, 80, 5, SEA), rect(258, 224, 20, 15, WHITE), rect(262, 228, 12, 6, SEA)] + [dot(x, 249, 4, '#3f7fd0') + dot(x, 243, 2.6, CLAY) for x in range(210, 256, 9)]
    return b


@place('amherst')
def amherst():
    b = sky('#a9dcff', '#dff2ff', 120) + [cloud(80, 52, .9), cloud(396, 62, .9)]
    b += [hill([(0, 190), (120, 168), (260, 190), (380, 166), (480, 186)], '#e8a35c')]
    # the W. E. B. Du Bois Library
    b += [rect(196, 26, 82, 214, BRICK), rect(254, 26, 24, 214, '#a4523c')]
    for y in range(36, 226, 15):
        b += [rect(202, y, 46, 7, '#dfe9f2'), rect(258, y, 15, 7, '#b7c9da')]
    b += [rect(222, 26, 5, 214, BRICK), rect(192, 20, 90, 8, '#e3d2c0'), rect(180, 226, 114, 16, '#e3d2c0')]
    # the Old Chapel
    st, sh = '#cfc3b2', '#a99c8c'
    b += [rect(338, 190, 92, 52, st), path('M330 192L384 156L438 192Z', '#7a4a45'), rect(316, 130, 30, 112, st), rect(336, 130, 10, 112, sh), path('M312 132L331 82L350 132Z', '#7a4a45'), dot(329, 150, 7.5, WHITE), line('M329 145V150L333 152', SEA, 1.6)]
    b += [bow(x, 226, 11, 24, SLATE) for x in (360, 384, 408)] + [bow(329, 240, 13, 26, BARK), bow(329, 188, 8, 18, SLATE)]
    b += [rect(56, 184, 104, 58, BRICK), rect(50, 178, 116, 8, WHITE)] + [rect(x, y, 10, 13, '#dfe9f2') for x in range(66, 152, 18) for y in (194, 216)]
    b += [rect(0, 238, 480, 62, GRASS)]
    for x, y, s, c in ((24, 252, 1.2, '#e2683f'), (172, 246, .7, GOLD), (300, 248, .7, '#e2683f'), (456, 254, 1.3, '#f0a33c'), (112, 250, .75, '#f0a33c')):
        b += tree(x, y, s, c)
    b += [oval(240, 278, 176, 21, '#d7c49a'), oval(240, 277, 168, 17, '#5fb4dc'), rect(206, 262, 42, 28, BRICK, ' opacity=".35"')]
    for x, y, s in ((150, 276, 1), (186, 284, .8), (322, 274, 1)):
        b += [path(f'M{x - 14 * s:g} {y}q{4 * s:g} {10 * s:g} {16 * s:g} {9 * s:g}q{12 * s:g} 0 {12 * s:g} {-11 * s:g}q{-10 * s:g} {5 * s:g} {-28 * s:g} {2 * s:g}Z', WHITE), dot(x + 13 * s, y - 8 * s, 5 * s, PINE), path(f'M{x + 17 * s:g} {y - 9 * s:g}l{7 * s:g} {2 * s:g}l{-7 * s:g} {2 * s:g}Z', GOLD)]
    return b


@place('boston')
def boston():
    rng = random.Random(6)
    b = sky('#ffc3a6', '#ffe1c8', 130) + [dot(404, 78, 28, CREAM)]
    for x, w, top in ((4, 30, 150), (36, 28, 118), (66, 34, 136), (212, 30, 96), (246, 34, 120), (284, 26, 78), (314, 34, 128), (404, 28, 138), (436, 34, 156)):
        b += tower(x, w, top, 226, MID, rng, .3)
    b += water(222, '#2c6f9b', 14)
    # the Zakim Bridge
    for tx in (142, 346):
        for i in range(1, 9):
            b += [line(f'M{tx} {60 + i * 5}L{tx - i * 13} 206M{tx} {60 + i * 5}L{tx + i * 12} 206', WHITE, 1.3)]
        b += [path(f'M{tx - 5} 100V44L{tx} 26L{tx + 5} 44V100L{tx + 22} 206V236H{tx + 13}V208L{tx} 128L{tx - 13} 208V236H{tx - 22}V206Z', STONE), path(f'M{tx} 26L{tx + 5} 44V100L{tx + 22} 206V236H{tx + 13}V208L{tx} 128Z', SHADE)]
    b += [rect(0, 204, 480, 9, '#8898ad'), rect(0, 213, 480, 4, SLATE)]
    for x, y, s, c in ((82, 280, 1.1, WHITE), (238, 268, .85, PINK), (416, 284, 1.2, WHITE)):
        b += [path(f'M{x - 26 * s:g} {y - 8 * s:g}H{x + 26 * s:g}L{x + 18 * s:g} {y}H{x - 18 * s:g}Z', SEA), path(f'M{x + 2 * s:g} {y - 11 * s:g}V{y - 60 * s:g}L{x + 25 * s:g} {y - 11 * s:g}Z', c), path(f'M{x - 2 * s:g} {y - 11 * s:g}V{y - 50 * s:g}L{x - 19 * s:g} {y - 11 * s:g}Z', CREAM)]
    return b


@place('acadia-national-park')
def acadia():
    b = sky('#ff9f8d', '#ffc9a6', 100) + [rect(0, 140, 480, 60, '#ffe0b8'), dot(116, 184, 38, CREAM)]
    b += water(184, '#4d7fae', 0) + [rect(116 - w / 2, y, w, 3, CREAM, ' opacity=".8"') for y, w in ((192, 70), (202, 54), (213, 62), (225, 38), (238, 46))]
    b += [path('M8 188Q40 170 78 188Z', '#5d6f9c'), path('M160 188Q190 176 220 188Z', '#5d6f9c')]
    r, d = '#b98d7c', '#8f6658'
    for x, y, s in ((474, 178, 1.3), (440, 172, 1.1), (404, 178, .95), (274, 182, .7)):
        b += pine(x, y, s, '#1f5a58')
    b += [path('M208 300L226 262L250 254L258 226L286 218L292 190L330 176H480V300Z', r), path('M250 254L258 226L286 218L280 246L300 262L286 300H240ZM330 176L336 206L362 214L356 250L384 268L380 300H420L410 250L430 224L400 200L404 176Z', d)]
    b += [path('M330 178L336 172H480V184H346Z', LEAF)]
    b += [rect(372, 132, 62, 44, WHITE), path('M364 134L403 108L442 134Z', PINK), rect(384, 146, 12, 14, SLATE), rect(410, 146, 12, 14, SLATE)]
    b += [path('M322 178L328 96H358L364 178Z', WHITE), path('M346 96H358L364 178H350Z', SHADE), rect(322, 90, 42, 7, SEA), rect(331, 68, 24, 22, GOLD), line('M339 68V90M347 68V90', SEA, 2), path('M326 69Q343 50 360 69Z', SEA), dot(343, 55, 3, SEA), rect(338, 112, 9, 14, SLATE)]
    b += [path('M331 74L170 48V98L331 84Z', CREAM, ' opacity=".45"')]
    b += [cloud(228, 296, .8), cloud(196, 304, 1)] + birds((206, 128), (228, 116), (62, 90))
    for x, y, s in ((236, 260, .6), (296, 204, .5)):
        b += pine(x, y, s, '#1f5a58')
    return b


# ---- India ----

@place('srinagar')
def srinagar():
    b = sky('#ffc3b0', '#ffe3d2', 90)
    for x, y, w in ((40, 86, 220), (170, 52, 260), (310, 74, 240), (440, 48, 250)):
        b += peak(x, y, w, 186, '#8b97c4', '#6d7aac', WHITE, .4)
    b += [hill([(0, 170), (130, 158), (270, 172), (400, 156), (480, 168)], '#4c7f86')]
    for i, x in enumerate(range(10, 480, 30)):
        b += [oval(x, 170, 6, 22 + i * 5 % 9, (PINE, LEAF)[i % 2])]
    # houseboats
    for x, c in ((34, '#b5764c'), (346, '#a5673f')):
        b += [rect(x, 168, 104, 22, c), path(f'M{x - 6} 168L{x + 6} 156H{x + 98}L{x + 110} 168Z', '#7a4a35')] + [rect(x + 8 + k * 16, 173, 9, 11, CREAM) for k in range(6)] + [path(f'M{x - 10} 188H{x + 114}L{x + 104} 198H{x}Z', '#6d4a3a')]
    b += water(194, '#4a9cc4', 14, seed=3)
    # the shikara
    b += [oval(236, 276, 150, 7, '#2f7ba3')]
    b += [path('M66 236Q110 262 170 264H300Q372 262 420 230Q392 278 300 280H176Q96 280 66 236Z', '#c98a4b'), path('M84 250Q120 266 176 268H300Q362 266 402 246Q372 278 300 280H176Q110 280 84 250Z', '#a3683a')]
    b += [rect(x, 206, 5, 58, '#8a5a38') for x in (156, 204, 256, 304)] + [path('M140 208L166 178H298L326 208Z', PINK), path('M140 208L166 178H232V208Z', '#ff7fa3'), path('M140 206H326V214' + ''.join(f'Q{326 - k * 15.5 - 7.75:g} 224 {326 - (k + 1) * 15.5:g} 214' for k in range(12)) + 'Z', GOLD)]
    b += [rect(168, 240, 126, 22, '#d2413f', ' rx="5"'), rect(174, 230, 32, 16, GOLD, ' rx="4"'), dot(228, 226, 8, CLAY), path('M217 250Q217 234 228 234Q239 234 239 250Z', SEA), dot(256, 227, 8, CLAY), path('M245 250Q245 235 256 235Q267 235 267 250Z', WHITE)]
    b += [dot(372, 214, 7.5, CLAY), path('M362 246Q360 222 372 221Q384 224 383 246Z', SLATE), line('M364 224L408 282', '#6d4a3a', 3.4), path('M404 276q12 2 11 14q-11 0-11-14Z', '#6d4a3a')]
    return b


@place('leh')
def leh():
    b = sky('#3f9be0', '#8cc8f2', 90) + [cloud(330, 40, .8), cloud(120, 34, .6)]
    for x, y, w in ((60, 74, 240), (230, 48, 260), (420, 62, 260)):
        b += peak(x, y, w, 200, '#b08a74', '#8e6b5a', WHITE, .26)
    b += [hill([(0, 204), (110, 176), (250, 140), (360, 150), (480, 200)], '#c9a383'), hill([(200, 210), (300, 176), (400, 188), (480, 220)], '#b58d6e')]
    # Leh Palace
    w, d = '#ead7bd', '#c7ab8a'
    for x, y, ww, h in ((196, 144, 176, 60), (210, 118, 146, 30), (226, 94, 112, 28), (246, 72, 72, 26)):
        b += [path(f'M{x} {y}H{x + ww}L{x + ww + 5} {y + h}H{x - 5}Z', w), rect(x - 2, y - 4, ww + 4, 5, '#8a4b3a'), path(f'M{x + ww * .72:g} {y}H{x + ww}L{x + ww + 5} {y + h}H{x + ww * .72:g}Z', d)]
    b += [rect(x, y, 8, 11, '#6d4a3a') for y, x0, x1 in ((82, 254, 312), (104, 236, 332), (128, 220, 350), (158, 206, 366), (180, 206, 366)) for x in range(x0, x1, 17)]
    b += [rect(268, 132, 24, 14, '#8a4b3a'), rect(272, 136, 16, 10, GOLD)]
    b += [hill([(0, 226), (140, 206), (300, 214), (480, 202)], '#a67f62'), hill([(0, 262), (160, 250), (330, 262), (480, 248)], '#8e6b5a')]
    # white stupas
    for x, y, s in ((74, 262, 1.15), (138, 258, .8), (420, 260, 1)):
        b += [rect(x - 26 * s, y - 14 * s, 52 * s, 16 * s, WHITE), rect(x - 20 * s, y - 24 * s, 40 * s, 11 * s, STONE), path(f'M{x - 15 * s:g} {y - 24 * s:g}Q{x - 20 * s:g} {y - 50 * s:g} {x} {y - 50 * s:g}Q{x + 20 * s:g} {y - 50 * s:g} {x + 15 * s:g} {y - 24 * s:g}Z', WHITE), path(f'M{x - 5 * s:g} {y - 50 * s:g}L{x} {y - 80 * s:g}L{x + 5 * s:g} {y - 50 * s:g}Z', GOLD), dot(x, y - 82 * s, 3 * s, PINK), rect(x - 26 * s, y - 14 * s, 52 * s, 3 * s, '#d2413f')]
    return b + flags(-6, 130, 250, 66, 26, 17) + flags(312, 70, 486, 150, 22, 13)


@place('dehradun')
def dehradun():
    b = sky('#a9dcff', '#e3f4ff', 90) + [cloud(96, 48, .9), cloud(338, 38, .8), dot(420, 54, 22, CREAM)]
    for x, y, w in ((90, 76, 210), (220, 58, 240), (360, 72, 230)):
        b += peak(x, y, w, 160, '#a9bcdc', '#8fa4cb', WHITE, .5)
    b += [hill([(0, 136), (100, 116), (220, 146), (350, 112), (480, 138)], '#7fb7a4'), hill([(0, 176), (120, 150), (250, 178), (370, 144), (480, 166)], GRASS)]
    b += [hill([(0, 204), (100, 206), (240, 190), (380, 214), (480, 188)], LEAF)]
    b += [line('M-10 296C140 300 300 284 330 262C352 244 180 246 176 226C174 208 330 214 330 196C330 184 270 184 250 176', '#e8d9bd', 13, ' stroke-linecap="round"')]
    def cottage(x, y, s, roof):
        return [rect(x, y - 24 * s, 46 * s, 24 * s, WHITE), path(f'M{x - 6 * s:g} {y - 23 * s:g}L{x + 10 * s:g} {y - 43 * s:g}H{x + 36 * s:g}L{x + 52 * s:g} {y - 23 * s:g}Z', roof), rect(x + 34 * s, y - 52 * s, 6 * s, 13 * s, BRICK), rect(x + 6 * s, y - 17 * s, 9 * s, 9 * s, GOLD), rect(x + 30 * s, y - 17 * s, 9 * s, 9 * s, GOLD), rect(x + 18 * s, y - 16 * s, 9 * s, 16 * s, BARK)]
    b += cottage(78, 168, .8, PINK) + cottage(132, 180, .7, '#d2413f') + cottage(356, 164, .85, '#d2413f') + cottage(412, 176, .75, PINK) + cottage(216, 206, .85, '#4c6b8a')
    for x, y, s in ((14, 206, 1), (46, 200, .8), (440, 206, 1), (468, 214, 1.2), (400, 212, .8), (108, 206, .7), (310, 186, .5), (330, 184, .55), (204, 186, .5)):
        b += pine(x, y, s, '#256457')
    b += cottage(66, 258, 1.35, PINK) + cottage(372, 262, 1.4, '#4c6b8a')
    for x, y, s in ((24, 288, 1.7), (152, 270, 1), (350, 284, .9), (462, 292, 1.8), (248, 274, .7)):
        b += pine(x, y, s, '#1f5a50')
    return b


@place('jim-corbett-national-park')
def corbett():
    b = sky('#ffc27d', '#ffe0a8', 110) + [dot(364, 84, 40, CREAM)]
    b += [hill([(0, 150), (130, 124), (270, 152), (400, 122), (480, 144)], '#a8b56a'), hill([(0, 178), (150, 160), (320, 182), (480, 158)], '#7d9a57')]
    for x, y, s in ((36, 222, 1.7), (446, 226, 1.9), (112, 200, 1), (386, 202, 1)):
        b += tree(x, y, s, '#3f7a56')
    b += [hill([(0, 214), (240, 204), (480, 216)], '#c9b255')]
    o, l, k = '#f08a35', WHITE, '#2a1d1a'
    b += [oval(240, 262, 96, 62, o)] + [path(f'M{240 + s * 90} 246Q{240 + s * 66} 250 {240 + s * 58} 262Q{240 + s * 72} 262 {240 + s * 92} 258Z', k) + path(f'M{240 + s * 82} 222Q{240 + s * 62} 232 {240 + s * 56} 244Q{240 + s * 74} 240 {240 + s * 88} 234Z', k) for s in (-1, 1)]
    b += [dot(240 + s * 46, 112, 21, o) + dot(240 + s * 46, 113, 12, l) + dot(240 + s * 46, 114, 7, k) for s in (-1, 1)]
    b += [path('M240 98C292 98 312 134 308 168C304 206 272 226 240 226C208 226 176 206 172 168C168 134 188 98 240 98Z', o)]
    b += [path(f'M{240 + s * 67} 168Q{240 + s * 74} 204 {240 + s * 34} 218Q{240 + s * 30} 190 {240 + s * 67} 168Z', l) + oval(240 + s * 28, 146, 15, 11, l) + dot(240 + s * 27, 151, 7.4, GOLD) + dot(240 + s * 27, 151, 4.2, k) + oval(240 + s * 14, 194, 19, 15, l) for s in (-1, 1)]
    b += [oval(240, 210, 15, 12, l), path('M227 176Q240 170 253 176Q250 188 240 190Q230 188 227 176Z', PINK), line('M240 190V199M240 199Q232 207 224 202M240 199Q248 207 256 202', k, 2.6)]
    b += [path('M236 100H244L242 126H238ZM218 104L226 101L232 124L228 126ZM262 104L254 101L248 124L252 126ZM230 132Q240 138 250 132L240 146Z', k)]
    b += [path(f'M{240 + s * 67} 146L{240 + s * 48} 152L{240 + s * 68} 158ZM{240 + s * 69} 168L{240 + s * 50} 170L{240 + s * 68} 180ZM{240 + s * 62} 126L{240 + s * 46} 136L{240 + s * 66} 138Z', k) for s in (-1, 1)]
    b += [line(f'M{240 + s * 26} 196L{240 + s * 66} 190M{240 + s * 26} 201L{240 + s * 66} 204', WHITE, 1.4) for s in (-1, 1)]
    rng = random.Random(4)
    for x in range(0, 480, 7):
        h = rng.randint(34, 74) if abs(x - 240) > 84 else rng.randint(26, 46)
        b.append(path(f'M{x - 5} 300Q{x} {300 - h * .6:g} {x + rng.randint(-9, 9)} {300 - h}Q{x + 5} {300 - h * .5:g} {x + 6} 300Z', rng.choice(('#d9bd57', '#a8a349', '#7d9a57', '#5d8550'))))
    return b


@place('new-delhi')
def new_delhi():
    b = [rect(0, 0, 480, 300, ROSE), rect(0, 0, 480, 96, PINK), dot(240, 150, 104, PEACH), dot(240, 150, 78, '#ffe3c2')]
    far = '#d94a7c'
    # Qutub Minar
    b.append(path('M70 246L77 92H97L104 246Z', far))
    b += [rect(87 - w / 2, y, w, 5, '#b93566') for y, w in ((206, 42), (172, 36), (142, 32), (118, 28), (96, 24))] + [path('M79 92q8-14 16 0Z', far)]
    b += [line(f'M{x} 242L{87 + (x - 87) * .6:.0f} 124', '#c23c6e', 1.6) for x in (79, 87, 95)]
    # Lotus Temple
    for d in ('M346 246C340 216 352 196 366 186C376 202 380 226 378 246Z', 'M456 246C462 216 450 196 436 186C426 202 422 226 424 246Z', 'M362 246C360 206 374 180 386 170C398 190 402 222 398 246Z',
              'M440 246C442 206 428 180 416 170C404 190 400 222 404 246Z', 'M378 246C376 200 390 168 401 154C412 168 426 200 424 246Z'):
        b.append(path(d, far, f' stroke="{ROSE}" stroke-width="2.5"'))
    # India Gate
    st, sh, dk = '#fff1dc', '#e3bd97', '#a87b63'
    b += [rect(158, 232, 164, 14, sh), rect(166, 118, 148, 116, st), rect(158, 110, 164, 9, sh), rect(162, 103, 156, 7, st)]
    b += [rect(172, 72, 136, 31, st), rect(166, 66, 148, 7, sh), rect(186, 54, 108, 12, st), rect(200, 45, 80, 9, sh), rect(214, 38, 52, 7, st), words('INDIA', 240, 95, 19, 80, dk)]
    b += [bow(240, 234, 72, 110, dk), bow(240, 234, 56, 100, '#ffe3c2'), line('M200 160A40 40 0 0 1 280 160', sh, 4), rect(197, 158, 8, 4, sh), rect(275, 158, 8, 4, sh)]
    for x in (184, 296):
        b += [bow(x, 234, 18, 43, dk), bow(x, 234, 10, 37, sh), dot(x, 146, 9, sh), dot(x, 146, 5, st), rect(x - 10, 172, 20, 3, sh)]
    b += [rect(236, 222, 8, 12, dk), path('M240 208q7 8 0 14q-7-6 0-14Z', PINK)]
    b += [rect(0, 246, 480, 54, '#0f4a52'), path('M204 246H276L340 300H140Z', st), path('M236 246H244L250 300H230Z', sh)]
    for x, s in ((16, 1.2), (52, .8), (134, .7), (344, .7), (430, .8), (466, 1.2)):
        b += tree(x, 264, s * .8, '#0b3a45')
    for x in (118, 362):
        b += [line(f'M{x} 288V214', SEA, 3), rect(x - 6, 206, 12, 10, GOLD), path(f'M{x - 9} 207L{x} 199L{x + 9} 207Z', SEA)]
    return b + birds((130, 52), (148, 40), (352, 48), (372, 60))


@place('mathura')
def mathura():
    b = sky('#2c2a6b', '#6d4f9c', 130) + stars((40, 40), (96, 24), (150, 66), (430, 100), (330, 28), (452, 36), (280, 60)) + [dot(396, 62, 24, CREAM)]
    s, d, k = '#e39a62', '#c27a49', '#5a2f45'
    # riverside temples
    b += [rect(20, 168, 440, 70, s), rect(20, 162, 440, 7, d)] + [arch(x, 238, 26, 54, k) for x in range(46, 450, 43)] + [rect(20, 194 - 14, 440, 3, d)]
    b += pavilion(64, 162, 40, s, d) + pavilion(416, 162, 40, s, d) + pavilion(130, 162, 30, s, d) + pavilion(350, 162, 30, s, d)
    b += [rect(196, 106, 88, 132, s), rect(188, 100, 104, 7, d), arch(240, 238, 48, 92, k), arch(240, 238, 34, 76, GOLD)] + pavilion(206, 100, 24, s, d) + pavilion(274, 100, 24, s, d) + dome(240, 100, 28, s, d)
    b += [rect(10 - i * 5, 238 + i * 6, 460 + i * 10, 6, ('#d8a97f', '#b98660')[i % 2]) for i in range(3)] + water(256, '#33559b', 8, GOLD)
    b += [oval(x, 276 + (x % 3) * 5, 9, 3.5, '#c98a4b') + path(f'M{x} {262 + (x % 3) * 5}q5 6 0 11q-5-5 0-11Z', GOLD) for x in (40, 94, 398, 446)]
    # flute and peacock feather
    f = [rect(-120, -7, 240, 14, '#d99a45', ' rx="7"'), rect(-120, 2, 240, 5, '#b3762c', ' rx="2.5"')] + [oval(x, -1, 4.6, 3.4, '#5a3a1c') for x in (-70, 6, 28, 50, 72, 92)] + [rect(x, -7.5, 6, 15, PINK) for x in (-104, -46, 106)]
    f += [line('M-46 6q-10 18-4 34M-44 6q4 16 14 28', PINK, 3), dot(-50, 42, 4, GOLD), dot(-29, 36, 4, GOLD)]
    feather = [line('M0 40Q-4 0 0 -50', '#2f8f6a', 3)] + [line(f'M0 {y}q{q * 12}-6 {q * 24}-{22}', '#3fae84', 2.6) for y in range(-34, 34, 9) for q in (-1, 1)]
    feather += [oval(0, -62, 27, 33, '#2f9f78'), oval(0, -58, 20, 24, '#e0b13f'), oval(0, -55, 15, 18, '#2ab0c5'), path('M0 -40Q-13 -50 -9 -62Q-4 -66 0 -59Q4 -66 9 -62Q13 -50 0 -40Z', '#1f2f86')]
    b += [turn([move(f, 236, 262, 1)], -9, 236, 262), turn([move(feather, 330, 226, .92)], 28, 330, 226)]
    return b


@place('agra')
def agra():
    b = sky('#ffb7c4', '#ffd9cf', 120) + [dot(240, 128, 92, '#ffe9d2')] + birds((92, 56), (114, 44), (384, 60), color=WHITE)
    w, s, k = WHITE, '#dfe0ea', '#8d95b5'
    b += [hill([(0, 218), (120, 210), (360, 210), (480, 218)], '#7fae96')]
    for x in (62, 418):
        b += [path(f'M{x - 9} 222L{x - 6} 92H{x + 6}L{x + 9} 222Z', w), path(f'M{x + 1} 92H{x + 6}L{x + 9} 222H{x + 2}Z', s)] + [rect(x - 10, y, 20, 4, s) for y in (92, 132, 174)] + pavilion(x, 92, 15, w, s)
    b += [path('M130 222V146L142 134H338L350 146V222Z', w), path('M320 134H338L350 146V222H330Z', s), rect(134, 132, 212, 5, s)]
    b += [arch(x, y, 20, 32, k) for x in (150, 180, 300, 330) for y in (176, 218)] + [rect(200, 118, 80, 104, w), rect(196, 114, 88, 6, s), arch(240, 222, 52, 88, s), arch(240, 222, 40, 72, k), arch(240, 222, 16, 34, SEA)]
    b += [rect(x, 122, 4, 100, s) for x in (202, 274)] + dome(172, 134, 19, w, s) + dome(308, 134, 19, w, s)
    b += [rect(206, 98, 68, 18, w), rect(204, 96, 72, 4, s)] + dome(240, 102, 41, w, s)
    b += [rect(28, 220, 424, 12, w), rect(28, 230, 424, 5, s)]
    b += [rect(0, 235, 480, 65, GRASS), path('M206 235H274L300 300H180Z', '#8fd0ea'), path('M232 235H248L254 300H226Z', w, ' opacity=".55"'), path('M196 235H206L180 300H160ZM274 235H284L320 300H300Z', '#e9c9a8')]
    for i in range(4):
        h = 34 + i * 11
        for q in (-1, 1):
            b += [oval(240 + q * (56 + i * 27), 250 + i * 13 - h / 2 + 8, 5.5 + i * 1.7, h / 2, PINE)]
    return b


@place('jaipur')
def jaipur():
    b = sky('#8fd0f5', '#cdeafb', 140) + [cloud(56, 58, .9), cloud(424, 50, .9)]
    p, d, k, w = '#ef8a72', '#d56c57', '#8f3f3a', '#ffe9dc'
    b += [rect(0, 172, 480, 84, '#e79a80'), rect(0, 166, 480, 7, d)] + [arch(x, 250, 18, 40, k) for x in (18, 48, 78, 402, 432, 462)]
    # Hawa Mahal: five storeys of small bay windows
    rows = ((214, 42, 296, 8), (174, 40, 296, 8), (134, 40, 264, 7), (98, 36, 188, 5), (66, 32, 112, 3))
    for y, h, wd, n in rows:
        x0 = 240 - wd / 2
        b += [rect(x0, y, wd, h, p), rect(x0 - 3, y + h - 4, wd + 6, 4, w)]
        step = wd / n
        for i in range(n):
            x = x0 + step * (i + .5)
            b += [path(f'M{x - 13} {y + h - 6}V{y + 13}L{x - 8} {y + 9}H{x + 8}L{x + 13} {y + 13}V{y + h - 6}Z', d), arch(x, y + h - 8, 11, h * .52, k), rect(x - 12, y + h - 13, 3, 6, w), rect(x + 9, y + h - 13, 3, 6, w),
                  path(f'M{x - 14} {y + 11}Q{x} {y - 9} {x + 14} {y + 11}Z', w), line(f'M{x} {y + 1}v-7', GOLD, 1.8)]
            b += [line(f'M{x - 3} {y + h - 8}v{-h * .3:g}M{x + 3} {y + h - 8}v{-h * .3:g}', p, 1)]
    b += [rect(88, 254, 304, 6, w), rect(0, 256, 480, 44, '#e9c6a0'), rect(0, 256, 480, 5, '#cfa27e')]
    # the street: a camel and a cart
    c = '#c98f56'
    b += [path('M96 282V262Q98 250 112 250Q118 238 126 250Q140 250 142 262L146 262Q152 252 148 238L160 236Q164 242 156 244Q158 262 144 272V282M96 262', c), rect(100, 266, 5, 28, c), rect(110, 266, 5, 28, c), rect(130, 266, 5, 28, c), rect(139, 266, 5, 28, c), path('M108 252Q120 236 132 252L130 264H110Z', PINK), rect(110, 262, 20, 3, GOLD)]
    b += [rect(328, 262, 62, 14, SEA, ' rx="3"'), rect(334, 246, 50, 5, GOLD), rect(337, 250, 3, 14, SEA), rect(378, 250, 3, 14, SEA), dot(342, 280, 9, BARK), dot(342, 280, 4, GOLD), dot(378, 280, 9, BARK), dot(378, 280, 4, GOLD), dot(360, 254, 6, CLAY), path('M351 266Q352 260 360 260Q368 260 369 266Z', PINK)]
    return b


@place('udaipur')
def udaipur():
    b = sky('#ff9f8d', '#ffd2ac', 100) + [dot(370, 106, 34, CREAM)]
    b += [hill([(0, 134), (90, 98), (200, 142), (300, 112), (400, 148), (480, 118)], '#b77c9b'), hill([(0, 166), (130, 140), (260, 172), (380, 150), (480, 164)], '#8d6190')]
    b += [rect(12, 138, 26, 18, STONE), rect(38, 146, 20, 10, STONE)] + pavilion(25, 138, 16, STONE, SHADE)
    b += water(182, '#4f86b8', 14, CREAM, .55, 6)
    w, s, k = WHITE, '#d9d6e2', '#6f6d92'
    b += [rect(82, 160, 316, 34, w), rect(78, 156, 324, 5, s)] + [arch(x, 190, 12, 24, k) for x in range(96, 394, 19)]
    b += [rect(130, 128, 220, 32, w), rect(126, 124, 228, 5, s)] + [arch(x, 154, 11, 22, k) for x in range(144, 344, 17)]
    b += [rect(196, 98, 88, 28, w), rect(192, 94, 96, 5, s)] + [arch(x, 120, 11, 20, k) for x in range(208, 278, 16)]
    b += pavilion(240, 94, 34, w, s) + pavilion(204, 94, 16, w, s) + pavilion(276, 94, 16, w, s) + pavilion(144, 124, 22, w, s) + pavilion(336, 124, 22, w, s) + pavilion(96, 156, 22, w, s) + pavilion(384, 156, 22, w, s)
    for x in (170, 180, 306, 314):
        b += [oval(x, 116, 5, 14, PINE)]
    b += [rect(76, 192, 328, 6, s), path('M84 200H396L380 226H100Z', w, ' opacity=".28"')]
    b += [path('M146 262Q200 276 262 260Q250 284 224 284H180Q156 282 146 262Z', BARK), line('M176 264V240M236 264V240', BARK, 3), path('M164 242Q206 220 248 242Z', PINK), dot(196, 250, 6, CLAY), dot(214, 250, 6, CLAY), path('M188 268Q188 256 196 256Q204 256 204 268ZM206 268Q206 256 214 256Q222 256 222 268Z', SEA)]
    return b + birds((72, 60), (94, 48), (250, 44))


@place('prayagraj')
def prayagraj():
    b = sky('#ffb98f', '#ffe0bb', 90) + [dot(240, 118, 36, CREAM)]
    b += [hill([(0, 126), (110, 118), (240, 128), (360, 116), (480, 126)], '#b59a6e')]
    # the cable-stayed bridge over the Yamuna
    for tx in (316, 424):
        b += [line(f'M{tx} {62 + i * 4}L{tx - i * 10} 124M{tx} {62 + i * 4}L{tx + i * 10} 124', WHITE, 1.1) for i in range(1, 7)] + [path(f'M{tx - 3} 56H{tx + 3}L{tx + 8} 136H{tx + 3}L{tx} 90L{tx - 3} 136H{tx - 8}Z', SLATE)]
    b += [rect(236, 122, 244, 5, SLATE)]
    # the fort
    b += [rect(0, 98, 128, 34, '#c4694f'), rect(20, 82, 24, 50, '#b05a43'), rect(92, 82, 24, 50, '#b05a43')] + [rect(x, 93, 7, 6, '#c4694f') for x in range(0, 126, 12)] + pavilion(32, 82, 20, '#d98a6a', '#b05a43') + pavilion(104, 82, 20, '#d98a6a', '#b05a43')
    # two rivers of different colors meeting
    b += [rect(0, 130, 480, 170, '#d9c79a'), path('M480 130H262Q246 176 262 214Q276 252 236 300H480Z', '#3f8f9a'), path('M262 134Q246 176 262 214Q276 252 236 300', 'none', f' stroke="{WHITE}" stroke-width="3" stroke-dasharray="14 8" opacity=".8"')]
    rng = random.Random(3)
    for _ in range(9):
        b += [rect(rng.randint(4, 200), rng.randint(142, 290), rng.randint(18, 40), 2.4, WHITE, ' opacity=".6"'), rect(rng.randint(280, 440), rng.randint(142, 290), rng.randint(18, 40), 2.4, WHITE, ' opacity=".4"')]
    def boat(x, y, s, c, sail=None):
        out = [path(f'M{x - 40 * s:g} {y - 10 * s:g}Q{x} {y + 2 * s:g} {x + 40 * s:g} {y - 10 * s:g}Q{x + 28 * s:g} {y + 10 * s:g} {x} {y + 10 * s:g}Q{x - 28 * s:g} {y + 10 * s:g} {x - 40 * s:g} {y - 10 * s:g}Z', c)]
        for i, h in enumerate((PINK, WHITE, GOLD)):
            px = x + (i - 1) * 15 * s
            out = [dot(px, y - 17 * s, 5 * s, CLAY), path(f'M{px - 7 * s:g} {y}Q{px - 7 * s:g} {y - 12 * s:g} {px} {y - 12 * s:g}Q{px + 7 * s:g} {y - 12 * s:g} {px + 7 * s:g} {y}Z', h)] + out
        return out + ([line(f'M{x + 30 * s:g} {y - 6 * s:g}V{y - 44 * s:g}', BARK, 2), path(f'M{x + 30 * s:g} {y - 44 * s:g}l{18 * s:g} {6 * s:g}l{-18 * s:g} {7 * s:g}Z', sail)] if sail else [])
    b += boat(120, 178, .8, '#8a5a38', PINK) + boat(382, 184, .85, SEA, GOLD) + boat(214, 236, 1.2, BARK, '#f08a35') + boat(80, 270, 1.1, '#2c4f86') + boat(398, 274, 1.25, '#8a5a38', PINK)
    return b + birds((180, 60), (200, 48), (222, 62), (160, 78), (70, 44)) + [path(f'M{x - 11} {y - 5}q8-5 11 4q3-9 11-4q-7 0-9 7h-4q-2-7-9-7Z', WHITE) for x, y in ((158, 150), (188, 142), (300, 152), (330, 144), (268, 166))]


@place('varanasi')
def varanasi():
    b = sky('#ff9a6b', '#ffcf9a', 90) + [dot(94, 84, 36, CREAM)]
    def shikhara(x, y, w, h, c, d):
        return [path(f'M{x - w / 2:g} {y}Q{x - w / 2:g} {y - h * .62:g} {x - w * .1:g} {y - h:g}H{x + w * .1:g}Q{x + w / 2:g} {y - h * .62:g} {x + w / 2:g} {y}Z', c), path(f'M{x + w * .1:g} {y - h:g}Q{x + w / 2:g} {y - h * .62:g} {x + w / 2:g} {y}H{x + w * .18:g}Q{x + w * .2:g} {y - h * .6:g} {x + w * .02:g} {y - h:g}Z', d), oval(x, y - h - 2, w * .17, 4, d), line(f'M{x} {y - h - 4}v-12', GOLD, 2.6), path(f'M{x} {y - h - 28:g}l13 5l-13 5Z', '#f0622d')]
    for x, w, top, c in ((150, 62, 128, '#e3a06e'), (212, 50, 108, '#d98a5c'), (262, 74, 124, '#efb98a'), (336, 56, 104, '#dc9566'), (392, 88, 120, '#e8ab7a')):
        b += [rect(x, top, w, 190 - top, c), rect(x - 2, top - 5, w + 4, 6, '#b86c46')] + [arch(x + 12 + i * 17, yy, 9, 17, '#7a3f35') for i in range(int((w - 8) // 17)) for yy in range(top + 28, 188, 26)]
    b += shikhara(188, 124, 38, 74, '#d2603f', '#ad482c') + shikhara(300, 118, 46, 76, '#efd7b0', '#d3b083') + shikhara(428, 118, 38, 70, '#d2603f', '#ad482c') + shikhara(364, 104, 26, 44, GOLD, '#d9a03f')
    b += [path(f'M{146 - i * 12} {184 + i * 9}H480V{193 + i * 9}H{146 - i * 12}Z', ('#f2cfa4', '#d3a67c')[i % 2]) for i in range(7)]
    for x, y, c in ((196, 204, '#d2413f'), (270, 210, '#f08a35'), (352, 202, '#d2413f'), (430, 212, '#f08a35')):
        b += [line(f'M{x} {y + 22}V{y - 14}', BARK, 2.4), path(f'M{x - 24} {y - 6}Q{x} {y - 30} {x + 24} {y - 6}Z', c), path(f'M{x - 8} {y - 6}Q{x} {y - 30} {x + 8} {y - 6}Z', GOLD)]
    b += water(246, '#a5627a', 9, GOLD, .7, 2) + [rect(66, 250, 56, 3, CREAM), rect(74, 262, 40, 3, CREAM)]
    b += [path('M20 262Q74 280 140 256Q124 288 92 288H54Q30 286 20 262Z', SEA), dot(62, 252, 6.5, CLAY), path('M53 272Q53 259 62 259Q71 259 71 272Z', WHITE), dot(94, 246, 6.5, CLAY), path('M85 270Q85 253 94 253Q103 253 103 268Z', '#f08a35'), line('M100 252L132 292', BARK, 3)]
    b += [oval(x, y, 11, 4, '#7a3f35') + path(f'M{x} {y - 17}q7 8 0 15q-7-7 0-15Z', GOLD) + dot(x - 6, y - 2, 2.6, PINK) + dot(x + 6, y - 2, 2.6, PINK) for x, y in ((186, 276), (244, 286), (306, 272), (366, 288), (430, 276))]
    return b


@place('kathmandu')
def kathmandu():
    b = sky('#7cc4f2', '#cfeafc', 110) + [cloud(56, 78, .8), cloud(436, 66, .8)]
    for x, y, w in ((60, 104, 200), (424, 96, 220)):
        b += peak(x, y, w, 210, '#a9bcdc', '#8fa4cb', WHITE, .45)
    w, s = WHITE, '#dcdfe8'
    # Boudhanath
    b += [path('M112 222C112 160 164 132 240 132C316 132 368 160 368 222Z', w), path('M268 134C326 140 368 166 368 222H326C330 176 306 150 268 134Z', s)]
    b += [line('M118 200Q240 236 362 200', GOLD, 5), line('M136 172Q240 204 344 172', GOLD, 3.4)]
    b += [rect(196, 98, 88, 40, GOLD), rect(262, 98, 22, 40, '#e0a93f'), rect(190, 92, 100, 8, '#d2413f')]
    b += [path(f'M{x - 15} 114Q{x} 104 {x + 15} 114Q{x} 124 {x - 15} 114Z', w) + dot(x, 114, 5, '#2c4f86') + dot(x, 114, 2.2, DEEP) + line(f'M{x - 17} 107Q{x} 96 {x + 17} 107', SEA, 3) for x in (218, 262)]
    b += [line('M240 118q-7 5 0 9q6 3-1 7', '#d2413f', 2.6)]
    for i in range(9):
        k = 38 - i * 3.6
        b += [rect(240 - k, 86 - i * 6.2, k * 2, 6.4, (GOLD, '#e0a93f')[i % 2])]
    b += [rect(222, 28, 36, 6, '#d2413f'), path('M228 28Q240 8 252 28Z', GOLD), line('M240 18V4', GOLD, 3)]
    b += [rect(84, 220, 312, 16, w), rect(84, 232, 312, 5, s), rect(56, 237, 368, 16, w), rect(56, 249, 368, 5, s), rect(26, 254, 428, 18, w)] + [rect(x, 257, 9, 11, BRICK) for x in range(40, 446, 19)]
    b += [rect(0, 272, 480, 28, '#d9b48f')]
    for a in (((240, 12), (-10, 180)), ((240, 12), (490, 180)), ((240, 12), (96, 232)), ((240, 12), (384, 232))):
        (x0, y0), (x1, y1) = a
        b += flags(x0, y0, x1, y1, 8, 18, size=8)
    for x, c in ((60, '#8f2f3a'), (92, '#8f2f3a'), (402, '#f08a35')):
        b += [dot(x, 262, 6, CLAY), path(f'M{x - 9} 292Q{x - 9} 269 {x} 268Q{x + 9} 269 {x + 9} 292Z', c)]
    return b


@place('everest-base-camp')
def everest():
    b = sky('#1f5fa8', '#5fa6e0', 80) + stars((40, 24), (110, 40), (420, 30))
    b += peak(110, 66, 270, 226, '#8ea6cf', '#6c86b5', WHITE, .5) + peak(402, 74, 270, 226, '#8ea6cf', '#6c86b5', WHITE, .5)
    # Everest itself, dark rock with a plume of blown snow
    b += [path('M256 34Q312 22 372 38Q324 36 300 46Q276 46 256 34Z', WHITE, ' opacity=".8"')]
    b += [path('M96 230L176 128L204 108L252 32L300 104L330 122L396 230Z', '#5a6f9c'), path('M252 32L300 104L330 122L396 230H286L262 150L274 104Z', '#43557f')]
    b += [path('M252 32L228 70L236 84L224 100L240 96L246 118L258 92L268 104L276 68ZM176 128L204 108L214 122L198 140L186 134L160 164ZM300 104L330 122L352 160L330 146L318 152L308 128Z', WHITE), path('M150 226L186 176L206 190L230 158L250 196L280 170L306 206L330 190L350 226Z', '#dfe9f6')]
    b += [hill([(0, 214), (90, 204), (200, 222), (330, 206), (480, 216)], '#dfe9f6'), hill([(0, 240), (120, 228), (270, 244), (400, 230), (480, 238)], WHITE)]
    b += [path(f'M{x} {y}l{12 * s:g}-{20 * s:g}l{12 * s:g} {7 * s:g}l{8 * s:g} {13 * s:g}Z', '#8d98ad') for x, y, s in ((16, 262, 1.3), (196, 252, .8), (316, 250, .9), (436, 266, 1.4), (244, 294, 1))]
    def tent(x, y, s, c, d):
        return [path(f'M{x - 40 * s:g} {y}Q{x - 34 * s:g} {y - 44 * s:g} {x} {y - 46 * s:g}Q{x + 34 * s:g} {y - 44 * s:g} {x + 40 * s:g} {y}Z', c), path(f'M{x} {y - 46 * s:g}Q{x + 34 * s:g} {y - 44 * s:g} {x + 40 * s:g} {y}H{x + 16 * s:g}Q{x + 16 * s:g} {y - 30 * s:g} {x} {y - 46 * s:g}Z', d), path(f'M{x - 18 * s:g} {y}Q{x - 14 * s:g} {y - 28 * s:g} {x - 6 * s:g} {y - 30 * s:g}Q{x + 4 * s:g} {y - 26 * s:g} {x + 6 * s:g} {y}Z', SEA)]
    b += tent(140, 258, .7, GOLD, '#e0a93f') + tent(372, 256, .7, '#f08a35', '#cf6d20') + tent(88, 286, 1.1, '#f08a35', '#cf6d20') + tent(192, 290, .95, GOLD, '#e0a93f') + tent(396, 290, 1.15, GOLD, '#e0a93f')
    b += [path('M262 284L282 244L304 284Z', '#8d98ad'), path('M282 244L304 284H284Z', '#6f7a92'), line('M282 246V206', BARK, 3)]
    return b + flags(282, 208, -8, 206, 24, 24, size=10) + flags(282, 208, 488, 200, 22, 17, size=10)


@place('mumbai')
def mumbai():
    rng = random.Random(8)
    b = sky('#ffa57d', '#ffd4a6', 120) + [dot(92, 118, 40, CREAM)]
    for x, w, top in ((4, 24, 170), (32, 20, 146), (120, 22, 158), (376, 26, 142), (408, 24, 112), (438, 32, 134)):
        b += tower(x, w, top, 236, '#c97f86', rng, .3, (CREAM,))
    s, d, k = '#ecc78d', '#cf9f62', '#6d4433'
    b += [rect(136, 126, 208, 112, s), rect(130, 118, 220, 9, d), rect(136, 146, 208, 4, d)]
    b += [arch(240, 238, 60, 88, d), arch(240, 238, 48, 78, k), arch(240, 238, 34, 62, '#ffd4a6')] + [arch(x, 238, 28, 54, d) + arch(x, 238, 20, 46, k) for x in (170, 310)] + [arch(x, 180 - 4, 11, 17, k) for x in (158, 182, 298, 322)]
    b += [rect(194, 92, 92, 27, s), rect(190, 88, 100, 5, d)] + [arch(x, 116, 9, 18, k) for x in range(206, 280, 14)]
    b += [path('M202 89Q204 60 240 58Q276 60 278 89Z', s), path('M240 58Q276 60 278 89H254Q256 66 240 58Z', d), line('M240 60V46', d, 3)]
    for x in (140, 198, 282, 340):
        t = 88 if x in (198, 282) else 118
        b += [rect(x - 7, t - 26, 14, 150 if t == 118 else 34, s), rect(x + 2, t - 26, 5, 146 if t == 118 else 34, d), rect(x - 10, t - 30, 20, 5, d)] + dome(x, t - 29, 8, s, d, d)
    b += [rect(110, 236, 260, 8, '#b98a62'), rect(98, 243, 284, 9, SHADE)] + water(250, '#4c86ad', 9, CREAM, .6, 5)
    b += [path('M22 262H112L100 284H36Z', WHITE), rect(38, 246, 56, 16, PINK), rect(32, 242, 68, 5, SEA), path('M356 268H462L448 292H372Z', SEA), rect(374, 252, 68, 16, GOLD), rect(366, 247, 84, 5, WHITE)] + [rect(x, 251, 8, 7, SEA) for x in (44, 58, 72)] + [rect(x, 257, 8, 7, SEA) for x in (380, 396, 412, 428)]
    return b + [path(f'M{x - 11} {y - 5}q8-5 11 4q3-9 11-4q-7 0-9 7h-4q-2-7-9-7Z', WHITE) for x, y in ((116, 82), (146, 58), (356, 72), (384, 52), (328, 44))]


@place('hyderabad')
def hyderabad():
    b = sky('#2b2f6e', '#7a5596', 140) + stars((40, 50), (76, 108), (118, 32), (356, 28), (452, 96), (300, 40), (186, 26)) + [dot(406, 60, 24, CREAM), dot(416, 54, 21, '#2b2f6e')]
    s, d, k = '#f2d6a4', '#d3ab6f', '#5a3548'
    b += [rect(0, 196, 480, 60, '#4b3a72')] + [rect(x, y, w, 256 - y, '#3d2f61') for x, y, w in ((0, 176, 52), (58, 190, 50), (372, 184, 46), (424, 170, 56))] + [rect(x, y, 6, 8, GOLD) for x, y in ((12, 190), (30, 190), (12, 210), (70, 204), (90, 204), (386, 198), (402, 214), (438, 186), (458, 186), (438, 208))]
    b += [rect(146, 146, 188, 110, s), rect(140, 138, 200, 9, d), arch(240, 256, 92, 98, d), arch(240, 256, 78, 88, k), arch(240, 256, 56, 66, '#8a6a9c')]
    b += [rect(150, 116, 180, 23, s), rect(146, 112, 188, 5, d)] + [arch(x, 137, 13, 18, k) for x in range(164, 324, 17)] + [rect(166, 94, 148, 19, s)] + [arch(x, 111, 10, 14, k) for x in range(178, 310, 15)] + [dot(240, 162, 8.5, CREAM, f' stroke="{d}" stroke-width="2"'), line('M240 157V162L244 164', SEA, 1.6)]
    for x in (134, 346):
        b += [rect(x - 15, 62, 30, 194, s), rect(x + 4, 62, 11, 194, d)] + [rect(x - 19, y, 38, 6, d) + rect(x - 17, y - 5, 34, 5, s) for y in (62, 100, 146, 196)] + [arch(x - 3, y, 10, 20, k) for y in (92, 134, 184, 236)] + dome(x, 58, 17, s, d)
    for x in (188, 292):
        b += [rect(x - 7, 52, 14, 62, d), rect(x - 10, 70, 20, 4, s)] + dome(x, 53, 9, s, d)
    b += [rect(0, 254, 480, 46, '#33284f'), path('M196 256H284L330 300H150Z', '#54416f')]
    for x, c in ((30, PINK), (92, '#4aa3df'), (386, GOLD), (446, PINK)):
        b += [path(f'M{x - 30} 252L{x - 24} 236H{x + 24}L{x + 30} 252Z', c), path(f'M{x - 10} 252L{x - 8} 236H{x + 8}L{x + 10} 252Z', WHITE), rect(x - 24, 266, 48, 14, BARK), rect(x - 26, 252, 2.6, 28, SOFT), rect(x + 24, 252, 2.6, 28, SOFT)] + [dot(x - 16 + i * 11, 264, 5, (GOLD, PINK, SKY, '#f08a35')[i]) for i in range(4)]
    b += [line('M0 214Q70 246 134 200M346 200Q410 246 480 214', SOFT, 1)] + [dot(x, y, 2.8, GOLD) for x, y in ((22, 222), (46, 227), (70, 228), (94, 222), (116, 212), (364, 212), (388, 223), (412, 228), (436, 227), (460, 221))]
    return b


@place('hampi')
def hampi():
    b = sky('#ffbd80', '#ffe0ae', 100) + [dot(392, 76, 34, CREAM)]
    bo, bd = '#d29a6b', '#b27a4f'
    b += [hill([(0, 178), (80, 132), (170, 176), (300, 150), (400, 120), (480, 160)], '#d8a273')]
    for x, y, rx, ry in ((36, 156, 34, 22), (80, 140, 28, 20), (62, 116, 22, 16), (118, 164, 30, 18), (392, 138, 32, 22), (440, 150, 36, 26), (420, 112, 24, 18), (356, 162, 28, 18)):
        b += [oval(x, y, rx, ry, bo), path(f'M{x} {y + ry}A{rx} {ry} 0 0 0 {x + rx} {y}Q{x + rx * .5:g} {y + ry * .5:g} {x} {y + ry}Z', bd)]
    b += [rect(0, 180, 480, 120, '#e8c08c')]
    # mandapas either side
    for x in (18, 366):
        b += [rect(x, 168, 96, 10, '#c79267'), rect(x + 6, 160, 84, 9, '#b27a4f')] + [rect(x + 6 + i * 21, 178, 9, 48, '#c79267') for i in range(5)] + [rect(x - 4, 226, 104, 9, '#b27a4f')]
    # the stone chariot
    s, d, k = '#c99468', '#a87148', '#74472f'
    b += [rect(136, 252, 216, 10, d), rect(146, 226, 196, 12, s), rect(140, 236, 204, 9, d), rect(152, 218, 184, 9, d)]
    b += [rect(172, 152, 144, 66, s), rect(300, 152, 16, 66, d), rect(214, 164, 60, 54, d), rect(224, 172, 40, 46, k)] + [rect(x, 156, 8, 62, '#dcab80') for x in (176, 194, 280, 298)]
    b += [path('M150 152Q160 134 176 134H312Q328 134 338 152Z', d), rect(160, 128, 168, 8, s), rect(184, 108, 120, 21, s), rect(178, 104, 132, 6, d)] + [arch(x, 128, 11, 16, k) for x in range(196, 300, 16)] + [rect(206, 88, 76, 17, s), rect(200, 84, 88, 5, d), path('M214 85Q216 62 244 60Q272 62 274 85Z', s), path('M244 60Q272 62 274 85H256Q258 68 244 60Z', d), line('M244 62V48', d, 4)]
    for x in (184, 306):
        b += [dot(x, 240, 29, d), dot(x, 240, 25, '#dcab80'), dot(x, 240, 18, s), dot(x, 240, 7, k)] + [line(f'M{x + 8 * math.cos(a):.1f} {240 + 8 * math.sin(a):.1f}L{x + 24 * math.cos(a):.1f} {240 + 24 * math.sin(a):.1f}', d, 2.4) for a in [math.pi * i / 6 for i in range(12)]]
    # the elephant that pulls it
    e, f = '#b98a68', '#98694a'
    b += [oval(104, 226, 30, 23, e), rect(82, 232, 14, 32, e), rect(112, 232, 14, 32, f), dot(74, 214, 18, e), path('M62 210Q48 224 52 250Q55 256 60 250Q58 232 70 226Z', e), path('M80 202Q98 206 92 228Q80 230 76 216Z', f), dot(66, 210, 2.2, k), line('M64 224q-8 4-10 0', WHITE, 3)]
    b += palm(448, 292, .9, LEAF, -8) + palm(420, 286, .65, PINE, 6)
    return b


@place('shivamogga')
def shivamogga():
    b = sky('#9fd2ee', '#d4ecf7', 80) + [cloud(90, 40, 1), cloud(360, 34, 1.1)]
    b += [hill([(0, 86), (100, 72), (230, 84), (360, 68), (480, 82)], '#6fb59a')]
    r, d = '#7b6a5d', '#5f5047'
    b += [path('M0 92Q120 84 240 92T480 90V300H0Z', r)] + [path(f'M{x} 94L{x + 14} 150L{x + 2} 206L{x + 16} 262H{x + 34}L{x + 24} 200L{x + 34} 146L{x + 24} 94Z', d) for x in (14, 92, 196, 268, 352, 424)]
    b += [path('M0 90Q120 80 240 90T480 88V104Q420 112 380 100Q330 114 290 102Q240 112 190 102Q140 114 90 102Q40 112 0 104Z', LEAF)]
    for i, x in enumerate((12, 42, 78, 126, 178, 236, 292, 340, 396, 432, 466)):
        b += tree(x, 100, .5 + i % 3 * .12, (PINE, LEAF)[i % 2])
    # Raja, Rani, Rover and Rocket
    b += [path('M100 98H124L130 250H94Z', WHITE), path('M116 98H124L130 250H118Z', '#cfe8f4')]
    b += [path('M172 98H186L190 134L204 150L196 186L212 206L206 250H172L180 204L166 184L176 150Z', WHITE), path('M182 104L186 134L198 152L190 186L204 208L200 250H190L192 210L180 186L188 152Z', '#cfe8f4')]
    b += [path('M266 98H280L292 140L284 176L302 250H262L268 178L274 140Z', WHITE), path('M276 98L288 140L280 178L294 250H284L272 178L282 140Z', '#cfe8f4')]
    b += [path('M352 98H384L394 250H340Z', WHITE), path('M362 98H368L364 250H354ZM378 98H384L394 250H382Z', '#cfe8f4')]
    b += [cloud(x, y, s, '#eef8fc') for x, y, s in ((112, 256, 1.2), (190, 258, 1.2), (282, 256, 1.3), (366, 258, 1.6), (232, 262, 1))]
    b += water(258, '#4f9bb0', 9, seed=2)
    b += [path('M0 238Q50 236 84 262Q96 284 80 300H0ZM480 236Q430 238 404 264Q392 286 406 300H480Z', PINE)] + tree(26, 276, 1.2, LEAF) + tree(456, 278, 1.3, LEAF)
    b += [path(f'M{x} 290q10-12 24-4q10 2 10 10h-36Z', '#4c4540') for x in (150, 236, 320)]
    return b


@place('udupi')
def udupi():
    b = sky('#8fd0f5', '#d6effc', 120) + [cloud(66, 48, .9), cloud(292, 38, .7)]
    for x, y, s, l in ((18, 250, 1.6, 10), (462, 252, 1.7, -10), (442, 250, 1.2, 14), (50, 246, 1.1, -10)):
        b += palm(x, y, s, PINE, l)
    # the matha: long tiled roofs behind a carved gateway
    b += [rect(70, 186, 200, 66, '#f7ecd8'), path('M54 188L82 156H258L286 188Z', '#c4593f'), path('M92 158L112 134H228L248 158Z', '#b04a33')] + [line(f'M{x} 188L{84 + (x - 56) * .77:.0f} 158', '#a5422d', 1.2) for x in range(66, 284, 14)]
    b += [rect(x, 188, 7, 64, BARK) for x in range(80, 268, 26)] + [rect(74, 244, 192, 8, SHADE), rect(153, 202, 34, 50, GOLD), arch(170, 252, 24, 42, BARK)] + [rect(x, 202, 12, 20, '#7a4a35') for x in (92, 118, 214, 240)]
    b += [rect(154, 114, 32, 21, '#f7ecd8'), path('M144 116L170 92L196 116Z', '#c4593f'), line('M170 94V80', GOLD, 3), path('M170 80l16 6l-16 6Z', '#f08a35')]
    b += [rect(0, 250, 480, 50, '#e8c79c'), rect(0, 250, 480, 5, '#d0a878')]
    # the temple chariot, with its great round top of cloth flags
    cx = 354
    b += [dot(cx, 104, 74, '#d2413f')]
    for i in range(7):
        y = 40 + i * 19
        h = math.sqrt(max(0, 74 ** 2 - (y + 4 - 104) ** 2))
        n = max(3, int(h / 7))
        for j in range(n):
            x = cx - h + (j + .5) * 2 * h / n
            b.append(path(f'M{x - h / n:.1f} {y}h{2 * h / n:.1f}l{-h / n:.1f} 17Z', (WHITE, GOLD, '#f08a35')[(i + j) % 3]))
    b += [dot(cx, 104, 74, 'none', f' stroke="{GOLD}" stroke-width="4"'), path(f'M{cx - 12} 34L{cx} 8L{cx + 12} 34Z', GOLD), line(f'M{cx} 10V2', GOLD, 3)]
    b += [path(f'M{cx - 54} 176H{cx + 54}L{cx + 46} 188H{cx - 46}Z', GOLD)] + [rect(x, 186, 7, 44, '#a5422d') for x in (cx - 42, cx - 18, cx + 11, cx + 35)] + [rect(cx - 10, 194, 20, 36, '#7a3f35'), dot(cx, 206, 6, '#2c4f86'), path(f'M{cx - 8} 228Q{cx - 8} 212 {cx} 212Q{cx + 8} 212 {cx + 8} 228Z', GOLD)]
    b += [path(f'M{cx - 58} 228H{cx + 58}L{cx + 46} 256H{cx - 46}Z', '#8a4b35'), rect(cx - 62, 224, 124, 7, GOLD)] + [arch(x, 252, 13, 17, GOLD) for x in range(cx - 36, cx + 40, 18)]
    b += [dot(x, 268, 21, '#5a3428') + dot(x, 268, 15, '#a5673f') + dot(x, 268, 5, GOLD) for x in (cx - 36, cx + 36)] + [line(f'M{cx - 58} 250Q230 290 60 278', '#f7ecd8', 3)]
    for x, c in ((74, '#f08a35'), (112, WHITE), (152, PINK), (196, WHITE)):
        b += [dot(x, 258, 7, CLAY), path(f'M{x - 9} 294Q{x - 10} 266 {x} 265Q{x + 10} 266 {x + 9} 294Z', c), line(f'M{x + 5} 270L{x + 16} 282', CLAY, 3.4)]
    return b


@place('belur-and-halebidu')
def belur():
    b = sky('#a9dcff', '#ffe6cf', 110) + [cloud(86, 50, .9), cloud(388, 42, .8)]
    b += [hill([(0, 176), (130, 160), (330, 170), (480, 156)], MINT)]
    for x, s in ((26, 1.1), (456, 1.2), (64, .8)):
        b += palm(x, 226, s, LEAF, -8 if x > 200 else 8)
    s, d, k = '#c9a27c', '#a67f5c', '#54392c'
    # Belur's gateway tower in the distance
    b += [move(gopuram(0, 0, 70, 104, 4, ('#d8b48c', '#c79c70'), k), 394, 206)]
    # the star-shaped Hoysala hall on its platform
    for i, (x, w) in enumerate(((52, 268), (66, 240), (80, 212))):
        b += [rect(x, 236 - i * 9, w, 10, (d, s)[i % 2])]
    b += [path('M84 218V146L98 138L112 146L126 136L140 146H232L246 136L260 146L274 138L288 146V218Z', s)]
    b += [path(f'M{x} 142L{x + 12} 136V218H{x}Z', d) for x in (112, 140, 246, 274)]
    b += [rect(82, y, 208, 3, c) for y, c in ((206, d), (197, k), (188, d), (179, k))]
    b += [dot(x, 212, 2.4, k) for x in range(90, 286, 9)] + [path(f'M{x} 195q3-7 7-2q3 3 0 4h-7Z', k) for x in range(88, 284, 11)]
    b += [arch(x, 177, 9, 21, k) + dot(x, 163, 2.4, '#e6c6a2') for x in (91, 104, 120, 132, 253, 266, 281)]
    b += [rect(154, 146, 66, 72, k), path('M148 150Q186 118 226 150L218 154Q186 132 156 154Z', '#e0bd97')]
    for x in (152, 174, 193, 215):
        b += [rect(x - 3, 150, 7, 68, '#d8b48c'), rect(x - 6, 150, 13, 5, '#e6c6a2'), oval(x + .5, 170, 7, 4, '#e6c6a2'), oval(x + .5, 182, 5.6, 3, d), oval(x + .5, 194, 7, 4, '#e6c6a2'), rect(x - 6, 211, 13, 7, d)]
    b += [path('M72 146L88 130H286L302 146Z', d), rect(72, 144, 230, 4, k), rect(96, 122, 182, 9, s)] + [path(f'M{x} 122l5-10l5 10Z', d) for x in range(98, 274, 12)]
    # small shrines with stepped tops by the stairs
    for x in (120, 252):
        b += [rect(x - 15, 212, 30, 34, '#d8b48c'), rect(x - 6, 222, 12, 24, k)] + [rect(x - 17 + i * 4, 206 - i * 7, 34 - i * 8, 7.4, (s, '#e0bd97')[i % 2]) for i in range(4)] + [dot(x, 178, 4, GOLD)]
    b += [rect(164, 218 + i * 6, 46, 6, ('#e0bd97', s)[i % 2]) for i in range(5)]
    b += [rect(0, 246, 480, 54, GRASS), path('M160 246H214L256 300H118Z', '#e8d3b4')]
    # the lamp pillar
    b += [rect(334, 128, 9, 118, d), rect(330, 122, 17, 7, s), rect(326, 236, 25, 10, s), path('M338.500 106q6 8 0 15q-6-7 0-15Z', GOLD)]
    for x in (28, 60, 420, 452):
        b += [oval(x, 268, 20, 12, PINE), dot(x - 6, 264, 3, PINK), dot(x + 6, 266, 3, PINK)]
    return b


@place('bengaluru')
def bengaluru():
    b = sky(DAY) + [dot(396, 62, 26, CREAM), cloud(76, 58), cloud(300, 38, .8), cloud(176, 88, .6)]
    b += [dot(x, y, r, LEAF) for x, y, r in ((10, 196, 34), (52, 204, 28), (430, 204, 30), (470, 194, 36))]
    # Vidhana Soudha
    b += [rect(28, 158, 424, 88, STONE), rect(22, 152, 436, 8, SHADE), rect(28, 200, 424, 5, SHADE)]
    b += [bow(x + 5, y, 10, 25, SLATE) for x in (73, 92, 111, 130, 340, 359, 378, 397) for y in (196, 238)]
    for x in (44, 436):
        b += [rect(x - 20, 140, 40, 106, STONE), rect(x - 24, 134, 48, 8, SHADE), bow(x, 188, 12, 26, SLATE), bow(x, 236, 12, 26, SLATE), rect(x - 15, 122, 30, 12, STONE)] + dome(x, 124, 15)
    b += [rect(156, 134, 168, 112, STONE), rect(148, 126, 184, 9, SHADE), rect(160, 112, 160, 14, STONE)]
    for x in (172, 308):
        b += [rect(x - 10, 100, 20, 12, STONE)] + dome(x, 102, 10)
    b += [rect(204, 92, 72, 20, STONE), rect(198, 88, 84, 6, SHADE)] + [rect(x, 97, 5, 13, SLATE) for x in range(210, 272, 11)] + dome(240, 90, 33)
    b += [rect(231, 21, 18, 4, GOLD), path('M233 21v-8q-1-6 4-7q3-2 6 0q5 1 4 7v8Z', GOLD), rect(166, 146, 148, 92, SLATE)]
    for x in range(166, 315, 21):
        b += [rect(x - 4, 142, 9, 98, WHITE), rect(x - 6, 140, 13, 5, SHADE), rect(x + 3, 146, 2.5, 92, SHADE)]
    b += [rect(158, 134, 164, 8, STONE), rect(0, 246, 480, 54, GRASS), rect(0, 273, 480, 27, LEAF)]
    b += [rect(150 - i * 9, 238 + i * 7, 180 + i * 18, 7, SHADE if i % 2 else WHITE) for i in range(5)]
    for x, s in ((20, 1.1), (84, .85), (398, .85), (462, 1.1)):
        b += tree(x, 288, s, PINE, PINK)
    return b


@place('mysuru')
def mysuru():
    b = sky('#2a1f55', '#5b3570', 130) + stars((36, 44), (90, 26), (150, 50), (330, 30), (404, 48), (452, 24), (440, 96), (24, 104))
    s, d, k, r = '#ffd993', '#e5ab5a', '#7a4138', '#c8485f'
    b += [oval(240, 230, 250, 96, '#a8577a', ' opacity=".45"')]
    b += [rect(40, 166, 400, 78, s), rect(34, 160, 412, 7, d), rect(40, 200, 400, 4, d)] + [arch(x, 198, 15, 28, k) for x in range(56, 432, 21) if abs(x - 240) > 44] + [arch(x, 242, 17, 34, k) for x in range(56, 432, 21) if abs(x - 240) > 44]
    b += [rect(192, 132, 96, 112, s), rect(184, 126, 112, 7, d), arch(240, 244, 50, 74, d), arch(240, 244, 38, 62, k)] + [arch(x, 160, 13, 22, k) for x in (208, 229, 251, 272)]
    for x, t, w in ((56, 124, 32), (424, 124, 32), (132, 118, 32), (348, 118, 32)):
        b += [rect(x - w / 2, t, w, 244 - t, s), rect(x + w * .2, t, w * .3, 244 - t, d), rect(x - w / 2 - 4, t - 4, w + 8, 6, d), arch(x - 2, t + 34, 12, 24, k), arch(x - 2, 198, 12, 26, k), arch(x - 2, 240, 12, 26, k)] + dome(x, t - 2, w * .5, r, '#a2354c')
    b += [rect(214, 78, 52, 48, s), rect(208, 74, 64, 6, d), rect(253, 80, 13, 46, d)] + [arch(x, 122, 11, 30, k) for x in (225, 240, 255)] + dome(240, 76, 26, GOLD, '#e5a93f')
    # the palace is outlined in thousands of bulbs
    for x0, x1, y in ((34, 446, 163), (40, 440, 202), (184, 296, 129), (208, 272, 77), (34, 446, 246)):
        b += [dot(x, y, 1.7, WHITE) for x in range(x0, x1 + 1, 9)]
    b += [dot(x, y, 1.6, WHITE) for x in (40, 72, 116, 148, 332, 364, 408, 440) for y in range(128, 240, 10)]
    b += [rect(0, 246, 480, 54, '#2f2450'), path('M206 248H274L322 300H158Z', '#8a5a6a')] + [rect(x, y, 26, 2.4, GOLD, ' opacity=".5"') for x, y in ((40, 266), (96, 280), (356, 268), (410, 284), (30, 290))]
    for x, q in ((92, 1), (388, .95)):
        b += tree(x, 286, q * .8, '#1f3f55')
    return b


@place('chennai')
def chennai():
    b = sky('#7fd0f0', '#d2f0fb', 130) + [dot(74, 66, 28, CREAM), cloud(170, 44, .8), cloud(420, 54, .8)]
    b += [rect(0, 176, 220, 60, '#3a9fc4')] + [line(f'M{x} {y}q10-6 20 0t20 0', WHITE, 2, ' opacity=".8"') for x, y in ((8, 190), (70, 198), (130, 188), (20, 212))]
    # the red and white lighthouse at Marina beach
    b += [path(f'M{104 - 13 + i * .9:g} {238 - i * 21}H{104 + 13 - i * .9:g}L{104 + 12.1 - i * .9:g} {217 - i * 21}H{104 - 12.1 + i * .9:g}Z', ('#e2553f', WHITE)[i % 2]) for i in range(6)] + [rect(90, 106, 28, 6, SEA), rect(96, 90, 16, 16, GOLD), path('M92 91Q104 76 116 91Z', '#e2553f')]
    b += [path('M0 226Q110 216 220 232H480V300H0Z', '#f2d6a0')]
    b += palm(196, 262, 1.3, PINE, -10) + palm(456, 258, 1.5, PINE, -8) + palm(28, 286, 1.2, LEAF, 10)
    # Kapaleeshwarar temple
    b += [rect(214, 218, 236, 40, '#e2553f')] + [rect(x, 218, 12, 40, CREAM) for x in range(214, 450, 24)] + [rect(210, 212, 244, 7, CREAM)]
    b += gopuram(330, 260, 148, 222, 7, ('#4fb3b0', '#e8788a', '#f0a94f', '#6d9fd8'), '#4a2f45')
    b += [rect(0, 258, 480, 42, '#e8c488')]
    b += [path('M40 274Q90 290 146 270Q136 294 108 294H72Q46 292 40 274Z', '#2c4f86'), path('M52 280Q92 292 138 278', 'none', f' stroke="{GOLD}" stroke-width="3"')]
    for x, c in ((286, PINK), (308, WHITE), (372, GOLD)):
        b += [dot(x, 264, 5.6, CLAY), path(f'M{x - 8} 292Q{x - 8} 270 {x} 269Q{x + 8} 270 {x + 8} 292Z', c)]
    return b


@place('munnar')
def munnar():
    b = sky('#a9dcff', '#e8f6ff', 80) + [dot(388, 58, 26, CREAM), cloud(92, 44, .9)]
    b += [hill([(0, 116), (90, 76), (190, 122), (290, 70), (400, 114), (480, 84)], '#a5c9d6'), hill([(0, 142), (120, 108), (250, 146), (380, 104), (480, 136)], '#7fb7a4')]
    b += [cloud(170, 144, 1.3, '#f4fbff'), cloud(420, 138, 1.2, '#f4fbff'), cloud(34, 150, 1, '#f4fbff')]
    def tea(points, light, dark, rows, gap):
        out = [hill(points, light)]
        for i in range(rows):
            y = 9 + i * gap
            d = f'M{points[0][0]} {points[0][1] + y}'
            for (a, p), (c, e) in zip(points, points[1:]):
                d += f'C{(a + c) / 2:g} {p + y} {(a + c) / 2:g} {e + y} {c} {e + y}'
            out.append(line(d, dark, 3.4, ' stroke-dasharray="13 3" stroke-linecap="round"'))
        return out
    b += tea([(0, 186), (110, 152), (240, 190), (360, 150), (480, 176)], '#7ccf92', '#57b478', 12, 11)
    b += [rect(338, 134, 44, 22, WHITE), path('M330 136L346 118H374L390 136Z', PINK), rect(345, 141, 8, 8, SLATE), rect(367, 141, 8, 8, SLATE), rect(356, 141, 8, 15, BARK)]
    for x, y, s in ((60, 176, .6), (206, 186, .7), (424, 170, .7), (452, 178, .55)):
        b += tree(x, y, s, PINE)
    b += tea([(0, 210), (100, 232), (230, 206), (360, 240), (480, 214)], '#4fb57a', '#379862', 9, 12)
    b += tea([(0, 262), (150, 244), (300, 276), (480, 250)], '#36915f', '#24754a', 5, 12)
    b += [line('M480 208Q400 226 330 220T200 236T96 262', '#e8d3b4', 6)]
    for x, y, c in ((126, 256, PINK), (188, 262, '#f08a35'), (386, 266, '#4aa3df')):
        b += [oval(x + 11, y - 2, 9, 12, '#c98f56'), rect(x + 3, y - 14, 16, 4, '#9c6a3a'), dot(x, y - 18, 6.5, CLAY), path(f'M{x - 8} {y - 18}Q{x} {y - 31} {x + 8} {y - 18}Z', c), path(f'M{x - 9} {y + 18}Q{x - 9} {y - 11} {x} {y - 12}Q{x + 9} {y - 11} {x + 9} {y + 18}Z', c), line(f'M{x - 5} {y - 4}l-11 10', CLAY, 3.4)]
    return b


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for slug, draw in PLACES.items():
        svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">' + ''.join(draw()) + '</svg>\n'
        (OUT / f'{slug}.svg').write_text(svg)
        total += len(svg)
    print(f'{len(PLACES)} drawings written to public/about/places, {total // 1024} KB in all')


if __name__ == '__main__':
    main()
