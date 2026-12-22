# -*- coding: utf-8 -*-
"""生成「无限符号 ∞」图标 SVG（按原图几何与配色矢量重绘）。

原图：浅灰径向底 + 深灰切带式 ∞（约 #3c3c3a），带宽/外径约 0.22，中心一条上升斜带，
两个环的内臂各有一处平切断口。
产出: assets/icons/infinity.svg（浅灰方底，主版）、infinity-dark.svg（深色方底备选）、
      infinity-plain.svg（透明底仅符号）。
配合 tools/render_svg.py 渲染为 PNG + ICO。
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

# 几何参数（256 坐标）：外半径 50、带宽 28、中心线半径 36、环心 (78,128)/(178,128)
PATH = ("M106.4,105.8 A36,36 0 1,0 103.9,153.0 "
        "L152.1,103.0 A36,36 0 1,1 149.6,150.2")


def svg(theme):
    if theme == "light":
        bg = ('<radialGradient id="qiBg" cx="50%" cy="46%" r="78%">'
              '<stop offset="0%" stop-color="#fafbfc"/><stop offset="55%" stop-color="#eef0f2"/>'
              '<stop offset="100%" stop-color="#d7dae0"/></radialGradient>')
        ink = ('<linearGradient id="qiInk" x1="0" y1="0" x2="0" y2="1">'
               '<stop offset="0%" stop-color="#494a4e"/><stop offset="100%" stop-color="#35363a"/></linearGradient>')
        rect = ('  <rect x="1" y="1" width="254" height="254" rx="56" fill="url(#qiBg)"/>\n'
                '  <rect x="1.5" y="1.5" width="253" height="253" rx="55.5" fill="none" '
                'stroke="#000000" stroke-opacity=".12" stroke-width="2"/>\n')
        stroke = "url(#qiInk)"
    elif theme == "dark":
        bg = ('<radialGradient id="qiBg" cx="50%" cy="44%" r="80%">'
              '<stop offset="0%" stop-color="#262932"/><stop offset="100%" stop-color="#111318"/></radialGradient>')
        ink = ('<linearGradient id="qiInk" x1="0" y1="0" x2="0" y2="1">'
               '<stop offset="0%" stop-color="#f4f5f7"/><stop offset="100%" stop-color="#cfd3da"/></linearGradient>')
        rect = ('  <rect x="1" y="1" width="254" height="254" rx="56" fill="url(#qiBg)"/>\n'
                '  <rect x="1.5" y="1.5" width="253" height="253" rx="55.5" fill="none" '
                'stroke="#ffffff" stroke-opacity=".10" stroke-width="2"/>\n')
        stroke = "url(#qiInk)"
    else:  # plain：透明底，仅符号，略放大
        bg = ink = ""
        rect = ""
        stroke = "#3b3c40"
    defs = "  <defs>\n    %s\n    %s\n  </defs>\n" % (bg, ink) if bg or ink else ""
    scale = ('  <g transform="translate(128,128) scale(1.14) translate(-128,-128)">\n' if theme == "plain" else "")
    end = "  </g>\n" if scale else ""
    path = ('    <path d="%s" fill="none" stroke="%s" stroke-width="28" '
            'stroke-linecap="butt" stroke-linejoin="round"/>' % (PATH, stroke))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" '
            'width="256" height="256">\n' + defs + rect + scale + path + "\n" + end + "</svg>\n")


def main():
    for name, theme in [("infinity", "light"), ("infinity-dark", "dark"), ("infinity-plain", "plain")]:
        p = OUT / (name + ".svg")
        p.write_text(svg(theme), encoding="utf-8")
        print("wrote", p)


if __name__ == "__main__":
    main()
