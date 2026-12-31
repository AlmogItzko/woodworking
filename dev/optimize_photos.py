"""Makes small WebP copies of the site's photos, for phones (speed check 31/12/2026).

For every JPG/PNG under photos/ (except photos/_opt/) it writes
photos/_opt/<same path without extension>-<width>.webp at widths 400, 800 and 1200
(never wider than the original), and lists them in assets/photo-sizes.js.
site.js adds srcset only for photos listed there, so a new photo that has not been
optimized yet still shows as its original JPG.

Run:  python3 dev/optimize_photos.py   (the daily run does this before building)
"""
import json, pathlib
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'photos'
OPT = SRC / '_opt'
WIDTHS = (400, 800, 1200)
QUALITY = 74


def widths_for(w):
    out = [x for x in WIDTHS if x <= w]
    return out or [w]


def main():
    manifest = {}
    made = 0
    for f in sorted(SRC.rglob('*')):
        if OPT in f.parents or f.suffix.lower() not in ('.jpg', '.jpeg', '.png'):
            continue
        rel = f.relative_to(ROOT).as_posix()                    # photos/products/x.jpg
        stem = f.relative_to(SRC).with_suffix('').as_posix()    # products/x
        with Image.open(f) as im:
            im = ImageOps.exif_transpose(im)
            ws = widths_for(im.width)
            for w in ws:
                out = OPT / f'{stem}-{w}.webp'
                if out.exists() and out.stat().st_mtime >= f.stat().st_mtime:
                    continue
                out.parent.mkdir(parents=True, exist_ok=True)
                h = round(im.height * w / im.width)
                small = im.convert('RGB') if im.mode not in ('RGB', 'RGBA') else im
                small.resize((w, h), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY, method=6)
                made += 1
        manifest[rel] = ws
    # remove copies whose original is gone
    keep = {f'{pathlib.Path(k).relative_to("photos").with_suffix("").as_posix()}-{w}.webp' for k, v in manifest.items() for w in v}
    for o in OPT.rglob('*.webp'):
        if o.relative_to(OPT).as_posix() not in keep:
            o.unlink()
    js = ('/* Made by dev/optimize_photos.py: photos that have small WebP copies in photos/_opt/, and their widths.\n'
          '   Do not edit by hand. */\nwindow.PHOTO_SIZES = ' + json.dumps(manifest, indent=1) + ';\n')
    (ROOT / 'assets' / 'photo-sizes.js').write_text(js, encoding='utf-8')
    print(f'{len(manifest)} photos, {made} new WebP files')


if __name__ == '__main__':
    main()
