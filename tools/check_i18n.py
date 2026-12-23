# -*- coding: utf-8 -*-
"""英文模式（默认语言）界面文案自检：遍历主要页面/弹窗，列出仍残留中文的文本节点。

用法: .venv/Scripts/python.exe tools/check_i18n.py [http://127.0.0.1:18766] [--zh]
      默认以英文（English）全新上下文打开；--zh 则以简体中文打开用于对照。
演示数据中的任务名/设备名/文件名（工作文档、家的笔记本等）属于用户数据，不在翻译范围。
"""
import re
import sys
from playwright.sync_api import sync_playwright

BASE = next((a for a in sys.argv[1:] if a.startswith("http")), "http://127.0.0.1:18766")
MODE_ZH = "--zh" in sys.argv

SRC_TEXT = """() => {
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  let n; while (n = w.nextNode()) { const t = n.nodeValue.trim(); if (/[\\u4e00-\\u9fff]/.test(t)) out.push(t); }
  document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => {
    for (const a of ['title', 'placeholder', 'aria-label']) {
      const v = el.getAttribute(a); if (v && /[\\u4e00-\\u9fff]/.test(v)) out.push('@' + a + ': ' + v);
    }
  });
  return out;
}"""


def main():
    found = {}
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale=("zh-CN" if MODE_ZH else "en-US"))
        if MODE_ZH:
            ctx.add_init_script("try{localStorage.setItem('qs.lang','zh-CN')}catch(e){}")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append("PAGEERROR: %s" % e))
        page.on("console", lambda m: errors.append("CONSOLE %s: %s" % (m.type, m.text)) if m.type == "error" else None)

        def grab(tag):
            for t in page.evaluate(SRC_TEXT):
                found.setdefault(t, set()).add(tag)

        def goto(route, ms=2200):
            page.goto(BASE + "/#/" + route, wait_until="domcontentloaded")
            page.wait_for_timeout(ms)

        def modal(selector, tag, after=None):
            try:
                page.locator(selector).first.click(timeout=3000)
                page.wait_for_timeout(600)
                grab(tag)
                if after:
                    after()
                page.keyboard.press("Escape")
                page.wait_for_timeout(300)
            except Exception as e:  # noqa: BLE001
                print("skip", tag, type(e).__name__)

        for route in ["dashboard", "devices", "activity", "settings"]:
            goto(route)
            grab(route)

        goto("task/work-docs", 2600)
        grab("task")
        modal('#topActions button[data-act="task-menu"]', "task-menu")
        modal("#newTaskBtn", "newtask")

        goto("devices", 1800)
        def dev_typing():
            page.fill("#dId", "ABC"); page.wait_for_timeout(400); grab("add-device-bad")
            page.fill("#dId", "MFZWI3D-BONSGYC-YLTMRWG-C43ENR5-QXGZDMM-FZWI3DP-BONSGYY-LTMRWAD")
            page.wait_for_timeout(400); grab("add-device-ok")
        modal('#topActions button[data-act="add-device"]', "add-device", dev_typing)
        try:
            page.locator('button[data-act="copy"]').first.click(timeout=3000)
            page.wait_for_timeout(500); grab("toast")
        except Exception as e:  # noqa: BLE001
            print("skip toast", type(e).__name__)

        goto("dashboard", 1600)
        def del_confirm():
            try:
                page.locator('#modalRoot button[data-act="folder-delete"]').first.click(timeout=3000)
                page.wait_for_timeout(600); grab("delete-confirm")
            except Exception as e:  # noqa: BLE001
                print("skip delete-confirm", type(e).__name__)
        modal("#content button[data-act=\"task-menu\"]", "row-menu", del_confirm)

        missing = page.evaluate("window.__i18nMissing || []")
        b.close()

    print("=== residual CJK (%d) ===" % len(found))
    for k in sorted(found, key=lambda x: (-len(x), x)):
        print("%-72s %s" % (k[:70].replace("\n", " "), ",".join(sorted(found[k]))))
    print("=== __i18nMissing (%d) ===" % len(missing))
    for m in sorted(set(missing)):
        print(" -", m)
    if errors:
        print("=== console errors ===")
        print("\n".join(errors[:10]))
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
