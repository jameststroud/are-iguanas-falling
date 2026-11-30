"""Make web-sized copies of the photos in assets/photos/.

Phones cannot load 5 MB camera files quickly, so the home page shows:
  assets/photos/web/<name>.jpg     1600 px on the long side (slideshow and enlarged view)
  assets/photos/thumbs/<name>.jpg  360 px on the long side (the small previews)

Runs automatically (GitHub Action "Resize photos") whenever a .jpg is uploaded
to assets/photos/. To run by hand: pip install pillow && python scripts/make_photos.py
"""
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path(__file__).resolve().parent.parent / "assets" / "photos"
SIZES = {"web": (1600, 80), "thumbs": (360, 72)}

def main():
    for sub in SIZES:
        (SRC / sub).mkdir(exist_ok=True)
    made = 0
    for src in sorted(SRC.glob("*.jpg")):
        for sub, (edge, q) in SIZES.items():
            out = SRC / sub / src.name
            if out.exists() and out.stat().st_mtime >= src.stat().st_mtime:
                continue
            try:
                im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
                im.thumbnail((edge, edge), Image.LANCZOS)
                im.save(out, "JPEG", quality=q, optimize=True, progressive=True)
                made += 1
            except Exception as e:  # one bad file must not stop the rest
                print(f"skipped {src.name}: {e}")
    # remove copies whose original was deleted
    for sub in SIZES:
        for f in (SRC / sub).glob("*.jpg"):
            if not (SRC / f.name).exists():
                f.unlink()
    print(f"made {made} file(s)")

if __name__ == "__main__":
    main()
