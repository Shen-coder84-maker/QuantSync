# -*- coding: utf-8 -*-
"""开发期端到端验证：真实驱动界面完成 任务清单 / 源·目标双栏 / 本地文件夹同步 /
勾选差异项 / 新建任务 / 任务管理 / 设备 / 设置 等操作，并直接校验本地引擎 API。"""
import os, sys, time, json, shutil, urllib.request
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:18765"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "shots")
results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + (" | " + str(extra) if extra and not cond else ""))


def req(method, path, body=None, prefix=""):
    r = urllib.request.Request(BASE + prefix + path, method=method,
                               data=(json.dumps(body).encode() if body is not None else None),
                               headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=30) as resp:
        t = resp.read().decode()
    return json.loads(t) if t.strip() else None


def api(method, path, body=None):
    return req(method, "/api" + path, body)


def shell(method, path, body=None):
    return req(method, "/shell/" + path, body)


def jobs():
    return shell("GET", "jobs/list")["jobs"]


def wait_done(jid, limit=30):
    for _ in range(limit):
        s = shell("GET", "jobs/status")["status"].get(jid) or {}
        if not s.get("running"):
            return s
        time.sleep(0.3)
    return {}


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--hide-scrollbars"])
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="zh-CN")
    # 主回归沿用简体中文界面（保持原有中文断言）；英文默认语言在下方独立上下文验证
    ctx.add_init_script("try{localStorage.setItem('qs.lang','zh-CN')}catch(e){}")
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))

    # ---------- 1. 侧边栏任务清单 + 源/目标 Job 列表 ----------
    page.goto(BASE + "/#/dashboard")
    page.wait_for_timeout(2600)
    page.screenshot(path=os.path.join(SHOTS, "dashboard-full.png"), full_page=True)
    check("窗口/页面标题为 QuantSync", page.title() == "QuantSync")
    check("侧栏品牌名为 QuantSync", page.inner_text(".brand-name").strip() == "QuantSync")
    check("界面无旧软件名", "Syncthing 便携版" not in page.content())
    check("已移除深色模式（无 data-theme）", page.get_attribute("html", "data-theme") is None)
    jlist = jobs()
    items = page.locator("#taskList .task-item")
    check("侧栏任务清单数量与后端一致", items.count() == len(jlist), (items.count(), len(jlist)))
    check("新建任务按钮存在", page.locator("#newTaskBtn").count() == 1)
    check("主任务框内无新建任务按钮", page.locator('.job-toolbar button[data-act="add-folder"]').count() == 0 and
          page.locator('.job-empty button[data-act="add-folder"]').count() == 0)
    check("Job 表头为源/目标文件夹", all(x in page.inner_text(".job-thead") for x in
          ["源文件夹", "方向", "目标文件夹"]) and "左侧" not in page.inner_text(".job-thead") and "右侧" not in page.inner_text(".job-thead"))
    jrows = page.locator(".job-row")
    check("Job 行数与任务一致", jrows.count() == len(jlist), (jrows.count(), len(jlist)))
    check("每行显示方向箭头", page.locator(".job-row .dir-ico").count() == len(jlist))
    check("每行有分析与同步按钮", page.locator('.job-row button[data-act="analyze-task"]').count() == len(jlist) and
          page.locator('.job-row button[data-act="sync-task"]').count() == len(jlist))
    check("主工具栏含全部分析/全部同步", page.locator('.job-toolbar button[data-act="analyze-all"]').count() == 1 and
          page.locator('.job-toolbar button[data-act="sync-all"]').count() == 1)
    check("底部状态栏存在", page.locator("#jobStatusBar").count() == 1)
    check("任务行显示源与目标路径", "工作文档" in page.inner_text(".job-row") and "目标-工作文档" in page.inner_text(".job-row"))
    check("任务清单标注目标类型", "本机文件夹" in page.inner_text("#taskList") and "远端设备" in page.inner_text("#taskList"))
    check("副标题说明不限局域网", "局域网/互联网" in page.inner_text("#pageSub"))

    # ---------- 2. 打开任务：左源 / 右目标 双栏 ----------
    page.locator('#taskList .task-item[data-id="work-docs"]').click()
    page.wait_for_timeout(2300)
    page.screenshot(path=os.path.join(SHOTS, "task.png"))
    check("路由进入任务详情", "#/task/work-docs" in page.url, page.url)
    check("任务摘要显示源/目标", "工作文档" in page.inner_text("#taskSummary") and
          "源 ↔ 目标" in page.inner_text("#taskSummary") and
          "目标-工作文档" in page.inner_text("#taskSummary"))
    check("左右双栏均存在", page.locator(".file-pane[data-side='local']").count() == 1 and
          page.locator(".file-pane[data-side='remote']").count() == 1)
    check("左栏标题为源文件夹", "源文件夹" in page.inner_text(".file-pane[data-side='local'] .pane-name"))
    check("右栏标题为目标文件夹", "目标文件夹" in page.inner_text(".file-pane[data-side='remote'] .pane-name"))
    lrows = page.locator("#pane-body-local .file-row").count()
    rrows = page.locator("#pane-body-remote .file-row").count()
    check("源文件夹清单有数据", lrows >= 4, lrows)
    check("目标文件夹清单有数据", rrows >= 4, rrows)
    kinds = page.evaluate("""() => { const m = {}; document.querySelectorAll('#pane-body-local .file-row').forEach(r => { const n = r.querySelector('.file-name'); const ic = r.querySelector('.file-ico'); if (n) m[n.textContent.trim()] = ic ? ic.dataset.kind : ''; }); return m; }""")
    check("文件预览图标按类型区分", kinds.get("2026年度规划.docx") == "file-text" and kinds.get("预算表.xlsx") == "sheet" and kinds.get("会议纪要") == "folder", kinds)
    check("清单含文件名与大小", "2026年度规划.docx" in page.inner_text("#pane-body-local") and
          "146 KB" in page.inner_text("#pane-body-local"))
    check("双栏列头", page.locator(".file-colhead").count() == 2 and "修改时间" in page.inner_text(".file-colhead"))
    check("结果行带复选框", page.locator("#pane-body-local .fcheck").count() >= 4)
    check("结果状态列显示", "已一致" in page.inner_text("#pane-body-local"))
    check("任务头含分析/同步", page.locator('#taskSummary button[data-act="analyze-task"]').count() == 1 and
          page.locator('#taskSummary button[data-act="sync-task"]').count() == 1)
    _ts = page.inner_text("#taskSummary")
    check("任务头显示源/目标与方向", "源" in _ts and "目标" in _ts and "↔" in _ts and "左侧" not in _ts and "右侧" not in _ts)
    check("底部分析状态栏", page.locator("#taskStatusBar").count() == 1 and
          "全选差异项" in page.inner_text("#taskStatusBar"))

    # ---------- 3. 目录联动导航 ----------
    page.locator('#pane-body-local .file-row.dir', has_text="客户合同").click()
    page.wait_for_timeout(1500)
    check("源端面包屑进入子目录", "客户合同" in page.inner_text("#crumbs-local"))
    check("目标端面包屑联动", "客户合同" in page.inner_text("#crumbs-remote"))
    check("目标端展示子目录内容", "合同模板.docx" in page.inner_text("#pane-body-remote"))
    page.screenshot(path=os.path.join(SHOTS, "task-subdir.png"))
    page.fill("#search-local", "模板")
    page.wait_for_timeout(250)
    check("本地搜索保留匹配行", page.locator("#pane-body-local .file-row:visible").count() == 1)
    page.fill("#search-local", "不存在的名字xyz")
    page.wait_for_timeout(250)
    check("无匹配时隐藏全部行", page.locator("#pane-body-local .file-row:visible").count() == 0)
    page.fill("#search-local", "")
    page.locator('button[data-act="pane-up"][data-side="local"]').click()
    page.wait_for_timeout(1400)
    check("返回上级后回到根目录", "客户合同" in page.inner_text("#pane-body-local") and
          "根目录" in page.inner_text("#crumbs-local"))

    # ---------- 4. 差异标记 + 真实本地同步（勾选同步） ----------
    src = os.path.join(ROOT, "devdata", "demo", "工作文档")
    dst = os.path.join(ROOT, "devdata", "demo", "目标-工作文档")
    f1, f2 = os.path.join(src, "仅源端-A.txt"), os.path.join(src, "仅源端-B.txt")
    t1, t2 = os.path.join(dst, "仅源端-A.txt"), os.path.join(dst, "仅源端-B.txt")
    for f in (f1, f2, t1, t2):
        if os.path.exists(f):
            os.remove(f)
    try:
        with open(f1, "w", encoding="utf-8") as fp: fp.write("marker A")
        with open(f2, "w", encoding="utf-8") as fp: fp.write("marker B")
        page.locator('button[data-act="pane-refresh"][data-side="local"]').click()
        page.wait_for_timeout(1400)
        tag = page.locator("#pane-body-local .file-tag.only-local")
        check("源独有文件被标记", tag.count() >= 2 and "源独有" in tag.first.inner_text(),
              page.inner_text("#pane-body-local")[:300])
        page.screenshot(path=os.path.join(SHOTS, "task-diff.png"))
        check("差异项显示动作列", page.locator("#pane-body-local .file-act.only-local").count() >= 2)
        check("动作文案为复制到目标", "复制到目标" in page.inner_text("#pane-body-local"))
        # 只勾选一个差异项 → 同步所选 → 验证只有这一项被复制
        page.locator('#pane-body-local .file-row', has_text="仅源端-A.txt").locator(".fcheck").check()
        page.wait_for_timeout(250)
        check("勾选单项生效", page.locator("#pane-body-local .fcheck:checked").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "task-selected.png"))
        page.locator('button[data-act="sync-selected"]').click()
        page.wait_for_timeout(2200)
        check("同步所选真实复制到目标", os.path.exists(t1) and not os.path.exists(t2),
              (os.path.exists(t1), os.path.exists(t2)))
        check("同步后差异收敛", page.locator("#pane-body-local .file-tag.only-local").count() == 1,
              page.inner_text("#pane-body-local")[:300])
        check("选择集自动清除", page.locator("#pane-body-local .fcheck:checked").count() == 0)
        # 全选差异项 → 同步所选 → 第二个文件也复制
        page.locator('button[data-act="select-diff"]').click()
        page.wait_for_timeout(300)
        check("全选差异项生效", page.locator("#pane-body-local .fcheck:checked").count() >= 1)
        page.locator('button[data-act="sync-selected"]').click()
        page.wait_for_timeout(2200)
        check("全部差异项复制完成", os.path.exists(t2) and
              page.locator("#pane-body-local .file-tag.only-local").count() == 0)
        # 分析：只比较差异，更新「上次分析」
        page.locator('#taskSummary button[data-act="analyze-task"]').click()
        page.wait_for_timeout(1600)
        check("分析后显示上次分析时间", "上次分析" in page.inner_text("#taskSummary") and
              "上次分析" in page.inner_text("#taskStatusBar"))
        page.locator('#taskSummary button[data-act="sync-task"]').click()
        page.wait_for_timeout(1600)
        page.evaluate("location.hash = '#/dashboard'")
        page.wait_for_timeout(1400)
        jt = " / ".join(page.locator(".job-time").all_inner_texts())
        check("同步时间回写到 Job 列表", "同步 " in jt and "分析 " in jt, jt[:160])
        page.evaluate("location.hash = '#/task/work-docs'")
        page.wait_for_timeout(1600)
    finally:
        for f in (f1, f2, t1, t2):
            if os.path.exists(f):
                os.remove(f)

    # ---------- 4b. 本地同步引擎 API：单向 / 双向 / 镜像 ----------
    tmp = os.path.join(ROOT, "devdata", "e2e-engine")
    s, t = os.path.join(tmp, "src"), os.path.join(tmp, "dst")
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(s); os.makedirs(t)
    try:
        with open(os.path.join(s, "a.txt"), "w", encoding="utf-8") as f: f.write("A")
        with open(os.path.join(t, "extra.txt"), "w", encoding="utf-8") as f: f.write("extra")
        j = shell("POST", "jobs/save", {"name": "引擎测试", "source": s, "targetType": "local",
                                        "targetPath": t, "direction": "to"})["job"]
        an = shell("POST", "jobs/analyze", {"id": j["id"]})
        check("分析返回差异汇总", an["summary"]["only-local"] == 1 and an["summary"]["only-remote"] == 1, an["summary"])
        r = shell("POST", "jobs/sync", {"id": j["id"]})
        st = wait_done(j["id"])
        check("单向同步复制源独有", r["started"] and st.get("copied") == 1 and os.path.exists(os.path.join(t, "a.txt")), st)
        check("单向同步不删除目标独有", os.path.exists(os.path.join(t, "extra.txt")))
        shell("POST", "jobs/save", {"id": j["id"], "name": "引擎测试", "source": s,
                                    "targetType": "local", "targetPath": t, "direction": "mirror"})
        shell("POST", "jobs/sync", {"id": j["id"]})
        st = wait_done(j["id"])
        check("镜像同步删除目标多余文件", st.get("deleted") == 1 and not os.path.exists(os.path.join(t, "extra.txt")), st)
        # 目录递归 + 勾选限定
        os.makedirs(os.path.join(s, "子目录"))
        with open(os.path.join(s, "子目录", "b.txt"), "w", encoding="utf-8") as f: f.write("B")
        with open(os.path.join(s, "c.txt"), "w", encoding="utf-8") as f: f.write("C")
        r = shell("POST", "jobs/sync", {"id": j["id"], "keys": ["local|子目录"]})
        st = wait_done(j["id"])
        check("勾选目录时递归复制子内容", os.path.exists(os.path.join(t, "子目录", "b.txt")), st)
        check("未勾选的差异项不被处理", not os.path.exists(os.path.join(t, "c.txt")))
        # 嵌套路径校验
        try:
            shell("POST", "jobs/save", {"name": "非法", "source": s,
                                        "targetType": "local", "targetPath": os.path.join(s, "子目录"),
                                        "direction": "to"})
            bad = {}
        except urllib.error.HTTPError as e:
            bad = json.loads(e.read().decode())
        check("拒绝源与目标嵌套", "error" in bad and "嵌套" in bad["error"], bad)
        shell("POST", "jobs/delete", {"id": j["id"]})
        check("删除任务后 jobs.json 不再包含", all(x["id"] != j["id"] for x in jobs()))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    # ---------- 5. 任务管理弹窗 ----------
    page.locator('#taskList .task-item[data-id="work-docs"] button[data-act="task-menu"]').click()
    page.wait_for_timeout(400)
    check("任务管理弹窗出现", page.locator("#modalRoot .task-menu-item").count() >= 6)
    check("可分别打开源与目标目录", page.locator('#modalRoot button[data-act="open-path"]').count() == 2)
    page.screenshot(path=os.path.join(SHOTS, "modal-task-menu.png"))
    page.locator('#modalRoot button[data-act="modal-close"]').last.click()
    page.wait_for_timeout(250)

    # ---------- 6. 新建任务（本机文件夹目标） ----------
    newdir = os.path.join(ROOT, "devdata", "e2e-新建测试")
    newtarget = os.path.join(ROOT, "devdata", "e2e-目标测试")
    shutil.rmtree(newtarget, ignore_errors=True)
    os.makedirs(newdir, exist_ok=True)
    with open(os.path.join(newdir, "说明.txt"), "w", encoding="utf-8") as f:
        f.write("e2e test file " * 100)
    page.click("#newTaskBtn")
    page.wait_for_timeout(450)
    check("新建任务弹窗出现", page.locator("#fSubmit").count() == 1 and "新建同步任务" in page.inner_text("#modalRoot"))
    check("默认目标类型为本机文件夹", "on" in (page.locator('.seg-btn[data-type="local"]').get_attribute("class") or ""))
    page.fill("#fLabel", "端到端测试")
    page.fill("#fPath", newdir)
    page.fill("#fTarget", newtarget)
    page.select_option("#fDirection", "mirror")
    page.wait_for_timeout(200)
    check("镜像模式显示删除风险提示", page.locator("#fMirrorWarn").is_visible())
    page.screenshot(path=os.path.join(SHOTS, "modal-new-task.png"))
    page.click("#fSubmit")
    page.wait_for_timeout(2200)
    nl = [x for x in jobs() if x["name"] == "端到端测试"]
    check("后端已保存新任务", len(nl) == 1, nl)
    check("任务方向与类型正确", bool(nl) and nl[0]["direction"] == "mirror" and nl[0]["targetPath"] == newtarget, nl)
    check("新建后自动打开任务详情", "#/task/" in page.url and page.locator("#taskSummary").count() == 1, page.url)
    check("新任务出现在侧栏清单", page.locator("#taskList .task-item", has_text="端到端测试").count() == 1)
    page.screenshot(path=os.path.join(SHOTS, "task-new-created.png"))
    check("新任务源清单可读", "说明.txt" in page.inner_text("#pane-body-local"))
    check("目标目录自动创建", os.path.isdir(newtarget))

    # 通过任务管理弹窗删除任务
    page.locator('#topActions button[data-act="task-menu"]').click()
    page.wait_for_timeout(350)
    page.locator('#modalRoot button[data-act="folder-delete"]').click()
    page.wait_for_timeout(350)
    check("删除任务确认框出现", page.locator("#cfOk").count() == 1)
    page.click("#cfOk")
    page.wait_for_timeout(1600)
    check("任务从清单移除", page.locator("#taskList .task-item", has_text="端到端测试").count() == 0)
    check("删除当前任务后回到总览", "#/dashboard" in page.url, page.url)
    shutil.rmtree(newtarget, ignore_errors=True)

    # ---------- 7. 设备页：添加设备 ----------
    page.goto(BASE + "/#/devices")
    page.wait_for_timeout(1400)
    page.click('#topActions button[data-act="add-device"]')
    page.wait_for_timeout(450)
    check("添加设备弹窗出现", page.locator("#dId").count() == 1)
    page.fill("#dId", "ABC-DEF")
    page.click("#dSubmit")
    page.wait_for_timeout(200)
    check("非法设备ID被拦截", "长度不正确" in page.inner_text("#dErr"), page.inner_text("#dErr"))
    raw = "AIR6LPZ7K4PTTVUXQSMUUCPQ5YWHOEDFIIQJUG777G2YQXXR5YD6AWQR"
    page.fill("#dId", raw.lower())
    page.wait_for_timeout(200)
    check("ID 位数实时提示", "格式正确" in page.inner_text("#dIdHint"), page.inner_text("#dIdHint"))
    page.fill("#dName", "测试用手机")
    page.screenshot(path=os.path.join(SHOTS, "modal-device-filled.png"))
    page.click("#dSubmit")
    page.wait_for_timeout(1500)
    check("新设备出现在列表", "测试用手机" in page.inner_text("#content"))
    devs = api("GET", "/rest/config/devices")
    newdev = [d for d in devs if d["name"] == "测试用手机"]
    check("后端已保存设备且 ID 规范化", len(newdev) == 1 and newdev[0]["deviceID"].startswith("AIR6LPZ-7K4PTTV-"), newdev[:1])
    page.locator("section.drow", has_text="测试用手机").locator('button[data-act="device-delete"]').click()
    page.wait_for_timeout(350)
    page.click("#cfOk")
    page.wait_for_timeout(1200)
    check("删除设备生效", "测试用手机" not in page.inner_text("#content"))

    # ---------- 8. 设置页：开关 / 改名 / 单主题 ----------
    page.goto(BASE + "/#/settings")
    page.wait_for_timeout(1600)
    sw = page.locator('button.switch[data-opt="localAnnounceEnabled"]')
    before = "on" in (sw.get_attribute("class") or "")
    sw.click()
    page.wait_for_timeout(1300)
    after = "on" in (page.locator('button.switch[data-opt="localAnnounceEnabled"]').get_attribute("class") or "")
    opt = api("GET", "/rest/config/options")
    check("切换局域网发现开关生效", before != after and opt["localAnnounceEnabled"] == after, (before, after, opt["localAnnounceEnabled"]))
    page.locator('button.switch[data-opt="localAnnounceEnabled"]').click()
    page.wait_for_timeout(1300)
    check("恢复局域网发现开关", api("GET", "/rest/config/options")["localAnnounceEnabled"] is True)
    page.fill("#setName", "设计部工作站")
    page.click('button[data-act="save-name"]')
    page.wait_for_timeout(1000)
    check("保存设备名称", [d for d in api("GET", "/rest/config/devices") if d["deviceID"] == api("GET", "/rest/system/status")["myID"]][0]["name"] == "设计部工作站")
    page.screenshot(path=os.path.join(SHOTS, "settings-full.png"), full_page=True)
    check("设置页无主题切换控件", page.locator('button[data-act="set-theme"]').count() == 0 and
          page.locator(".seg").count() == 0)
    check("设置页无「界面外观」项", "界面外观" not in page.inner_text("#content"))
    check("设置页显示 QuantSync 版本", "QuantSync v" in page.inner_text("#content"))

    # ---------- 9. 任务工作台截图 ----------
    page.goto(BASE + "/#/task/work-docs")
    page.wait_for_timeout(2400)
    page.screenshot(path=os.path.join(SHOTS, "task-full.png"))
    check("任务工作台正常", page.locator("#pane-body-local .file-row").count() >= 4)

    # ---------- 10. 界面稳定性（无闪烁） ----------
    page.evaluate("""() => {
      window.__mut = {content:0, taskList:0, daemonCard:0, summary:0};
      const o = new MutationObserver(ms => { window.__mut.content += ms.length; });
      o.observe(document.querySelector('#content'), {childList:true, subtree:true});
      const ids = [['taskList','taskList'],['daemonCard','daemonCard'],['taskSummary','summary']];
      for (const [id,key] of ids) {
        const el = document.getElementById(id);
        if (el) new MutationObserver(ms => { window.__mut[key] += ms.length; }).observe(el, {childList:true, subtree:true});
      }
    }""")
    page.wait_for_timeout(6000)
    mut = page.evaluate("window.__mut")
    check("6 秒内主内容区无 DOM 重建", mut["content"] == 0, mut)
    # daemonCard 允许少量运行时长/在线状态文本刷新（定点更新，非整页重建）
    check("6 秒内任务清单/任务头无重建，侧栏卡片仅定点刷新",
          mut["taskList"] == 0 and mut["summary"] == 0 and mut["daemonCard"] <= 4, mut)

    # ---------- 11. 活动页 + 页面切换 ----------
    page.goto(BASE + "/#/activity")
    page.wait_for_timeout(1400)
    page.locator('button.chip[data-filter="conn"]').click()
    page.wait_for_timeout(500)
    check("活动筛选可用", "active" in (page.locator('button.chip[data-filter="conn"]').get_attribute("class") or ""))
    for pg in ["dashboard", "devices", "activity", "settings"]:
        page.goto(BASE + "/#/" + pg)
        page.wait_for_timeout(650)
    check("全程无 JS 报错", len(errs) == 0, errs[:5])

    # ---------- 12. 界面语言：默认 English，设置页可切换并记住 ----------
    ectx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="en-US")
    ep = ectx.new_page()
    eerrs = []
    ep.on("console", lambda m: eerrs.append(m.type + ": " + m.text) if m.type == "error" else None)
    ep.on("pageerror", lambda e: eerrs.append("PAGEERROR: " + str(e)))
    ep.goto(BASE + "/#/dashboard")
    ep.wait_for_timeout(2400)
    check("默认语言为英文（首次打开）", ep.evaluate("document.documentElement.lang") == "en" and
          ep.inner_text("#pageTitle") == "Sync Tasks" and "New Task" in ep.inner_text(".sidebar") and
          "新建任务" not in ep.inner_text("body"))
    ep.goto(BASE + "/#/settings")
    ep.wait_for_timeout(1600)
    check("设置页含语言选项（English / 简体中文）",
          ep.locator("#langSelect option").count() == 2 and
          "English" in ep.inner_text("#langSelect") and "简体中文" in ep.inner_text("#langSelect"))
    ep.select_option("#langSelect", "zh-CN")
    ep.wait_for_function("document.documentElement.lang === 'zh-CN'", timeout=8000)
    ep.wait_for_timeout(600)
    check("切换语言后立即生效为简体中文", ep.inner_text("#pageTitle") == "设置" and
          "界面语言" in ep.inner_text("#content") and "Interface language" not in ep.inner_text("#content"))
    ep.reload()
    ep.wait_for_timeout(1600)
    check("语言选择刷新后保持（简体中文）", ep.inner_text("#pageTitle") == "设置")
    ep.select_option("#langSelect", "en")
    ep.wait_for_function("document.documentElement.lang === 'en'", timeout=8000)
    ep.wait_for_timeout(600)
    ep.reload()
    ep.wait_for_timeout(1600)
    check("切回 English 并持久化", ep.inner_text("#pageTitle") == "Settings" and
          ep.evaluate("document.documentElement.lang") == "en" and
          "Interface language" in ep.inner_text("#content"))
    ep.goto(BASE + "/#/task/work-docs")
    ep.wait_for_timeout(2400)
    ui_zh = ["源文件夹", "目标文件夹", "任务管理", "全选差异项", "同步所选", "正在读取文件清单", "新建任务"]
    ttxt = ep.inner_text("#content") + ep.inner_text(".sidebar") + ep.inner_text(".topbar")
    check("英文模式任务页无残留中文 UI 文案", all(x not in ttxt for x in ui_zh) and
          "Source folder" in ttxt and "Target folder" in ttxt)
    check("英文模式全程无 JS 报错", len(eerrs) == 0, eerrs[:5])
    ectx.close()
    b.close()

fail = [r for r in results if not r[1]]
print("\nTOTAL %d, PASS %d, FAIL %d" % (len(results), len(results) - len(fail), len(fail)))
sys.exit(1 if fail else 0)
