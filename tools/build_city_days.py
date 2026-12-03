#!/usr/bin/env python3
""""One day in <city>" panel photos for the six non-terminus city guides (Mike, Dec 2026:
real photography only, no AI imagery, stills only).

Each city paints one day in four parts: hotel, neighborhood, club & pro, Route 66 stop.
Sources are real photos in Drive under Pickle Dot Tours/Marketing/Photos (recon-trip photos,
hotel and club media). A part set to None has no usable real photo yet and renders as a
text-only panel. Writes assets/img/cities/<slug>/<part>.webp at up to 1200x900 (4:3).
Re-run after changing a source; then run tools/build_pages.py.
"""
import pathlib
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent
P = pathlib.Path.home() / "Library/CloudStorage/GoogleDrive-tourcwe@gmail.com/My Drive/Nichols & Company/Pickle Dot Tours/Marketing/Photos"
W = P / "Route 66 Waypoints"
HV = P / "Hotels & Play Venues"
RT = P / "Route 66 recon trip"

# (source, horizontal focus 0=left .5=centre 1=right, vertical focus 0=top .5=centre 1=bottom)
SOURCES = {
    "st-louis": {
        "hotel": (W / "02 - St. Louis/Royal Sonesta Chase Park Plaza/261019 - Royal Sonesta Chase Park Plaza - 2-hotel-exterior.jpg", .5, .5),
        "neighborhood": None,
        "club": (HV / "PlayVenues/missouri_pickleball_club/missouri_pickleball_club_01_indoor-courts-from-mezzanine.jpg", .5, .5),
        "stop": (W / "02 - St. Louis/260922 - St. Louis 002.jpeg", .5, .5),
    },
    "grand-lake": {
        "hotel": (W / "03 - ShangriLa/Shangri-La Resort/261019 - Shangri-La Resort - thenomadicpeopleshangrilaok 014.jpg", .5, .5),
        "neighborhood": (W / "03 - ShangriLa/Shangri-La Resort/261019 - Shangri-La Resort 008.jpg", .5, .5),
        "club": (HV / "Hotels/shangri_la_resort/shangri_la_resort_01_aerial-resort-and-sport-courts.jpg", .5, .6),
        "stop": (RT / "260911 - Route 66 recon trip 005.jpeg", .5, .45, (.36, 0, 1, 1)),  # cropped clear of the selfie
    },
    "amarillo": {
        "hotel": (W / "04 - Amarillo/The Barfield/261019 - The Barfield - amaak exterior amaak 003.jpg", .5, .5),
        "neighborhood": (W / "04 - Amarillo/The Barfield/261019 - The Barfield - amaak exterior amaak 002.jpg", .5, .5),
        "club": (HV / "PlayVenues/amarillo_netplex/amarillo_netplex_01_indoor-courts-play.jpg", .5, .5),
        "stop": (W / "04 - Amarillo/261019 - Amarillo 012.jpeg", .5, .5),
    },
    "albuquerque": {
        "hotel": (W / "05 - Albuquerque/Hotel Parq Central/261019 - Hotel Parq Central - exterior 006.jpg", .5, .5),
        "neighborhood": (W / "05 - Albuquerque/Hotel Parq Central/261019 - Hotel Parq Central - apothecary lounge rooftop 005.jpg", .5, .5),
        "club": (HV / "PlayVenues/picklr_albuquerque_east/picklr_albuquerque_east_02_indoor-courts-interior.jpg", .5, .5),
        "stop": (P / "Route 66 Assets/261019 - Route 66 Assets 017.jpeg", .5, .5),
    },
    "flagstaff": {
        "hotel": (W / "06 - Flagstaff/Little America Flagstaff/261019 - Flagstaff-dusk-exterior.jpg", .5, .5),
        "neighborhood": (W / "06 - Flagstaff/Little America Flagstaff/261019 - Flagstaff-hiking-trail-16-1B.jpg", .5, .5),
        "club": (W / "06 - Flagstaff/Little America Flagstaff/261019 - flagstaff-Lobby-nowallart.jpg", .5, .5),
        "stop": (RT / "260913 - Route 66 recon trip 046.jpeg", .5, .5),
    },
    "la-quinta": {
        "hotel": (W / "07 - Palm Springs/La Quinta Resort & Club/261019 - La Quinta Resort & Club - Home Background 014.png", .5, .5),
        "neighborhood": (W / "07 - Palm Springs/La Quinta Resort & Club/261019 - La Quinta Resort & Club - Norman scaled 002.jpg", .5, .5),
        "club": (W / "07 - Palm Springs/261019 - Palm Springs 010.jpeg", .5, .5),
        "stop": (RT / "260914 - Route 66 recon trip 054.jpeg", .5, .5),
    },
}


def crop43(im, fx, fy):
    w, h = im.size
    if w / h > 4 / 3:
        nw = int(h * 4 / 3); x = int((w - nw) * fx); return im.crop((x, 0, x + nw, h))
    nh = int(w * 3 / 4); y = int((h - nh) * fy); return im.crop((0, y, w, y + nh))


if __name__ == "__main__":
    for slug, parts in SOURCES.items():
        out = ROOT / "assets/img/cities" / slug
        out.mkdir(parents=True, exist_ok=True)
        for part, spec in parts.items():
            dest = out / f"{part}.webp"
            if spec is None:
                dest.unlink(missing_ok=True); print(slug, part, "text only"); continue
            src, fx, fy, *box = spec
            im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
            if box:  # optional pre-crop, as fractions (left, top, right, bottom)
                l, t, r, b = box[0]; w, h = im.size
                im = im.crop((int(w * l), int(h * t), int(w * r), int(h * b)))
            im = crop43(im, fx, fy)
            if im.width > 1200:
                im = im.resize((1200, 900), Image.LANCZOS)
            im.save(dest, "WEBP", quality=74, method=6)
            print(slug, part, im.size, dest.stat().st_size // 1024, "KB")
