#!/usr/bin/env python3
"""City-guide hero photos (Mike, 2 Dec 2026: "the blue hero on the city pages needs a photo of
the city skyline or key attribute on the right, or below on mobile").

Crops each source to 4:3 (trimming an edge margin so illustrated sources lose their ragged
borders) and writes assets/cities/<slug>.webp at 1200x900. Sources live in Drive under
the PDT Media shared drive (Photos), or are Kimp assets already on the site. Re-run after
changing a source; then run tools/build_pages.py.
"""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTOS = pathlib.Path.home() / "Library/CloudStorage/GoogleDrive-tourcwe@gmail.com/Shared drives/PDT Media/Photos/Route 66 Waypoints"
HOTELS = pathlib.Path.home() / "Library/CloudStorage/GoogleDrive-tourcwe@gmail.com/Shared drives/PDT Media/Photos/Hotels"
KIMP = ROOT / "assets/kimp"

# slug: (source, trim fraction per edge, vertical focus 0=top .5=centre 1=bottom[, horizontal focus 0=left .5=centre 1=right])
SOURCES = {
    "chicago": (PHOTOS / "01 - Chicago/261019 - Chicago 002.jpeg", 0.0, 0.45),
    "st-louis": (KIMP / "card-stlouis.webp", 0.0, 0.5),
    # The waterfall shot that was here is at Natural Falls State Park, about an hour from the resort (Mike, 13 Dec 2026).
    "grand-lake": (HOTELS / "shangri_la_resort/From the resort - Dec 2026 - McKayla Rutherford/thenomadicpeopleShangriLaOK-31.jpg", 0.0, 0.5, 0.25),
    "amarillo": (PHOTOS / "05 - Albuquerque/261019 - Albuquerque 007.jpeg", 0.0, 0.6),
    "albuquerque": (PHOTOS / "05 - Albuquerque/Hotel Parq Central/261019 - Hotel Parq Central - hpc ext with balloons 004.jpg", 0.0, 0.5),
    "flagstaff": (KIMP / "canyon.webp", 0.2, 0.6),
    "la-quinta": (PHOTOS / "07 - Palm Springs/La Quinta Resort & Club/261019 - La Quinta Resort & Club - LaQuinta Pool 001.jpg", 0.0, 0.5),
    "santa-monica": (PHOTOS / "08 - Santa Monica/The Pierside/261019 - The Pierside - matthew lejune unsplash 008.jpg", 0.0, 0.55),
}

OUT = ROOT / "assets/cities"
OUT.mkdir(exist_ok=True)
for slug, (src, trim, fy, *rest) in SOURCES.items():
    fx = rest[0] if rest else 0.5
    im = Image.open(src).convert("RGB")
    w, h = im.size
    im = im.crop((int(w * trim), int(h * trim), int(w * (1 - trim)), int(h * (1 - trim))))
    w, h = im.size
    if w / h > 4 / 3:   # too wide: crop sides around the horizontal focus
        nw = int(h * 4 / 3); x = int((w - nw) * fx); im = im.crop((x, 0, x + nw, h))
    else:               # too tall: crop top/bottom around the focus line
        nh = int(w * 3 / 4); y = int((h - nh) * fy); im = im.crop((0, y, w, y + nh))
    im = im.resize((1200, 900), Image.LANCZOS) if im.width >= 1200 else im.resize((im.width, im.width * 3 // 4), Image.LANCZOS)
    dest = OUT / f"{slug}.webp"
    im.save(dest, "WEBP", quality=80, method=6)
    print(slug, im.size, dest.stat().st_size // 1024, "KB")
