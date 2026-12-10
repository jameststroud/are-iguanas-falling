"""Render the social preview images and icons from SVG templates.

    pip install resvg-py
    python scripts/make_og.py

Writes (all committed to the repo, so the site never needs this script to run):
    og-yes.png, og-no.png         1200x630 link-preview cards
    og-image.png                  copy of og-no.png (the hourly job swaps it)
    og-yes-es.png, og-no-es.png,  the same in Spanish, for the Spanish home page (es/index.html)
    og-image-es.png
    favicon.svg                   browser-tab icon
    apple-touch-icon.png          180x180 home-screen icon
    assets/press/og-yes.png, og-no.png   copies for the press kit
    assets/press/logo-1080.png    1080x1080 square logo (iguana plus wordmark)
    assets/press/iguana.png       the cartoon iguana on a transparent background

The iguana artwork below is copied from the cartoon scene in index.html. If you
redraw the iguana there, copy the new paths here too and re-run this script.
"""
import math
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTS = [str(p) for p in (Path(__file__).parent / "fonts").glob("*.ttf")]
URL_TEXT = "areiguanasfallinginflorida.com"

# Colours from index.html: warm (NO) and cold (YES) palettes
WARM = dict(sky1="#ffd27a", sky2="#8fd3ef", ground="#7cb342", ig="#6fb53a", ig2="#3d7a22", belly="#c4df82")
COLD = dict(sky1="#c9e4f5", sky2="#7fa9c9", ground="#a9c3b0", ig="#8fb3a8", ig2="#4d6f6a", belly="#d3e3de")
# Night versions of the link-preview scene, matching the site's cartoon (index.html)
NIGHT_WARM = dict(sky1="#33507a", sky2="#0b1a33", ground="#35553a", ig="#6fb53a", ig2="#3d7a22", belly="#c4df82")
NIGHT_COLD = dict(sky1="#4a6c96", sky2="#0f2340", ground="#6f8c86", ig="#86b8d8", ig2="#3a6a8e", belly="#e2f2fc")
SHADES = ('<path d="M64,-13 L81,-17" stroke="#111" stroke-width="3" stroke-linecap="round"/>'
          '<rect x="79" y="-20" width="41" height="4" rx="2" fill="#111"/>'
          '<path d="M80,-17 H103 V-12 C103,-6 99,-3 93,-3 C86,-3 80,-7 80,-12 Z" fill="#141414"/>'
          '<path d="M106,-17 H119 V-13 C119,-8 117,-5 113,-5 C109,-5 106,-8 106,-13 Z" fill="#141414"/>'
          '<path d="M102,-15 Q104.5,-17 107,-15" stroke="#111" stroke-width="2.5" fill="none"/>')
ZZZ = ('<g font-family="Archivo Black" fill="#e8eefc"><text x="96" y="-38" font-size="15">z</text>'
       '<text x="102" y="-58" font-size="19">z</text><text x="110" y="-82" font-size="24">Z</text></g>')

# Centre of the iguana's bounding box (measured with getBBox() on index.html),
# used to flip it belly-up exactly the way the CSS "fall" animation does.
IG_CX, IG_CY = -59.86, -0.91


def crest_path():
    """Same spikes as the JavaScript in index.html."""
    d = ""
    for x in range(-48, 61, 9):
        y = -21 * math.sqrt(max(0, 1 - (x / 66) ** 2))
        h = 6 + 10 * (1 - abs(x - 20) / 80)
        d += f"M{x-4},{y+2:.2f}L{x},{y-h:.2f}L{x+4},{y+2:.2f}Z"
    return d


def iguana(c, eyes_closed=False, extra=""):
    """The cartoon iguana, centred on its body, in its own coordinates."""
    lid = (f'<path d="M88,-12 C90,-16 97,-16 99,-12 C97,-8 90,-8 88,-12Z" fill="{c["ig2"]}"/>'
           if eyes_closed else "")
    return f'''
  <path d="M-50,-12 C-110,-12 -170,-4 -235,22 C-240,26 -236,30 -230,28 C-170,10 -110,12 -50,14 Z" fill="{c['ig']}"/>
  <g stroke="{c['ig2']}" stroke-width="5" stroke-linecap="round"><path d="M-82,-11 L-84,13"/><path d="M-112,-8 L-114,12"/><path d="M-142,-4 L-144,12"/><path d="M-172,3 L-174,14"/><path d="M-200,11 L-201,19"/></g>
  <path d="M-30,18 C-36,26 -44,30 -54,30 M-30,18 C-30,28 -34,32 -40,34" stroke="{c['ig2']}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M40,16 C44,26 50,30 60,30 M40,16 C40,26 38,32 34,34" stroke="{c['ig2']}" stroke-width="7" stroke-linecap="round" fill="none"/>
  <ellipse cx="0" cy="0" rx="66" ry="21" fill="{c['ig']}"/>
  <ellipse cx="2" cy="10" rx="56" ry="9" fill="{c['belly']}"/>
  <path d="{crest_path()}" fill="{c['ig2']}"/>
  <path d="M64,10 C70,32 88,36 98,12 Z" fill="{c['belly']}" stroke="{c['ig2']}" stroke-width="1.5"/>
  <path d="M50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 Z" fill="{c['ig']}"/>
  <circle cx="72" cy="5" r="7" fill="{c['belly']}" stroke="{c['ig2']}" stroke-width="1.5"/>
  <circle cx="93" cy="-10" r="4.5" fill="#2b1a0e"/><circle cx="94.5" cy="-11.5" r="1.4" fill="#fff"/>
  {lid}
  <path d="M112,-4 L117,-3" stroke="{c['ig2']}" stroke-width="2" stroke-linecap="round"/>{extra}'''


def scene(cold):
    """The 600x480 tree scene from index.html, as a <g>. Cold = fallen iguana and snow."""
    c = NIGHT_COLD if cold else NIGHT_WARM
    flakes = "".join(f'<circle cx="{(i*83) % 590 + 5}" cy="{(i*47) % 380 + 10}" r="{2 + i % 3}"/>' for i in range(26))
    pose = (f'translate(318,180) translate(-14,229) rotate(180 {IG_CX} {IG_CY})' if cold
            else 'translate(318,180)')
    stars = "".join(f'<circle cx="{(i*137) % 600}" cy="{(i*71) % 260 + 6}" r="{2.2 if i % 5 == 0 else 1.2}" opacity="{.45 + (i % 4) * .15:.2f}"/>' for i in range(46))
    sun = (f'<g fill="#fff">{stars}</g><circle cx="505" cy="78" r="62" fill="#f4f0d8" opacity=".14"/><circle cx="505" cy="78" r="44" fill="#f4f0d8"/>'
           '<circle cx="490" cy="66" r="7" fill="#d9d3b6"/><circle cx="518" cy="92" r="9" fill="#d9d3b6"/><circle cx="500" cy="100" r="4" fill="#d9d3b6"/>')
    snow = f'<g fill="#fff">{flakes}</g>' if cold else ""
    return f'''
 <defs>
  <linearGradient id="sky{int(cold)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c['sky2']}"/><stop offset="1" stop-color="{c['sky1']}"/></linearGradient>
  <radialGradient id="crown{int(cold)}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#2f5c2a"/><stop offset="1" stop-color="#15361a"/></radialGradient>
 </defs>
 <rect width="600" height="480" fill="url(#sky{int(cold)})"/>
 {sun}{snow}
 <rect y="432" width="600" height="48" fill="{c['ground']}"/>
 <ellipse cx="300" cy="434" rx="320" ry="10" fill="#000" opacity=".08"/>
 <path d="M78,440 C92,360 96,260 108,150 L142,150 C140,260 136,360 150,440 Z" fill="#7a5532"/>
 <path d="M126,150 L142,150 C140,260 136,360 150,440 L134,440 C124,360 128,260 126,150Z" fill="#000" opacity=".12"/>
 <path d="M130,214 C230,200 380,198 540,204 L540,214 C380,212 230,214 134,232 Z" fill="#7a5532"/>
 <path d="M134,226 C230,210 380,210 540,212 L540,214 C380,214 230,216 134,232Z" fill="#000" opacity=".15"/>
 <g fill="url(#crown{int(cold)})"><circle cx="70" cy="110" r="60"/><circle cx="140" cy="70" r="66"/><circle cx="200" cy="120" r="52"/><circle cx="118" cy="140" r="50"/><circle cx="20" cy="60" r="50"/></g>
 <g fill="#3e8a35"><ellipse cx="530" cy="200" rx="22" ry="9" transform="rotate(-25 530 200)"/><ellipse cx="548" cy="214" rx="20" ry="8" transform="rotate(20 548 214)"/></g>
 <g transform="{pose}">{iguana(c, eyes_closed=True, extra="" if cold else SHADES + ZZZ)}</g>'''


def lab_logo_href():
    """The Stroud Lab logo as an embedded PNG (data URI), for putting on shareable images."""
    import base64, io
    from PIL import Image
    im = Image.open(ROOT / "assets" / "stroud-lab-logo.png").convert("RGBA")
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def lab_logo(x, y, w, pad=10):
    """Logo on a small white rounded card, so it reads on any background. (x, y) = top left."""
    h = w * 311 / 1600
    return (f'<rect x="{x}" y="{y}" width="{w + 2 * pad}" height="{h + 2 * pad:.1f}" rx="{pad + 4}" fill="#fff"/>'
            f'<image href="{lab_logo_href()}" x="{x + pad}" y="{y + pad}" width="{w}" height="{h:.1f}"/>')


def og_card(yes, lang="en"):
    """lang="es": the Spanish card for /es/, with the English line underneath instead."""
    bg = "#e9f4fb" if yes else "#fff6e0"
    big = "#2f7fc0" if yes else "#2f7d32"
    ink, soft = "#13261d", "#3d5246"
    if lang == "es":
        title, answer = "¿Se caen las iguanas?", ("SÍ." if yes else "NO.")
        es = "Are iguanas falling? YES." if yes else "Are iguanas falling? NO."
        tonight, url = "Pronóstico de esta noche para Florida", URL_TEXT + "/es"
        tsize = 42  # the Spanish question is longer: keep it clear of the cartoon
    else:
        title, answer = "Are iguanas falling?", ("YES." if yes else "NO.")
        es = "¿Se caen las iguanas? SÍ." if yes else "¿Se caen las iguanas? NO."
        tonight, url = "Tonight's forecast for Florida", URL_TEXT
        tsize = 46
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
 <rect width="1200" height="630" fill="{bg}"/>
 <text x="64" y="128" font-family="Archivo Black" font-size="{tsize}" fill="{ink}">{title}</text>
 <text x="56" y="352" font-family="Archivo Black" font-size="210" letter-spacing="-4" fill="{big}">{answer}</text>
 <text x="66" y="424" font-family="Archivo" font-weight="700" font-size="32" fill="{soft}">{es}</text>
 <rect x="64" y="510" width="8" height="52" rx="4" fill="#ff7a2f"/>
 <text x="88" y="533" font-family="Archivo" font-weight="700" font-size="24" fill="{ink}">{tonight}</text>
 <text x="88" y="562" font-family="Archivo" font-weight="400" font-size="24" fill="{soft}">{url}</text>
 <clipPath id="card"><rect x="620" y="99" width="540" height="432" rx="28"/></clipPath>
 <g clip-path="url(#card)"><g transform="translate(620,99) scale(.9)">{scene(yes)}</g></g>
 <rect x="620" y="99" width="540" height="432" rx="28" fill="none" stroke="#13261d" stroke-opacity=".12" stroke-width="2"/>
 {lab_logo(904, 545, 236)}
</svg>'''


def favicon_svg():
    """Iguana head on a sky-blue tile. Uses the head paths from the cartoon."""
    c = WARM
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 -46 92 92">
 <rect x="40" y="-46" width="92" height="92" rx="20" fill="#8fd3ef"/>
 <path d="M64,10 C70,32 88,36 98,12 Z" fill="{c['belly']}" stroke="{c['ig2']}" stroke-width="2"/>
 <path d="M40,-13 L50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 L40,16 Z" fill="{c['ig']}"/>
 <path d="M42,-14 L46,-26 L50,-15 L54,-27 L58,-17 Z" fill="{c['ig2']}"/>
 <circle cx="72" cy="5" r="7" fill="{c['belly']}" stroke="{c['ig2']}" stroke-width="2"/>
 <circle cx="93" cy="-10" r="6" fill="#2b1a0e"/><circle cx="95" cy="-12" r="2" fill="#fff"/>
 <path d="M112,-4 L117,-3" stroke="{c['ig2']}" stroke-width="2.5" stroke-linecap="round"/>
</svg>'''


def logo_svg():
    """Square logo: the iguana on its branch over the wordmark."""
    c = WARM
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
 <rect width="1080" height="1080" fill="#fff6e0"/>
 <circle cx="540" cy="400" r="330" fill="#8fd3ef"/>
 <circle cx="760" cy="200" r="70" fill="#ffd54a"/>
 <path d="M170,470 C380,452 700,450 910,458 L910,476 C700,472 380,476 176,494 Z" fill="#7a5532"/>
 <g transform="translate(600,430) scale(1.7)">{iguana(c)}</g>
 <rect x="140" y="790" width="800" height="12" rx="6" fill="#ff7a2f"/>
 <text x="540" y="900" text-anchor="middle" font-family="Archivo Black" font-size="92" fill="#13261d">Are iguanas</text>
 <text x="540" y="1000" text-anchor="middle" font-family="Archivo Black" font-size="92" fill="#2f7d32">falling?</text>
</svg>'''


def iguana_transparent_svg():
    c = WARM
    # bounding box of the iguana is about x -238..118, y -36..34; add a margin
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="340" viewBox="-250 -48 380 96">
 {iguana(c)}
</svg>'''


def render(svg, out, **kw):
    import resvg_py
    png = resvg_py.svg_to_bytes(svg_string=svg, font_files=FONTS, skip_system_fonts=True, **kw)
    Path(out).write_bytes(bytes(png))
    print("wrote", Path(out).relative_to(ROOT), f"({len(png)//1024} KB)")


def main():
    for suffix, lang in (("", "en"), ("-es", "es")):
        render(og_card(True, lang), ROOT / f"og-yes{suffix}.png")
        render(og_card(False, lang), ROOT / f"og-no{suffix}.png")
        if not (ROOT / f"og-image{suffix}.png").exists() or "--reset" in sys.argv:
            shutil.copyfile(ROOT / f"og-no{suffix}.png", ROOT / f"og-image{suffix}.png")
    fav = favicon_svg()
    (ROOT / "favicon.svg").write_text(fav)
    render(fav, ROOT / "apple-touch-icon.png", width=180, height=180)
    press = ROOT / "assets" / "press"
    press.mkdir(parents=True, exist_ok=True)
    for name in ("og-yes.png", "og-no.png"):
        shutil.copyfile(ROOT / name, press / name)
    render(logo_svg(), press / "logo-1080.png")
    render(iguana_transparent_svg(), press / "iguana.png")


if __name__ == "__main__":
    main()
