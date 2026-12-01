"""Re-source a handful of products whose first result was an infographic or a
lifestyle shot, so the catalogue grid stays product-only."""
from __future__ import annotations

import json
import shutil
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import requests
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
CAND = ROOT / "assets-source" / "candidates"
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

RETRY = {
    "hot-normal": "instant hot water dispenser purifier white background product photo",
    "commercial-25": "commercial RO water purifier 25 lph white background product",
    "dispenser-mini": "water dispenser 12 litre white tabletop product photo",
    "pump-submersible-05": "submersible borewell pump 0.5 hp stainless steel white background",
    "pump-submersible-10": "v4 submersible pump stainless steel white background product",
    "filter-carbon-block": "cto carbon block filter cartridge white background product",
    "filter-membrane-100": "ro membrane 100 gpd white background product photo",
    "filter-tds-controller": "tds controller valve ro white background product",
    "nimbus-copper": "copper water purifier white background product photo",
    "dispenser-steel": "stainless steel water dispenser white background product photo",
    "spare-stand": "water purifier floor stand steel white background",
    "spare-membrane-housing": "ro membrane housing 1812 white background product",
}


def search(q):
    r = requests.get(
        "https://www.bing.com/images/search",
        params={"q": q, "form": "HDRSC2", "first": 1},
        headers={"User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9"},
        timeout=30,
    )
    r.raise_for_status()
    import re
    out = []
    for u in re.findall(r'murl&quot;:&quot;(.*?)&quot;', r.text):
        u = u.replace("\\/", "/")
        if not u.startswith("http") or any(b in u.lower() for b in (
                "shutterstock", "dreamstime", "alamy", "istockphoto", "123rf",
                "freepik", "vecteezy", "gettyimages", "pngtree", "clipart")):
            continue
        if re.search(r"\.(jpe?g|png|webp)(\?|$)", u.lower()):
            out.append(u)
        if len(out) >= 8:
            break
    return out


def grab(item):
    pid, q = item
    folder = CAND / pid
    shutil.rmtree(folder, ignore_errors=True)
    folder.mkdir(parents=True, exist_ok=True)
    n = 0
    for url in search(q):
        try:
            r = requests.get(url, headers={"User-Agent": UA}, timeout=25)
            if r.status_code != 200 or len(r.content) < 20000:
                continue
            im = Image.open(BytesIO(r.content)).convert("RGB")
            if min(im.size) < 500:
                continue
            n += 1
            im.save(folder / f"{n}.jpg", quality=92)
            if n >= 3:
                break
        except Exception:
            continue
    return pid, n


if __name__ == "__main__":
    items = list(RETRY.items())
    with ThreadPoolExecutor(max_workers=6) as pool:
        for pid, n in pool.map(grab, items):
            print(f"{pid:26s} {n}")

    # contact sheet of just the retried products (all candidates)
    tile = 240
    cols = 6
    rows = len(items)
    sheet = Image.new("RGB", (cols * tile, rows * (tile + 24)), "white")
    d = ImageDraw.Draw(sheet)
    for row, (pid, _) in enumerate(items):
        for col, f in enumerate(sorted((CAND / pid).glob("*.jpg"))[:6]):
            im = Image.open(f).convert("RGB")
            im.thumbnail((tile - 8, tile - 8))
            sheet.paste(im, (col * tile + 4, row * (tile + 24) + 4))
            d.text((col * tile + 6, row * (tile + 24) + tile + 4), pid[:30], fill="black")
    sheet.save(ROOT / "assets-source" / "sheets" / "retry.jpg", quality=88)
    print("wrote retry sheet")
