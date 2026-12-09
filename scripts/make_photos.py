"""Make web-sized copies of the photos in assets/photos/.

Phones cannot load 5 MB camera files quickly, so the home page shows:
  assets/photos/web/<name>.jpg     1600 px on the long side (slideshow and enlarged view)
  assets/photos/thumbs/<name>.jpg  240 px square previews, cut around the subject
  assets/people/web/<name>.jpg     480 px square for the "Who are we?" page

Runs automatically (GitHub Action "Resize photos") whenever a .jpg is uploaded
to assets/photos/. To run by hand: pip install pillow && python scripts/make_photos.py
"""
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent / "assets"
SRC = ROOT / "photos"
PEOPLE = ROOT / "people"
SIZES = {"web": (1600, 80)}
THUMB = 240  # square previews; shown at about 84 px, so this stays sharp on phones

# Where the subject is in each photo, as fractions of width and height (0.5, 0.5 = centre).
# Square previews are cut around this point. Photos not listed are cut around the centre.
FOCUS = {
    "cold-stunned-6C.jpg": (0.45, 0.45),
    "cold-1.jpg": (0.55, 0.62),
    "cold-2.jpg": (0.55, 0.62),
    "cold-3.jpg": (0.45, 0.70),
    "cold-4.jpg": (0.40, 0.55),
    "cold-5.jpg": (0.45, 0.50),
    "cold-6.jpg": (0.50, 0.55),
    "lab-cold-snap-2026.jpg": (0.47, 0.45),
}

# People photos (assets/people/) become a 480 px square for the round frame on the
# "Who are we?" page. Boxes are (left, top, right, bottom) as fractions of the photo.
PEOPLE_BOX = {
    "james_profile.jpg": (0.133, 0.115, 0.6, 0.594),   # face and the iguana's head
}
# Extra wide crops, e.g. the large photo at the top of the "Who are we?" page.
PEOPLE_EXTRA = {
    "james_hero.jpg": ("james_profile.jpg", (0.106, 0.099, 0.994, 0.82), 1400),
}


def fresh(out, src):
    return out.exists() and out.stat().st_mtime >= src.stat().st_mtime


def open_rgb(src):
    return ImageOps.exif_transpose(Image.open(src)).convert("RGB")


def save(im, out, q=80):
    im.save(out, "JPEG", quality=q, optimize=True, progressive=True)


def square(im, fx, fy):
    w, h = im.size
    side = min(w, h)
    left = min(max(int(fx * w - side / 2), 0), w - side)
    top = min(max(int(fy * h - side / 2), 0), h - side)
    return im.crop((left, top, left + side, top + side))


def box(im, b):
    w, h = im.size
    return im.crop((int(b[0] * w), int(b[1] * h), int(b[2] * w), int(b[3] * h)))

def main():
    made = 0
    for sub in ("web", "thumbs"):
        (SRC / sub).mkdir(exist_ok=True)
    (PEOPLE / "web").mkdir(exist_ok=True)
    for src in sorted(SRC.glob("*.jpg")):
        try:
            out = SRC / "web" / src.name
            if not fresh(out, src):
                im = open_rgb(src)
                im.thumbnail((1600, 1600), Image.LANCZOS)
                save(im, out, 80)
                made += 1
            out = SRC / "thumbs" / src.name
            if not fresh(out, src):
                th = square(open_rgb(src), *FOCUS.get(src.name, (0.5, 0.5)))
                th = th.resize((THUMB, THUMB), Image.LANCZOS)
                th = ImageOps.autocontrast(th, cutoff=1)          # lifts dark night shots a little
                th = th.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
                save(th, out, 82)
                made += 1
        except Exception as e:  # one bad file must not stop the rest
            print(f"skipped {src.name}: {e}")
    for src in sorted(PEOPLE.glob("*.jpg")):
        try:
            out = PEOPLE / "web" / src.name
            if not fresh(out, src):
                im = open_rgb(src)
                b = PEOPLE_BOX.get(src.name)
                im = box(im, b) if b else square(im, 0.5, 0.4)
                im = square(im, 0.5, 0.5).resize((480, 480), Image.LANCZOS)
                save(im, out, 84)
                made += 1
        except Exception as e:
            print(f"skipped {src.name}: {e}")
    for name, (srcname, b, edge) in PEOPLE_EXTRA.items():
        src, out = PEOPLE / srcname, PEOPLE / "web" / name
        if src.exists() and not fresh(out, src):
            im = box(open_rgb(src), b)
            im.thumbnail((edge, edge), Image.LANCZOS)
            save(im, out, 82)
            made += 1
    # remove copies whose original was deleted
    for sub in ("web", "thumbs"):
        for f in (SRC / sub).glob("*.jpg"):
            if not (SRC / f.name).exists():
                f.unlink()
    for f in (PEOPLE / "web").glob("*.jpg"):
        if not (PEOPLE / f.name).exists() and f.name not in PEOPLE_EXTRA:
            f.unlink()
    print(f"made {made} file(s)")


if __name__ == "__main__":
    main()
