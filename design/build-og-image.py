"""Builds the 1200x630 link preview image for sanathupadhya.com.
Usage: python3 build-og-image.py OUT_DIR   (writes og-image.svg and og-image.png)
Needs cairosvg and the Hanken Grotesk font installed."""
import sys, os, cairosvg

SEA, DEEP, SKY, PINK, INK, SOFT, LINE = "#0a2540", "#071a2e", "#8fd3ff", "#ff5c8a", "#ffffff", "#b9cde0", "#1f4366"
W, H = 1200, 630

def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u**3*a + 3*u*u*t*b + 3*u*t*t*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3))

# three lanes, same shape as the hero streams, in the right half
X0, X1 = 610, 1200
def lane(y, a):
    s = (X1 - X0) / 560
    xm = X0 + 280 * s
    p = [((X0, y), (X0 + 90*s, y - a), (X0 + 180*s, y + a), (xm, y)),
         ((xm, y), (xm + 100*s, y - a), (xm + 190*s, y - a), (X1, y))]
    d = (f"M{X0:.0f} {y} C {p[0][1][0]:.0f} {y-a}, {p[0][2][0]:.0f} {y+a}, {xm:.0f} {y} "
         f"S {X1-90*s:.0f} {y-a}, {X1} {y}")
    return d, p

lanes = [(150, 50), (270, 50), (390, 50)]
paths, dots = [], []
for i, (y, a) in enumerate(lanes):
    d, segs = lane(y, a)
    paths.append(d)
    for k, t in enumerate([0.16 + i*0.1, 0.56 + i*0.04, 0.9 - i*0.06]):
        seg = segs[0] if t < 0.5 else segs[1]
        x, yy = bez(*seg, (t % 0.5) * 2)
        dots.append((x, yy, 9 if k == 0 else 6, PINK if k == 0 else INK))

mark = (f'<g transform="translate(80 70) scale(0.875)">'
        f'<rect width="64" height="64" rx="14" fill="{DEEP}"/>'
        f'<g fill="none" stroke="{SKY}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">'
        '<path d="M14 22 5 32l9 10"/><path d="M50 22l9 10-9 10"/><path d="M45 18 38 46"/></g>'
        f'<path d="M33 23.5C31.5 20 21 19.5 21 26s12 5 12 11.5-10.5 6.5-12.5 3" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round"/></g>')

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<rect width="{W}" height="{H}" fill="{SEA}"/>
<g fill="none" stroke-linecap="round">
{''.join(f'<path d="{d}" stroke="{LINE}" stroke-width="30"/>' for d in paths)}
{''.join(f'<path d="{d}" stroke="{SKY}" stroke-width="2.5"/>' for d in paths)}
</g>
{''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}"/>' for x, y, r, c in dots)}
{mark}
<text x="148" y="111" font-family="Hanken Grotesk" font-weight="600" font-size="26" fill="{SKY}">sanathupadhya.com</text>
<text font-family="Hanken Grotesk" font-weight="300" font-size="118" fill="{INK}" letter-spacing="-2">
  <tspan x="72" y="262">Sanath</tspan><tspan x="72" y="382">Upadhya</tspan></text>
<text font-family="Hanken Grotesk" font-size="30" fill="{SOFT}">
  <tspan x="78" y="452">Software engineer in New York. I build</tspan>
  <tspan x="78" y="494" fill="{INK}">backend systems that move data in real time.</tspan></text>
<rect x="0" y="548" width="{W}" height="82" fill="{PINK}"/>
<text x="78" y="599" font-family="Hanken Grotesk" font-weight="600" font-size="27" fill="{DEEP}">Apps: Texas Hold'em Poker  ·  Churn of Ages</text>
<g transform="translate(1098 589)"><circle r="20" fill="none" stroke="{DEEP}" stroke-width="2.5"/><circle r="8" fill="{DEEP}"/></g>
</svg>'''

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
open(os.path.join(out, "og-image.svg"), "w").write(svg)
cairosvg.svg2png(bytestring=svg.encode(), write_to=os.path.join(out, "og-image.png"), output_width=W, output_height=H)
print("wrote", out)
