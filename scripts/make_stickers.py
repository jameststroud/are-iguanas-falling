"""Instagram Story stickers: transparent PNGs people can put on their own photos.

    pip install resvg-py
    python scripts/make_stickers.py

Writes assets/stickers/*.png (committed, so the site never needs this script to run).
The iguana artwork comes from make_og.py, which copies it from the site's cartoon.
"""
from pathlib import Path
import make_og as og

OUT = og.ROOT / "assets" / "stickers"
HANDLE = "@iguanasarefalling"
BLUE, INK = "#2d6fa8", "#13261d"
COLD = og.NIGHT_COLD

# a thick white edge around everything, like a die-cut sticker
OUTLINE = '''<filter id="edge" x="-20%" y="-20%" width="140%" height="140%">
  <feMorphology in="SourceAlpha" operator="dilate" radius="{r}" result="d"/>
  <feFlood flood-color="#ffffff"/><feComposite in2="d" operator="in" result="w"/>
  <feDropShadow in="w" dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity=".28" result="s"/>
  <feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'''


def fallen_iguana(scale):
    """The cartoon iguana flipped belly-up (the site's 'cold' pose), eyes closed."""
    return (f'<g transform="scale({scale}) rotate(180 {og.IG_CX} {og.IG_CY})">'
            f'{og.iguana(COLD, eyes_closed=True)}</g>')


def sticker(headline, size=1080):
    fs = 104 if len(headline) <= 8 else 80
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1080 1080">
<defs>{OUTLINE.format(r=16)}</defs>
<g filter="url(#edge)">
  <rect x="90" y="90" width="900" height="200" rx="60" fill="{BLUE}"/>
  <text x="540" y="{190 + fs * 0.36:.0f}" text-anchor="middle" font-family="Archivo Black" font-size="{fs}" fill="#fff">{headline}</text>
  <g transform="translate(678,520)">{fallen_iguana(2.3)}</g>
  <rect x="150" y="770" width="780" height="130" rx="65" fill="#fff" stroke="{INK}" stroke-width="8"/>
  <text x="540" y="858" text-anchor="middle" font-family="Archivo Black" font-size="62" fill="{INK}">{HANDLE}</text>
  {og.lab_logo(370, 922, 320)}
</g>
</svg>'''


def handle_only(size=1200):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size * 400 // 1200}" viewBox="0 0 1200 400">
<defs>{OUTLINE.format(r=12)}</defs>
<g filter="url(#edge)">
  <rect x="60" y="70" width="1080" height="160" rx="80" fill="{BLUE}"/>
  <g transform="translate(205,165) scale(0.42)">{og.iguana(og.WARM)}</g>
  <text x="700" y="178" text-anchor="middle" font-family="Archivo Black" font-size="74" fill="#fff">{HANDLE}</text>
  {og.lab_logo(450, 262, 280)}
</g>
</svg>'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    og.render(sticker("I SAW ONE FALL!"), OUT / "sticker-fell-en.png")
    og.render(sticker("¡VI UNA CAER!"), OUT / "sticker-fell-es.png")
    og.render(sticker("TIMBER!"), OUT / "sticker-timber.png")
    og.render(handle_only(), OUT / "sticker-handle.png")


if __name__ == "__main__":
    main()
