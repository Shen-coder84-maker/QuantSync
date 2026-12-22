# -*- coding: utf-8 -*-
"""开发期界面验证：用本机 Edge（Playwright 通道）无头打开控制台并截图，同时输出控制台报错。
用法：shot.py <url> <输出文件> [宽度] [高度] [full]
（界面为单一浅色主题，不再接受主题参数。）"""
import sys
from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
width = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
height = int(sys.argv[4]) if len(sys.argv) > 4 else 860
full = len(sys.argv) > 5 and sys.argv[5] == "full"

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--hide-scrollbars"])
    ctx = b.new_context(viewport={"width": width, "height": height}, device_scale_factor=1,
                        color_scheme="light", locale="zh-CN")
    page = ctx.new_page()
    msgs = []
    page.on("console", lambda m: msgs.append("%s: %s" % (m.type, m.text)) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: msgs.append("PAGEERROR: %s" % e))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_timeout(2600)
    page.screenshot(path=out, full_page=full)
    print("\n".join(msgs[:25]) or "no console errors")
    b.close()
