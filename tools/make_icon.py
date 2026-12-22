# -*- coding: utf-8 -*-
"""把「星空太极」素材加工成 QuantSync 图标（保真精修版）。

用法:
    python tools/make_icon.py [源图路径]

产出 (assets/icons/):
    yinyang-256.png / yinyang-rounded-256.png   主图
    yinyang.ico / yinyang-rounded.ico            Windows 多尺寸图标
    png/<name>-<size>.png                        16..256 各规格
处理链: 水印修复 -> 圆形抗锯齿裁切 -> 对比/锐度增强 -> 圆角方底合成 -> 多尺寸导出
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
    r"C:\Users\zk_sh\.workbuddy\clipboard-images\clipboard-2026-12-22T11-35-22-258Z-6fbd1f6f.jpg")
OUT = ROOT / "assets" / "icons"
PNG_DIR = OUT / "png"
OUT.mkdir(parents=True, exist_ok=True)
PNG_DIR.mkdir(parents=True, exist_ok=True)

# 素材为 640x642，圆盘中心 (318,322)，半径 300；水印位于 (490,605)-(635,635)
CX, CY, R = 318, 322, 300
BOX = (CX - R, CY - R, CX + R, CY + R)
SIZES = [16, 24, 32, 48, 64, 128, 256]


def feather_patch(img, src_box, dst_box, feather=8):
    """用同尺寸黑底星点区块平移覆盖水印，边缘羽化避免接缝。"""
    patch = img.crop(src_box).convert("RGBA")
    x0, y0, x1, y1 = dst_box
    w, h = x1 - x0, y1 - y0
    if patch.size != (w, h):
        patch = patch.resize((w, h), Image.LANCZOS)
    a = np.ones((h, w), dtype=np.float32) * 255
    f = min(feather, h // 2, w // 2)
    if f > 0:
        ramp = np.linspace(0, 255, f, dtype=np.float32)
        a[:f, :] = np.minimum(a[:f, :], ramp[:, None])
        a[-f:, :] = np.minimum(a[-f:, :], ramp[::-1][:, None])
        a[:, :f] = np.minimum(a[:, :f], ramp[None, :])
        a[:, -f:] = np.minimum(a[:, -f:], ramp[::-1][None, :])
    patch.putalpha(Image.fromarray(a.astype(np.uint8), "L"))
    base = img.convert("RGBA")
    base.alpha_composite(patch, (x0, y0))
    return base.convert("RGB")


def circle_mask(n, ss=4):
    """超采样圆形 alpha 蒙版，边缘平滑无锯齿。"""
    big = n * ss
    m = Image.new("L", (big, big), 0)
    ImageDraw.Draw(m).ellipse((0, 0, big - 1, big - 1), fill=255)
    return m.resize((n, n), Image.LANCZOS)


def rounded_mask(n, radius_ratio, ss=4):
    big = n * ss
    m = Image.new("L", (big, big), 0)
    r = int(big * radius_ratio)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, big - 1, big - 1), radius=r, fill=255)
    return m.resize((n, n), Image.LANCZOS)


def enhance(img):
    img = ImageEnhance.Contrast(img).enhance(1.10)
    img = ImageEnhance.Color(img).enhance(1.16)
    img = ImageEnhance.Brightness(img).enhance(1.07)
    img = img.filter(ImageFilter.UnsharpMask(radius=1.1, percent=115, threshold=3))
    return img


def rounded_square(n, circle_img):
    """深色径向渐变圆角方底 + 居中圆形图案，桌面/任务栏更稳。"""
    yy, xx = np.mgrid[0:n, 0:n]
    d = np.sqrt(((xx - n / 2) / (n / 2)) ** 2 + ((yy - n / 2) / (n / 2)) ** 2) / 1.414
    d = np.clip(d, 0, 1)[..., None]
    inner = np.array([20, 31, 62], dtype=np.float32)
    outer = np.array([6, 9, 20], dtype=np.float32)
    grad = inner * (1 - d) + outer * d
    arr = np.concatenate([grad, np.full((n, n, 1), 255, dtype=np.float32)], axis=2).astype(np.uint8)
    base = Image.fromarray(arr, "RGBA")
    base.putalpha(rounded_mask(n, 0.225))
    d2 = ImageDraw.Draw(base)
    d2.rounded_rectangle((2, 2, n - 3, n - 3), radius=int(n * 0.225),
                         outline=(120, 160, 235, 70), width=max(2, n // 200))
    k = int(n * 0.87)
    art = circle_img.resize((k, k), Image.LANCZOS)
    base.alpha_composite(art, ((n - k) // 2, (n - k) // 2))
    return base


def save_set(name, master):
    master.save(OUT / ("%s-master.png" % name))
    master.resize((256, 256), Image.LANCZOS).save(OUT / ("%s-256.png" % name))
    for s in SIZES:
        master.resize((s, s), Image.LANCZOS).save(PNG_DIR / ("%s-%d.png" % (name, s)))
    master.save(OUT / ("%s.ico" % name), format="ICO",
                sizes=[(s, s) for s in SIZES])


def main():
    img = Image.open(SRC).convert("RGB")
    # 水印在圆盘之外，仍先做像素修复，保证方底版本也不残留
    img = feather_patch(img, (478, 0, 638, 54), (478, 588, 638, 642))
    img = enhance(img.crop(BOX))
    circle = img.convert("RGBA")
    circle.putalpha(circle_mask(BOX[2] - BOX[0]))
    save_set("yinyang", circle)
    save_set("yinyang-rounded", rounded_square(600, circle))

    for p in sorted(OUT.glob("*.ico")):
        with Image.open(p) as ic:
            print("%-28s ico sizes=%s" % (p.name, sorted(ic.info.get("sizes", []))))
    print("png count =", len(list(PNG_DIR.glob("*.png"))))
    print("output:", OUT)


if __name__ == "__main__":
    main()
