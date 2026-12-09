"""Seamless vertical tile from the Kimp parchment sheet (Mike, 9 Dec 2026).

parchment.webp is a whole sheet with darkened, rounded top and bottom edges, so repeat-y showed a
torn-paper seam every couple of screens. This keeps the sheet's side edges, drops its top and bottom
edges, and crossfades the band's end into its start so the tile repeats with no visible join.
"""
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parents[2] / "assets" / "kimp"
src = np.asarray(Image.open(HERE / "parchment.webp").convert("RGB")).astype(np.float32)
h = src.shape[0]
top, K = int(h * 0.14), int(h * 0.18)          # skip the top edge; K rows of crossfade
H = int(h * 0.86) - top - K                     # tile height, ending clear of the bottom edge
band = src[top: top + H + K]
tile = band[:H].copy()
a = (np.arange(K, dtype=np.float32) / K)[:, None, None]
tile[:K] = band[H:H + K] * (1 - a) + band[:K] * a   # tile end flows straight into tile start
Image.fromarray(tile.clip(0, 255).astype(np.uint8)).save(HERE / "parchment-tile.webp", quality=82, method=6)
print("parchment-tile.webp", tile.shape[1], "x", tile.shape[0])
