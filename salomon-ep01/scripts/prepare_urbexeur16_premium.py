"""Calques de l'intro PREMIUM « URBEXEUR DU 16 », tirés de la photo fournie (rien d'inventé).

    pip install rembg onnxruntime opencv-python-headless pillow numpy
    python3 scripts/prepare_urbexeur16_premium.py

Source : public/assets/urbexeur16/source/photo-urbexeur.png
Résultats (public/assets/urbexeur16/premium/) :
    person.webp   l'explorateur détouré (fond transparent), agrandi ×2
    plate.jpg     le décor seul : la silhouette est bouchée (inpainting), agrandi ×2
    mask.png      le masque de détourage (pour contrôle)

Le détourage utilise le modèle gratuit « isnet-general-use » de rembg (téléchargé une
fois depuis GitHub). Avec ces deux calques, on peut glisser les grands mots ENTRE le
décor et toi, et faire bouger la caméra avec un effet de profondeur (parallaxe).
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "assets" / "urbexeur16" / "source" / "photo-urbexeur.png"
OUT = ROOT / "public" / "assets" / "urbexeur16" / "premium"
SCALE = 2


def main() -> None:
    from rembg import new_session, remove

    OUT.mkdir(parents=True, exist_ok=True)
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    mask = remove(im, session=new_session("isnet-general-use"), only_mask=True).convert("L")
    mask.save(OUT / "mask.png", optimize=True)

    big_size = (w * SCALE, h * SCALE)
    big = im.resize(big_size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.0, percent=70, threshold=2))
    alpha = mask.resize(big_size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
    person = big.convert("RGBA")
    person.putalpha(alpha)
    person.save(OUT / "person.webp", quality=92, method=6)
    print("person.webp", person.size)

    # Décor seul : on bouche la silhouette (élargie) avec les pixels voisins.
    rgb = np.asarray(im)
    m = (np.asarray(mask) > 40).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((31, 31), np.uint8))
    small = 2  # inpainting à mi-résolution (plus doux, plus rapide)
    rs = cv2.resize(rgb, (w // small, h // small), interpolation=cv2.INTER_AREA)
    ms = cv2.resize(m, (w // small, h // small), interpolation=cv2.INTER_NEAREST)
    filled = cv2.inpaint(cv2.cvtColor(rs, cv2.COLOR_RGB2BGR), ms, 18, cv2.INPAINT_TELEA)
    filled = cv2.cvtColor(filled, cv2.COLOR_BGR2RGB)
    filled = cv2.resize(filled, (w, h), interpolation=cv2.INTER_CUBIC)
    soft = cv2.GaussianBlur(filled, (0, 0), 6).astype(np.float32)
    # Derrière lui, le hangar est sombre : on assombrit la zone bouchée et on y remet du grain.
    soft = soft * 0.32 + np.random.default_rng(3).normal(0, 4, soft.shape)
    mf = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 14)[..., None]
    plate = rgb * (1 - mf) + soft * mf
    plate = Image.fromarray(np.clip(plate, 0, 255).astype(np.uint8)).resize(big_size, Image.LANCZOS)
    plate.save(OUT / "plate.jpg", quality=90)
    print("plate.jpg", plate.size)


if __name__ == "__main__":
    main()
