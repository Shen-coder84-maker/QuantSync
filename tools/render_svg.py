# -*- coding: utf-8 -*-
"""用本机 Edge 无头渲染 SVG 图标为透明 PNG，并导出多规格 PNG/ICO。

用法: .venv/Scripts/python.exe tools/render_svg.py [name ...]
     不传参数则渲染全部已存在的 *.svg（跳过高分辨率 -512/-master 文件）。
"""
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons"
PNG_DIR = OUT / "png"
SIZES = [16, 24, 32, 48, 64, 128, 256]
ARG_NAMES = sys.argv[1:]
if ARG_NAMES:
    NAMES = ARG_NAMES
else:
    NAMES = sorted(p.stem for p in OUT.glob("*.svg"))


def render():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True)
        ctx = b.new_context(viewport={"width": 256, "height": 256}, device_scale_factor=2)
        for name in NAMES:
            page = ctx.new_page()
            page.goto((OUT / (name + ".svg")).as_uri(), wait_until="load")
            page.screenshot(path=str(OUT / (name + "-512.png")), omit_background=True)
            page.close()
            print("rendered", name)
        b.close()


def export():
    for name in NAMES:
        master = Image.open(OUT / (name + "-512.png")).convert("RGBA")
        master = master.resize((256, 256), Image.LANCZOS)
        master.save(OUT / (name + "-256.png"))
        for s in SIZES:
            master.resize((s, s), Image.LANCZOS).save(PNG_DIR / ("%s-%d.png" % (name, s)))
        master.save(OUT / (name + ".ico"), format="ICO", sizes=[(s, s) for s in SIZES])
        with Image.open(OUT / (name + ".ico")) as ic:
            print("%-24s ico sizes=%s" % (name, sorted(ic.info.get("sizes", []))))


if __name__ == "__main__":
    if "--export-only" not in sys.argv:
        render()
    export()
