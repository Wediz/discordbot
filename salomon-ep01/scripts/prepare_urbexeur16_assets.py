"""Images de l'intro URBEXEUR DU 16, préparées à partir des fichiers fournis (rien d'inventé).

    python3 scripts/prepare_urbexeur16_assets.py

Sources (public/assets/urbexeur16/source/) :
    logo-urbexeur-du-16.jpg   le badge rond (1254 × 1254, fond noir fumé)
    photo-urbexeur.png        la photo de l'explorateur (portrait)

Résultats (public/assets/urbexeur16/) :
    logo.png        badge détouré : le cercle + l'appareil photo qui dépasse en haut
    photo-hd.jpg    photo agrandie à 1920 px de large (Lanczos + léger renfort de netteté)
    photo-blur.jpg  la même, floutée et assombrie, pour les fonds (1920 × 1080)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "public" / "assets" / "urbexeur16"
SRC = DIR / "source"

# Badge : centre et rayon du cercle extérieur, dans l'image d'origine (1254 px).
CIRCLE = (627, 652, 598)
# Silhouette de l'appareil photo qui dépasse en haut du cercle (polygone, pixels d'origine).
CAMERA = [(416, 170), (416, 66), (428, 54), (566, 48), (588, 10), (668, 10), (690, 48), (828, 54), (842, 66), (842, 170)]


def logo() -> None:
    im = Image.open(SRC / "logo-urbexeur-du-16.jpg").convert("RGB")
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy, r = CIRCLE
    disk = (np.hypot(xx - cx, yy - cy) <= r).astype(np.float32)

    # Appareil photo (au-dessus du cercle) : polygone, sans la fumée autour.
    cam = Image.new("L", (w, h), 0)
    ImageDraw.Draw(cam).polygon(CAMERA, fill=255)
    alpha = np.maximum(disk, np.asarray(cam).astype(np.float32) / 255)
    alpha_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))

    out = im.convert("RGBA")
    out.putalpha(alpha_img)
    out.save(DIR / "logo.png", optimize=True)
    print("logo.png", out.size)


def photo() -> None:
    im = Image.open(SRC / "photo-urbexeur.png").convert("RGB")
    w, h = im.size
    big = im.resize((1920, round(h * 1920 / w)), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))
    big.save(DIR / "photo-hd.jpg", quality=93)
    print("photo-hd.jpg", big.size)

    # Fond : bande centrée sur le visage, très floutée, assombrie et réchauffée.
    s = 1920 / w
    face_y = 520 * s
    top = int(max(0, min(big.height - 1080, face_y - 540)))
    band = big.crop((0, top, 1920, top + 1080)).filter(ImageFilter.GaussianBlur(34))
    arr = np.asarray(band).astype(np.float32) / 255
    arr = arr ** 1.25 * 0.55
    warm = np.array([1.12, 0.92, 0.78], np.float32)  # tirer vers l'orange du logo
    arr = np.clip(arr * warm, 0, 1)
    Image.fromarray((arr * 255).astype(np.uint8)).save(DIR / "photo-blur.jpg", quality=90)
    print("photo-blur.jpg")


if __name__ == "__main__":
    logo()
    photo()
