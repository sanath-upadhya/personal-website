#!/usr/bin/env python3
"""Draws the Kannada and Hindi greetings at the top of the home page as SVG outlines, so the page
needs no Kannada or Devanagari font, and writes them into public/index.html between the "hello"
markers' <svg data-word> tags.

    pip install uharfbuzz fonttools brotli
    python3 design/build-hello.py NotoSansKannada-Medium.woff2 NotoSansDevanagari-Medium.woff2

The fonts are Noto Sans (SIL Open Font License); any format fontTools reads works.
"""
import io
import re
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

PAGE = Path(__file__).resolve().parent.parent / "public" / "index.html"
WORDS = {"kannada": "ನಮಸ್ಕಾರ", "hindi": "नमस्ते"}
TOP, BOTTOM = -1000, 450  # room for the signs above and below the letters, in font units


def outline(word, font_path):
    font = TTFont(font_path)
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    buf = hb.Buffer()
    buf.add_str(word)
    buf.guess_segment_properties()
    hb.shape(hb.Font(hb.Face(data.getvalue())), buf)  # joins the letters the way the script needs
    glyphs = font.getGlyphSet()
    pen, x = SVGPathPen(glyphs, lambda v: str(round(v))), 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        if not info.codepoint:
            sys.exit(f"{font_path} has no letters for {word}")
        glyphs[font.getGlyphName(info.codepoint)].draw(
            TransformPen(pen, (1, 0, 0, -1, x + pos.x_offset, -pos.y_offset)))
        x += pos.x_advance
    return pen.getCommands(), x


page = PAGE.read_text()
for (name, word), font_path in zip(WORDS.items(), sys.argv[1:], strict=True):
    path, width = outline(word, font_path)
    svg = f'<svg data-word="{name}" viewBox="0 {TOP} {width} {BOTTOM - TOP}" aria-hidden="true"><path d="{path}"/></svg>'
    page, n = re.subn(rf'<svg data-word="{name}".*?</svg>', lambda _: svg, page, flags=re.S)
    if n != 1:
        sys.exit(f"no place for {name} in {PAGE}")
PAGE.write_text(page)
