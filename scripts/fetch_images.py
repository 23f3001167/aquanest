"""
Source one clean, name-matching product photo per catalogue item.

Bing image search is used only to locate openly published product shots; the
images are downloaded locally, checked for size, then trimmed and squared so
that the catalogue grid looks consistent.

Usage:
  python scripts/fetch_images.py            # download candidates
  python scripts/fetch_images.py --process  # square + resize to 900x900
"""
from __future__ import annotations

import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import requests
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "scripts" / "catalog.json"
CANDIDATES = ROOT / "assets-source" / "candidates"
PRODUCTS = ROOT / "mobile" / "assets" / "products"
SHEETS = ROOT / "assets-source" / "sheets"

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
BLOCKED = (
    "shutterstock", "istockphoto", "dreamstime", "alamy", "123rf", "freepik",
    "vecteezy", "gettyimages", "adobe.com", "depositphotos", "pngtree",
    "vecteezy", "clipart", "lookaside", "tiktok", "youtube", "pinterest",
)


def search(query: str, limit: int = 12) -> list[str]:
    url = "https://www.bing.com/images/search"
    params = {"q": query, "form": "HDRSC2", "first": 1}
    r = requests.get(url, params=params, headers={"User-Agent": UA}, timeout=30)
    r.raise_for_status()
    found = re.findall(r'murl&quot;:&quot;(.*?)&quot;', r.text)
    out = []
    for u in found:
        u = u.replace("\\/", "/")
        if not u.startswith("http"):
            continue
        if any(b in u.lower() for b in BLOCKED):
            continue
        if not re.search(r"\.(jpe?g|png|webp)(\?|$)", u.lower()):
            continue
        out.append(u)
        if len(out) >= limit:
            break
    return out


def grab(product: dict) -> tuple[str, int]:
    pid = product["id"]
    folder = CANDIDATES / pid
    folder.mkdir(parents=True, exist_ok=True)
    if any(folder.glob("*.jpg")):
        return pid, len(list(folder.glob("*.jpg")))

    got = 0
    for url in search(product.get("photoQuery") or product["name"]):
        try:
            r = requests.get(url, headers={"User-Agent": UA}, timeout=25)
            if r.status_code != 200 or len(r.content) < 25_000:
                continue
            img = Image.open(BytesIO(r.content))
            if min(img.size) < 500:
                continue
            img = img.convert("RGB")
            got += 1
            img.save(folder / f"{got}.jpg", quality=92)
            if got >= 2:
                break
        except Exception:
            continue
    return pid, got


def build_sheets(products: list[dict]) -> None:
    SHEETS.mkdir(parents=True, exist_ok=True)
    tile = 260
    cols, rows = 7, 4
    per_sheet = cols * rows
    for page in range(0, len(products), per_sheet):
        chunk = products[page: page + per_sheet]
        sheet = Image.new("RGB", (cols * tile, rows * (tile + 26)), "#ffffff")
        draw = ImageDraw.Draw(sheet)
        for i, p in enumerate(chunk):
            x = (i % cols) * tile
            y = (i // cols) * (tile + 26)
            files = sorted((CANDIDATES / p["id"]).glob("*.jpg"))
            if files:
                im = Image.open(files[0]).convert("RGB")
                im.thumbnail((tile - 10, tile - 10))
                sheet.paste(im, (x + (tile - im.width) // 2, y + 6))
            draw.text((x + 4, y + tile + 4), p["id"][:34], fill="#111111")
        sheet.save(SHEETS / f"sheet-{page // per_sheet + 1}.jpg", quality=88)
    print(f"sheets written to {SHEETS}")


def process(products: list[dict]) -> None:
    PRODUCTS.mkdir(parents=True, exist_ok=True)
    choices_file = ROOT / "scripts" / "choices.json"
    choices = json.loads(choices_file.read_text()) if choices_file.exists() else {}
    for p in products:
        files = sorted((CANDIDATES / p["id"]).glob("*.jpg"))
        if not files:
            print("MISSING", p["id"])
            continue
        pick = choices.get(p["id"], 1)
        chosen = CANDIDATES / p["id"] / f"{pick}.jpg"
        im = Image.open(chosen if chosen.exists() else files[0]).convert("RGB")
        # trim near-white borders so the product fills the frame
        from PIL import ImageChops

        bg = Image.new("RGB", im.size, (255, 255, 255))
        diff = ImageChops.difference(im, bg).convert("L").point(lambda v: 255 if v > 18 else 0)
        box = diff.getbbox()
        if box:
            pad = int(min(im.size) * 0.03)
            box = (
                max(box[0] - pad, 0), max(box[1] - pad, 0),
                min(box[2] + pad, im.width), min(box[3] + pad, im.height),
            )
            im = im.crop(box)
        side = max(im.size)
        canvas = Image.new("RGB", (side, side), "#ffffff")
        canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
        canvas = canvas.resize((900, 900), Image.LANCZOS)
        canvas.save(PRODUCTS / p["photo"], quality=88, optimize=True)
    print(f"processed into {PRODUCTS}")


def main() -> None:
    products = json.loads(CATALOG.read_text(encoding="utf-8"))
    if "--process" in sys.argv:
        process(products)
        return
    with ThreadPoolExecutor(max_workers=6) as pool:
        for pid, n in pool.map(grab, products):
            print(f"{pid:28s} {n} candidate(s)")
    build_sheets(products)


if __name__ == "__main__":
    main()
