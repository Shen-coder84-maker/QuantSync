# -*- coding: utf-8 -*-
"""生成图标方案对比图：4 款 × 4 尺寸 × 浅/深背景。"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons"
ITEMS = [
    ("保真·圆形", "yinyang"),
    ("保真·方底", "yinyang-rounded"),
    ("极简·圆形", "taiji-flat"),
    ("极简·方底", "taiji-flat-rounded"),
]
SIZES = [128, 64, 32, 16]
COL_W, ROW_H = 300, 300
PAD_L, PAD_T = 120, 112

font_path = r"C:\Windows\Fonts\msyh.ttc"
try:
    F = ImageFont.truetype(font_path, 20)
    FS = ImageFont.truetype(font_path, 15)
except OSError:
    F = FS = ImageFont.load_default()

W = PAD_L + COL_W * len(ITEMS) + 30
H = PAD_T + ROW_H * 2 + 60
canvas = Image.new("RGB", (W, H), "#f4f6fa")
d = ImageDraw.Draw(canvas)
d.text((28, 24), "QuantSync 图标方案对比", font=ImageFont.truetype(font_path, 28), fill="#14203a")
d.text((28, 60), "上排：浅色背景   /   下排：深色背景    ·    每行依次为 128 / 64 / 32 / 16 px", font=FS, fill="#5b6b8c")

for ci, (label, name) in enumerate(ITEMS):
    d.text((PAD_L + ci * COL_W + 12, PAD_T - 30), label, font=F, fill="#14203a")
    src = Image.open(OUT / (name + "-256.png")).convert("RGBA")
    for ri, bg in enumerate(["#ffffff", "#1a2236"]):
        y0 = PAD_T + ri * ROW_H
        x0 = PAD_L + ci * COL_W
        d.rectangle((x0, y0, x0 + COL_W - 12, y0 + ROW_H - 16), fill=bg, outline="#d7deea")
        x = x0 + 14
        for s in SIZES:
            im = src.resize((s, s), Image.LANCZOS)
            y = y0 + (ROW_H - 16 - s) // 2
            canvas.paste(im, (x, y), im)
            x += s + 10
            if s != SIZES[-1]:
                d.line((x - 5, y0 + 18, x - 5, y0 + ROW_H - 34), fill="#e4e9f2")
        d.text((x0 + 14, y0 + ROW_H - 32), "128 / 64 / 32 / 16 px", font=FS,
               fill="#8a97ad" if ri == 0 else "#7c88a2")

p = OUT / "icon-preview.png"
canvas.save(p)
print("wrote", p, canvas.size)
