# -*- coding: utf-8 -*-
"""生成「星空太极」极简矢量图标（扁平化、小尺寸友好）。

产出: assets/icons/taiji-flat.svg / taiji-flat-rounded.svg
再配合 tools/render_svg.py 光栅化为 PNG + ICO。
"""
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

DARK_HALF = "M128,10 a118,118 0 0,1 0,236 a59,59 0 0,1 0,-118 a59,59 0 0,0 0,-118 z"
rnd = random.Random(20261222)


def stars(n, seed_shift, opacity_range, r_range):
    r = random.Random(20261222 + seed_shift)
    out = []
    for _ in range(n):
        x = r.uniform(12, 244)
        y = r.uniform(12, 244)
        if (x - 128) ** 2 + (y - 128) ** 2 > 116 ** 2:
            continue
        rad = r.uniform(*r_range)
        op = r.uniform(*opacity_range)
        out.append('<circle cx="%.1f" cy="%.1f" r="%.2f" fill="#ffffff" opacity="%.2f"/>'
                   % (x, y, rad, op))
        if rad > 1.6 and r.random() < 0.35:  # 十字星芒
            k = rad * 3.4
            out.append('<path d="M%.1f,%.1f v%.1f M%.1f,%.1f h%.1f" stroke="#ffffff" '
                       'stroke-width="0.7" opacity="%.2f" stroke-linecap="round"/>'
                       % (x, y - k, k * 2, x - k, y, k * 2, op * 0.55))
    return "\n    ".join(out)


DEFS = """  <defs>
    <radialGradient id="disc" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#12244c"/><stop offset="70%" stop-color="#0a1734"/>
      <stop offset="100%" stop-color="#050a18"/>
    </radialGradient>
    <linearGradient id="lightHalf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1d4a92"/><stop offset="55%" stop-color="#123773"/>
      <stop offset="100%" stop-color="#0a2050"/>
    </linearGradient>
    <radialGradient id="blueGlow"><stop offset="0%" stop-color="#e8f5ff" stop-opacity=".95"/>
      <stop offset="22%" stop-color="#78c2ff" stop-opacity=".75"/>
      <stop offset="52%" stop-color="#2f7de0" stop-opacity=".38"/>
      <stop offset="100%" stop-color="#2f7de0" stop-opacity="0"/></radialGradient>
    <radialGradient id="goldGlow"><stop offset="0%" stop-color="#fffbe0" stop-opacity=".98"/>
      <stop offset="24%" stop-color="#ffd84a" stop-opacity=".85"/>
      <stop offset="55%" stop-color="#f5a90c" stop-opacity=".38"/>
      <stop offset="100%" stop-color="#f5a90c" stop-opacity="0"/></radialGradient>
    <linearGradient id="square" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#162242"/><stop offset="100%" stop-color="#060a16"/>
    </linearGradient>
    <clipPath id="discClip"><circle cx="128" cy="128" r="118"/></clipPath>
    <clipPath id="darkClip"><path d="__DARK_HALF__"/></clipPath>
    <clipPath id="lightClip"><circle cx="128" cy="128" r="118"/></clipPath>
  </defs>""".replace("__DARK_HALF__", DARK_HALF)


def art():
    """圆盘内的全部图形，供圆版与方底版复用。"""
    return """  <g>
    <circle cx="128" cy="128" r="118" fill="url(#disc)"/>
    <g clip-path="url(#discClip)">
      <g transform="translate(0,256) scale(1,-1)">
        <circle cx="128" cy="128" r="118" fill="url(#lightHalf)"/>
        <path d="%s" fill="#060c1e"/>
        <g clip-path="url(#darkClip)">
          <circle cx="150" cy="96" r="96" fill="#0c1836" opacity=".55"/>
          %s
        </g>
        <g clip-path="url(#lightClip)" opacity=".55">
          %s
        </g>
      </g>
      <circle cx="128" cy="70" r="46" fill="url(#blueGlow)"/>
      <circle cx="128" cy="70" r="10" fill="#dcefff"/>
      <circle cx="128" cy="70" r="5.5" fill="#ffffff"/>
      <circle cx="128" cy="186" r="50" fill="url(#goldGlow)"/>
      <circle cx="128" cy="186" r="11" fill="#ffe066"/>
      <circle cx="128" cy="186" r="6" fill="#fffbe8"/>
    </g>
    <circle cx="128" cy="128" r="118" fill="none" stroke="#9dc2ff" stroke-opacity=".42" stroke-width="2"/>
    <circle cx="128" cy="128" r="114" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="1"/>
  </g>""" % (DARK_HALF, stars(120, 1, (0.35, 0.95), (0.5, 2.1)),
               stars(30, 2, (0.15, 0.45), (0.4, 1.2)))


def build():
    head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">\n'
    round_svg = head + DEFS + "\n" + art() + "\n</svg>\n"
    (OUT / "taiji-flat.svg").write_text(round_svg, encoding="utf-8")

    square_svg = (head + DEFS + "\n"
                  + '  <rect x="1" y="1" width="254" height="254" rx="56" fill="url(#square)"/>\n'
                  + '  <rect x="1.5" y="1.5" width="253" height="253" rx="55.5" fill="none" '
                    'stroke="#9dc2ff" stroke-opacity=".28" stroke-width="2"/>\n'
                  + '  <g transform="translate(16,16) scale(0.875)">\n' + art() + "\n  </g>\n</svg>\n")
    (OUT / "taiji-flat-rounded.svg").write_text(square_svg, encoding="utf-8")
    print("wrote", OUT / "taiji-flat.svg", OUT / "taiji-flat-rounded.svg")


if __name__ == "__main__":
    build()
