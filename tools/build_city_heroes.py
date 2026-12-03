#!/usr/bin/env python3
"""City-guide hero photos (Mike, 2 Dec 2026: "the blue hero on the city pages needs a photo of
the city skyline or key attribute on the right, or below on mobile").

Crops each source to 4:3 (trimming an edge margin so illustrated sources lose their ragged
borders) and writes assets/cities/<slug>.webp at 1200x900. Sources live in Drive under
Pickle Dot Tours/Marketing/Photos, or are Kimp assets already on the site. Re-run after
changing a source; then run tools/build_pages.py.
"""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTOS = pathlib.Path.home() / "Library/CloudStorage/GoogleDrive-tourcwe@gmail.com/My Drive/Nichols & Company/Pickle Dot Tours/Marketing/Photos/Route 66 Waypoints"
HOTELS = PHOTOS.parent / "Hotels & Play Venues/Hotels"
KIMP = ROOT / "assets/kimp"

# slug: (source, trim fraction per edge, vertical focus 0=top .5=centre 1=bottom)
SOURCES = {
    "chicago": (PHOTOS / "01 - Chicago/261019 - Chicago 002.jpeg", 0.0, 0.45),
    "st-louis": (HOTELS / "royal_sonesta_chase_park_plaza/royal_sonesta_chase_park_plaza_01_exterior-tower-at-sunset.jpg", 0.0, 0.5),  # real photo, replaces the Kimp illustration (Dec 2026)
    "grand-lake": (PHOTOS / "03 - ShangriLa/Shangri-La Resort/261019 - Shangri-La Resort - natural falls 007.jpg", 0.0, 0.5),
    "amarillo": (PHOTOS / "05 - Albuquerque/261019 - Albuquerque 007.jpeg", 0.0, 0.6),
    "albuquerque": (PHOTOS / "05 - Albuquerque/Hotel Parq Central/261019 - Hotel Parq Central - hpc ext with balloons 004.jpg", 0.0, 0.5),
    "flagstaff": (HOTELS / "little_america_flagstaff/little_america_flagstaff_05_route66-sign-flagstaff-approach.jpg", 0.0, 0.5),  # real photo, replaces the Kimp illustration (Dec 2026)
    "la-quinta": (PHOTOS / "07 - Palm Springs/La Quinta Resort & Club/261019 - La Quinta Resort & Club - LaQuinta Pool 001.jpg", 0.0, 0.5),
    "santa-monica": (PHOTOS / "08 - Santa Monica/The Pierside/261019 - The Pierside - matthew lejune unsplash 008.jpg", 0.0, 0.55),
}

OUT = ROOT / "assets/cities"
OUT.mkdir(exist_ok=True)
for slug, (src, trim, fy) in SOURCES.items():
    im = Image.open(src).convert("RGB")
    w, h = im.size
    im = im.crop((int(w * trim), int(h * trim), int(w * (1 - trim)), int(h * (1 - trim))))
    w, h = im.size
    if w / h > 4 / 3:   # too wide: crop sides, centred
        nw = int(h * 4 / 3); x = (w - nw) // 2; im = im.crop((x, 0, x + nw, h))
    else:               # too tall: crop top/bottom around the focus line
        nh = int(w * 3 / 4); y = int((h - nh) * fy); im = im.crop((0, y, w, y + nh))
    im = im.resize((1200, 900), Image.LANCZOS) if im.width >= 1200 else im.resize((im.width, im.width * 3 // 4), Image.LANCZOS)
    dest = OUT / f"{slug}.webp"
    im.save(dest, "WEBP", quality=80, method=6)
    print(slug, im.size, dest.stat().st_size // 1024, "KB")
