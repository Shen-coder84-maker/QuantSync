# -*- coding: utf-8 -*-
"""同步应用图标（无限符号 ∞ · 深色方底）到 assets/icon.ico 与 assets/icon.png。

图标源文件由 tools/make_icon_infinity.py 与 tools/render_svg.py 生成于 assets/icons/，
本脚本只负责把选定方案复制为打包入口文件，供 build.py / PyInstaller 使用。
"""
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "icons"
ICON_NAME = "infinity-dark"


def main():
    ico = SRC / (ICON_NAME + ".ico")
    png = SRC / (ICON_NAME + "-256.png")
    if not ico.exists() or not png.exists():
        print("缺少图标源文件 %s.{ico,png}，请先运行 tools/make_icon_svg.py 与 tools/render_svg.py" % ICON_NAME)
        return 1
    out_dir = ROOT / "assets"
    out_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ico, out_dir / "icon.ico")
    shutil.copy2(png, out_dir / "icon.png")
    print("icon written: assets/icon.ico (%d bytes), assets/icon.png (%d bytes)"
          % ((out_dir / "icon.ico").stat().st_size, (out_dir / "icon.png").stat().st_size))
    return 0


if __name__ == "__main__":
    sys.exit(main())
