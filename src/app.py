# -*- coding: utf-8 -*-
"""
QuantSync —— 桌面外壳
--------------------------------
职责：
  1. 以“绿色便携”方式管理随包的 syncthing.exe（数据目录固定在程序目录下的 data/）
  2. 首次运行自动生成配置并做便携化改造（随机本机端口、关闭自动升级/遥测/自动开浏览器）
  3. 启动本地 HTTP 服务：托管自研前端 UI + 反向代理 Syncthing REST API（自动注入 API Key）
     + /shell/jobs/* 任务与本地文件夹同步引擎（源 → 目标，支持本机不同文件夹）
  4. 用系统 Edge/Chrome 的「应用模式」呈现独立窗口界面，退出时优雅关闭守护进程
"""
import argparse
import ctypes
import datetime
import http.server
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path
from socketserver import ThreadingMixIn

try:
    from jobs import JobStore
except ImportError:  # 源码模式：src 目录不在 sys.path 时按包路径补一次
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from jobs import JobStore

APP_NAME = "QuantSync"
APP_VERSION = "1.0.0"
MUTEX_NAME = "Local\\QuantSync.SingleInstance"

IS_WIN = os.name == "nt"
CREATE_NO_WINDOW = 0x08000000 if IS_WIN else 0
FROZEN = getattr(sys, "frozen", False)


# --------------------------------------------------------------------------- #
# 路径
# --------------------------------------------------------------------------- #
def app_root() -> Path:
    if FROZEN:
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent.parent


def resolve_paths(data_dir_override=None):
    root = app_root()
    if FROZEN:
        ui_dir = root / "ui"
        st_exe = root / "syncthing" / "syncthing.exe"
    else:
        ui_dir = root / "src" / "ui"
        st_exe = root / "dist" / "QuantSync" / "syncthing" / "syncthing.exe"
    data_dir = Path(data_dir_override).resolve() if data_dir_override else (root / "data")
    return {"root": root, "ui": ui_dir, "st_exe": st_exe, "data": data_dir}


# --------------------------------------------------------------------------- #
# Syncthing 守护进程管理
# --------------------------------------------------------------------------- #
class SyncthingDaemon:
    def __init__(self, exe: Path, data_dir: Path):
        self.exe = exe
        self.data_dir = data_dir
        self.config_path = data_dir / "config.xml"
        self.log_path = data_dir / "log.txt"
        self.proc = None
        self.api_key = ""
        self.port = 0
        self.my_id = ""
        self._log_handle = None

    # ---- 配置读写 -------------------------------------------------------- #
    @staticmethod
    def _set_tag(block: str, tag: str, value: str) -> str:
        """在 XML 片段 block 内设置 <tag>value</tag>，不存在则追加到末尾。"""
        pattern = re.compile(r"(<%s>)[^<]*(</%s>)" % (tag, tag))
        if pattern.search(block):
            return pattern.sub(lambda m: m.group(1) + value + m.group(2), block, count=1)
        return block + "\n        <%s>%s</%s>" % (tag, value, tag)

    def _patch_config(self, port: int):
        cfg = self.config_path.read_text(encoding="utf-8")

        # 1) GUI 只监听本机回环 + 固定端口（由外壳代理访问，官方 Web GUI 不直接暴露）
        gui_m = re.search(r"<gui\b[^>]*>.*?</gui>", cfg, re.S)
        if not gui_m:
            raise RuntimeError("config.xml 中未找到 <gui> 配置段")
        gui_block = gui_m.group(0)
        gui_block = re.sub(r"<address>[^<]*</address>", "<address>127.0.0.1:%d</address>" % port, gui_block, count=1)
        gui_block = self._set_tag(gui_block, "theme", "default")
        cfg = cfg[: gui_m.start()] + gui_block + cfg[gui_m.end():]

        # 2) 便携化改造：关闭自动升级 / 崩溃上报 / 使用统计 / 启动浏览器
        opt_m = re.search(r"<options>.*?</options>", cfg, re.S)
        if opt_m:
            opt_block = opt_m.group(0)
            opt_block = self._set_tag(opt_block, "startBrowser", "false")
            opt_block = self._set_tag(opt_block, "autoUpgradeIntervalH", "0")
            opt_block = self._set_tag(opt_block, "crashReportingEnabled", "false")
            opt_block = self._set_tag(opt_block, "urAccepted", "-1")
            cfg = cfg[: opt_m.start()] + opt_block + cfg[opt_m.end():]

        self.config_path.write_text(cfg, encoding="utf-8")

        key_m = re.search(r"<apikey>([^<]+)</apikey>", cfg)
        id_m = re.search(r'<device id="([^"]+)"', cfg)
        if not key_m or not id_m:
            raise RuntimeError("config.xml 缺少 apikey 或本机 device id")
        self.api_key = key_m.group(1).strip()
        self.my_id = id_m.group(1).strip()

    @staticmethod
    def _pick_port(preferred=8384, span=30) -> int:
        for p in range(preferred, preferred + span):
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            try:
                s.bind(("127.0.0.1", p))
                return p
            except OSError:
                continue
            finally:
                s.close()
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
        s.close()
        return port

    # ---- 生命周期 -------------------------------------------------------- #
    def ensure_config(self):
        self.data_dir.mkdir(parents=True, exist_ok=True)
        if not self.config_path.exists():
            r = subprocess.run(
                [str(self.exe), "generate", "--home", str(self.data_dir)],
                cwd=str(self.exe.parent), creationflags=CREATE_NO_WINDOW,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60,
            )
            if not self.config_path.exists():
                raise RuntimeError("生成同步内核初始配置失败：%s" % r.stdout.decode("utf-8", "replace")[-400:])
        self.port = self._pick_port()
        self._patch_config(self.port)

    def start(self, wait=30):
        self.ensure_config()
        args = [
            str(self.exe), "serve",
            "--home", str(self.data_dir),
            "--no-browser", "--no-restart",
            "--log-file", str(self.log_path),
            "--log-max-old-files", "1", "--log-max-size", "4194304",
        ]
        self.proc = subprocess.Popen(
            args, cwd=str(self.exe.parent), creationflags=CREATE_NO_WINDOW,
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        deadline = time.time() + wait
        while time.time() < deadline:
            if self.proc.poll() is not None:
                tail = ""
                try:
                    tail = self.log_path.read_text(encoding="utf-8", errors="replace")[-600:]
                except OSError:
                    pass
                raise RuntimeError("同步内核启动失败（退出码 %s）\n%s" % (self.proc.returncode, tail))
            try:
                self.api("GET", "/rest/system/status", timeout=2)
                break
            except Exception:
                time.sleep(0.35)
        else:
            raise RuntimeError("等待同步内核就绪超时")
        # 对已有旧配置再次强调隐私/升级开关（幂等）
        try:
            self.api("PATCH", "/rest/config/options", {
                "autoUpgradeIntervalH": 0, "crashReportingEnabled": False,
                "urAccepted": -1, "startBrowser": False,
            })
        except Exception:
            pass
        return self

    def stop(self):
        if self.proc is None:
            return
        try:
            self.api("POST", "/rest/system/shutdown", timeout=3)
        except Exception:
            pass
        try:
            self.proc.wait(timeout=8)
        except Exception:
            try:
                self.proc.kill()
                self.proc.wait(timeout=4)
            except Exception:
                pass
        self.proc = None

    # ---- 上游 REST 调用 --------------------------------------------------- #
    @property
    def base(self) -> str:
        return "http://127.0.0.1:%d" % self.port

    def api(self, method: str, path: str, body=None, timeout=8):
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method=method,
                                     headers={"X-API-Key": self.api_key,
                                              "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw.strip() else None


# --------------------------------------------------------------------------- #
# 本地 HTTP 服务：静态 UI + /api 反代 + /shell 外壳能力
# --------------------------------------------------------------------------- #
class ThreadingHTTPServer(ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address):
        # 浏览器窗口关闭 / 刷新时连接被中断属于正常现象，不打印堆栈
        exc = sys.exc_info()[1]
        if isinstance(exc, (ConnectionError, TimeoutError, OSError)):
            return
        super().handle_error(request, client_address)


MIME = {".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
        ".ico": "image/x-icon", ".json": "application/json; charset=utf-8",
        ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8"}


class AppServer:
    def __init__(self, ctx: dict, port: int = 0):
        self.ctx = ctx  # paths, daemon, window(optional), debug
        outer = self

        class Handler(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, *a):
                pass

            # ---- helpers ----
            def _send(self, code, body: bytes, ctype="application/json; charset=utf-8", extra=None):
                self.send_response(code)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                if extra:
                    for k, v in extra.items():
                        self.send_header(k, v)
                self.end_headers()
                if body:
                    try:
                        self.wfile.write(body)
                    except OSError:
                        pass  # 对端已关闭连接（窗口关闭/长轮询被取消）

            def _json(self, code, obj):
                self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

            def _read_json(self):
                n = int(self.headers.get("Content-Length") or 0)
                if not n:
                    return {}
                try:
                    return json.loads(self.rfile.read(n).decode("utf-8"))
                except Exception:
                    return {}

            # ---- routing ----
            def do_GET(self):
                if self.path.startswith("/api/"):
                    return self._proxy()
                if self.path.startswith("/shell/"):
                    return self._shell("GET")
                return self._static()

            def do_POST(self):
                if self.path.startswith("/api/"):
                    return self._proxy()
                if self.path.startswith("/shell/"):
                    return self._shell("POST")
                self._json(404, {"error": "not found"})

            def do_PATCH(self):
                if self.path.startswith("/api/"):
                    return self._proxy()
                self._json(404, {"error": "not found"})

            def do_PUT(self):
                if self.path.startswith("/api/"):
                    return self._proxy()
                self._json(404, {"error": "not found"})

            def do_DELETE(self):
                if self.path.startswith("/api/"):
                    return self._proxy()
                self._json(404, {"error": "not found"})

            # ---- static ui ----
            def _static(self):
                path = urllib.parse.urlparse(self.path).path
                if path in ("/", ""):
                    path = "/index.html"
                rel = path.lstrip("/")
                ui_dir = outer.ctx["paths"]["ui"].resolve()
                target = (ui_dir / rel).resolve()
                if not str(target).startswith(str(ui_dir)) or not target.is_file():
                    target = ui_dir / "index.html"  # SPA 回退
                try:
                    data = target.read_bytes()
                except OSError:
                    return self._json(404, {"error": "ui not found"})
                self._send(200, data, MIME.get(target.suffix.lower(), "application/octet-stream"))

            # ---- reverse proxy to syncthing ----
            def _proxy(self):
                d: SyncthingDaemon = outer.ctx["daemon"]
                n = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(n) if n else None
                url = d.base + self.path[4:]  # 去掉 /api 前缀
                req = urllib.request.Request(url, data=body, method=self.command, headers={
                    "X-API-Key": d.api_key,
                    "Content-Type": self.headers.get("Content-Type", "application/json"),
                    "Accept": "application/json",
                })
                try:
                    with urllib.request.urlopen(req, timeout=50) as r:
                        data = r.read()
                        self._send(r.status, data, r.headers.get("Content-Type", "application/json"))
                except urllib.error.HTTPError as e:
                    data = e.read()
                    self._send(e.code, data, e.headers.get("Content-Type", "text/plain; charset=utf-8"))
                except Exception as e:  # 守护进程被关闭 / 尚未就绪
                    self._json(502, {"error": "daemon unreachable: %s" % e})

            # ---- shell abilities ----
            def _shell(self, method):
                route = urllib.parse.urlparse(self.path).path[len("/shell/"):]
                body = self._read_json() if method == "POST" else {}
                paths = outer.ctx["paths"]
                if route == "info":
                    return self._json(200, {
                        "appName": APP_NAME, "appVersion": APP_VERSION,
                        "dataDir": str(paths["data"]), "logFile": str(paths["data"] / "log.txt"),
                        "uiDir": str(paths["ui"]), "port": d_port if (d_port := outer.ctx["daemon"].port) else 0,
                        "frozen": FROZEN,
                    })
                if route == "open":
                    p = body.get("path") or ""
                    if not p:
                        return self._json(400, {"error": "缺少路径"})
                    try:
                        if not os.path.exists(p):
                            return self._json(404, {"error": "路径不存在：%s" % p})
                        os.startfile(p)  # noqa: S606 - Windows 资源管理器打开
                        return self._json(200, {"ok": True})
                    except Exception as e:
                        return self._json(500, {"error": str(e)})
                if route == "list-local":
                    try:
                        return self._json(200, list_local_dir(body.get("root") or "", body.get("path") or ""))
                    except Exception as e:
                        return self._json(400, {"error": str(e), "entries": []})
                if route == "pick-folder":
                    try:
                        owner = 0
                        if IS_WIN:
                            try:
                                owner = ctypes.windll.user32.FindWindowW(None, APP_NAME) or 0
                            except Exception:
                                owner = 0
                        p = pick_folder(body.get("current") or "", owner)
                        return self._json(200, {"path": p})
                    except Exception as e:
                        return self._json(500, {"error": str(e)})
                # ---- 任务（Job）与本地同步引擎 ----
                if route.startswith("jobs/"):
                    store = outer.ctx["jobs"]
                    sub = route[len("jobs/"):]
                    try:
                        if sub == "list" and method == "GET":
                            return self._json(200, {"jobs": store.public(), "status": store.status_all(),
                                                   "summary": store.summaries()})
                        if sub == "save" and method == "POST":
                            return self._json(200, {"ok": True, "job": store.upsert(body)})
                        if sub == "delete" and method == "POST":
                            store.delete(body.get("id") or "")
                            return self._json(200, {"ok": True})
                        if sub == "pause" and method == "POST":
                            return self._json(200, {"ok": True, "job": store.set_paused(
                                body.get("id") or "", bool(body.get("paused")))})
                        if sub == "tree" and method == "POST":
                            return self._json(200, store.tree(body.get("id") or "",
                                                              body.get("path") or "",
                                                              body.get("deviceID") or ""))
                        if sub == "analyze" and method == "POST":
                            return self._json(200, store.analyze(body.get("id") or ""))
                        if sub == "sync" and method == "POST":
                            return self._json(200, store.sync(body.get("id") or "", body.get("keys")))
                        if sub == "status" and method == "GET":
                            return self._json(200, {"status": store.status_all()})
                    except Exception as e:
                        return self._json(400, {"error": str(e)})
                    return self._json(404, {"error": "unknown jobs route"})

                if route == "quit":
                    self._json(200, {"ok": True})
                    threading.Thread(target=outer.quit, daemon=True).start()
                    return
                if route == "restart-daemon":
                    try:
                        d = outer.ctx["daemon"]
                        d.stop()
                        d.start()
                        return self._json(200, {"ok": True, "port": d.port})
                    except Exception as e:
                        return self._json(500, {"error": str(e)})
                if route == "open-browser":
                    url = body.get("url") or ""
                    if url.startswith(outer.url):
                        webbrowser.open(url)
                        self._json(200, {"ok": True})
                        return
                    return self._json(400, {"error": "bad url"})
                self._json(404, {"error": "unknown shell route"})

        self.httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        self.port = self.httpd.server_address[1]
        self.url = "http://127.0.0.1:%d/" % self.port
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)

    def start(self):
        self.thread.start()
        return self

    def stop(self):
        try:
            self.httpd.shutdown()
            self.httpd.server_close()
        except Exception:
            pass

    def quit(self):
        self.ctx["quit_event"].set()
        cb = self.ctx.get("stop_browser")
        if cb:
            try:
                cb()
            except Exception:
                pass


def list_local_dir(root: str, rel: str):
    """列出某个同步任务本地目录的「一层」内容，供任务详情页左侧文件清单使用。

    rel 为以 / 分隔的相对路径（相对任务根目录）；返回值同样使用 / 分隔，
    便于前端与 Syncthing 的远端索引路径（也用 /）直接对照。
    """
    root_abs = os.path.abspath(root)
    rel = (rel or "").replace("\\", "/").strip("/")
    parts = [p for p in rel.split("/") if p and p not in (".", "..")]
    target = os.path.abspath(os.path.join(root_abs, *parts)) if parts else root_abs
    norm_root = os.path.normcase(root_abs)
    norm_target = os.path.normcase(target)
    if norm_target != norm_root and not norm_target.startswith(norm_root + os.sep):
        raise ValueError("路径超出任务根目录")
    out = {"ok": True, "root": root_abs, "path": "/".join(parts),
           "parent": "/".join(parts[:-1]), "exists": os.path.isdir(target), "entries": []}
    if not out["exists"]:
        return out
    # Syncthing 内部标记不展示（远端索引里也没有这些条目，避免误判为「仅本地」）
    skip = {".stfolder", ".stignore", ".stversions"}
    try:
        names = os.listdir(target)
    except OSError as e:
        return {"ok": False, "error": str(e), "path": "/".join(parts), "entries": []}
    for name in names:
        if name in skip or name.startswith("~syncthing~"):
            continue
        p = os.path.join(target, name)
        try:
            st = os.stat(p)
        except OSError:
            continue
        is_dir = os.path.isdir(p)
        try:
            mtime = datetime.datetime.fromtimestamp(st.st_mtime).isoformat()
        except (OSError, ValueError, OverflowError):
            mtime = ""
        out["entries"].append({"name": name, "isDir": is_dir,
                              "size": 0 if is_dir else st.st_size,
                              "mtime": mtime, "path": "/".join(parts + [name])})
    out["entries"].sort(key=lambda e: (not e["isDir"], e["name"].lower()))
    return out


def _pick_folder_com(owner, title: str, initial: str = ""):
    """Vista+ 原生文件夹选择框（IFileDialog + FOS_PICKFOLDERS），纯 ctypes 实现。"""
    import ctypes
    from ctypes import POINTER, byref, c_void_p, c_uint, c_int, c_long, c_wchar_p, c_wchar, Structure
    from ctypes.wintypes import HWND, LPWSTR, LPCWSTR

    ole32 = ctypes.windll.ole32
    ole32.CoInitializeEx(None, 0x2)  # COINIT_APARTMENTTHREADED
    try:
        class GUID(Structure):
            _fields_ = [("Data1", c_uint), ("Data2", ctypes.c_ushort), ("Data3", ctypes.c_ushort), ("Data4", ctypes.c_ubyte * 8)]

        def guid(s):
            import uuid
            u = uuid.UUID(s)
            g = GUID()
            g.Data1, g.Data2, g.Data3 = u.fields[0], u.fields[1], u.fields[2]
            for i, b in enumerate(u.bytes[8:]):
                g.Data4[i] = b
            return g

        CLSID_FileOpenDialog = guid("DC1C5A9C-E88A-4DDE-A5A1-60F82A20AEF7")
        IID_IFileDialog = guid("42f85136-DB7E-439C-85F1-E4075D135FC8")
        IID_IShellItem = guid("43826D1E-E718-42EE-BC55-A1E261C37BFE")
        dialog = c_void_p()
        hr = ole32.CoCreateInstance(byref(CLSID_FileOpenDialog), None, 1, byref(IID_IFileDialog), byref(dialog))
        if hr != 0 or not dialog.value:
            return None, False

        def call(ptr, index, restype, argtypes, *args):
            vtbl = ctypes.cast(ptr, POINTER(POINTER(c_void_p))).contents
            fn = ctypes.WINFUNCTYPE(restype, c_void_p, *argtypes)(vtbl[index])
            return fn(ptr, *args)

        FOS_PICKFOLDERS, FOS_FORCEFILESYSTEM, FOS_PATHMUSTEXIST, FOS_NOCHANGEDIR = 0x20, 0x40, 0x800, 0x8
        opts = c_uint(0)
        if call(dialog, 10, c_long, [POINTER(c_uint)], byref(opts)) == 0:  # GetOptions
            call(dialog, 9, c_long, [c_uint], opts.value | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM | FOS_PATHMUSTEXIST | FOS_NOCHANGEDIR)  # SetOptions
        call(dialog, 17, c_long, [LPCWSTR], title)  # SetTitle

        # 初始目录（存在时）
        try:
            if initial and os.path.isdir(initial):
                item = c_void_p()
                if ctypes.windll.shell32.SHCreateItemFromParsingName(initial, None, byref(IID_IShellItem), byref(item)) == 0 and item.value:
                    call(dialog, 12, c_long, [c_void_p], item)  # SetFolder
                    call(item, 2, ctypes.c_ulong, [])  # Release
        except Exception:
            pass

        hr = call(dialog, 3, c_long, [HWND], owner or None)  # IModalWindow::Show
        result = None
        if hr == 0:
            item = c_void_p()
            if call(dialog, 20, c_long, [POINTER(c_void_p)], byref(item)) == 0 and item.value:  # GetResult
                name_ptr = c_wchar_p()
                if call(item, 5, c_long, [c_int, POINTER(c_wchar_p)], 0x80058000, byref(name_ptr)) == 0 and name_ptr.value:
                    result = name_ptr.value  # SIGDN_FILESYSPATH
                    ole32.CoTaskMemFree(name_ptr)
                call(item, 2, ctypes.c_ulong, [])
        call(dialog, 2, ctypes.c_ulong, [])  # Release
        return result, True
    finally:
        ole32.CoUninitialize()


def _pick_folder_legacy(owner, title: str, initial: str = ""):
    """回退方案：经典 SHBrowseForFolder 目录树对话框。"""
    import ctypes
    from ctypes import c_void_p, c_uint, c_int, c_wchar_p
    from ctypes.wintypes import HWND, LPWSTR, LPCWSTR

    class BROWSEINFO(ctypes.Structure):
        _fields_ = [("hwndOwner", HWND), ("pidlRoot", c_void_p), ("pszDisplayName", LPWSTR),
                    ("lpszTitle", LPCWSTR), ("ulFlags", c_uint), ("lpfn", c_void_p),
                    ("lParam", c_void_p), ("iImage", c_int)]

    shell32 = ctypes.windll.shell32
    ole32 = ctypes.windll.ole32
    ole32.CoInitializeEx(None, 0x2)
    try:
        buf = ctypes.create_unicode_buffer(260)
        bi = BROWSEINFO()
        bi.hwndOwner = owner or None
        bi.pszDisplayName = buf
        bi.lpszTitle = title
        bi.ulFlags = 0x0001 | 0x0010 | 0x0040  # ONLYFS | EDITBOX | NEWDIALOGSTYLE
        shell32.SHBrowseForFolderW.restype = c_void_p
        shell32.SHBrowseForFolderW.argtypes = [ctypes.POINTER(BROWSEINFO)]
        pidl = shell32.SHBrowseForFolderW(ctypes.byref(bi))
        if not pidl:
            return None
        path = ctypes.create_unicode_buffer(32768)
        ok = shell32.SHGetPathFromIDListW(c_void_p(pidl), path)
        ole32.CoTaskMemFree(c_void_p(pidl))
        return path.value if ok else None
    finally:
        ole32.CoUninitialize()


def pick_folder(current: str = "", owner: int = 0):
    """调用系统原生文件夹选择框（不依赖 tkinter，供 /shell/pick-folder 在工作线程中调用）。"""
    title = "选择要同步的文件夹"
    try:
        path, ok = _pick_folder_com(owner, title, current)
        if ok:
            return os.path.normpath(path) if path else None
    except Exception:
        pass
    try:
        path = _pick_folder_legacy(owner, title, current)
        return os.path.normpath(path) if path else None
    except Exception:
        return None


# --------------------------------------------------------------------------- #
# Windows 小工具
# --------------------------------------------------------------------------- #
def message_box(text: str, title: str = APP_NAME, error: bool = False):
    if IS_WIN:
        try:
            ctypes.windll.user32.MessageBoxW(0, text, title, 0x10 if error else 0x40)
        except Exception:
            pass
    print(text, file=sys.stderr)


def acquire_single_instance() -> bool:
    if not IS_WIN:
        return True
    k32 = ctypes.windll.kernel32
    k32.CreateMutexW.restype = ctypes.c_void_p
    handle = k32.CreateMutexW(None, False, MUTEX_NAME)
    if not handle:
        return True
    return k32.GetLastError() != 183  # ERROR_ALREADY_EXISTS


def find_browser():
    """定位系统已安装的 Edge / Chrome（用于承载独立应用窗口）。"""
    if not IS_WIN:
        return None
    import winreg
    cands = []
    for exe in ("msedge.exe", "chrome.exe"):
        for root in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
            try:
                with winreg.OpenKey(root, r"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths" + "\\" + exe) as k:
                    p = winreg.QueryValue(k, None).strip('"')
                    if p:
                        cands.append(p)
            except OSError:
                pass
    env = os.environ
    for p in (
        r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe",
        r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe",
        r"%LocalAppData%\Microsoft\Edge\Application\msedge.exe",
        r"%ProgramFiles%\Google\Chrome\Application\chrome.exe",
        r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe",
        r"%LocalAppData%\Google\Chrome\Application\chrome.exe",
    ):
        cands.append(os.path.expandvars(p))
    for c in cands:
        if c and os.path.isfile(c):
            return Path(c)
    return None


def list_app_windows(title: str):
    """枚举标题匹配、由 Chromium 内核承载的可见顶层窗口（Chrome_WidgetWin_1）。"""
    try:
        from ctypes import wintypes as wt
        u32 = ctypes.windll.user32
        found = []
        EnumProc = ctypes.WINFUNCTYPE(ctypes.c_bool, wt.HWND, wt.LPARAM)

        def cb(hwnd, lp):
            if not u32.IsWindowVisible(hwnd):
                return True
            buf = ctypes.create_unicode_buffer(256)
            u32.GetWindowTextW(hwnd, buf, 256)
            if buf.value == title:
                cls = ctypes.create_unicode_buffer(128)
                u32.GetClassNameW(hwnd, cls, 128)
                if "Chrome_WidgetWin" in cls.value:
                    found.append(hwnd)
            return True

        u32.EnumWindows(EnumProc(cb), 0)
        return found
    except Exception:
        return []


# --------------------------------------------------------------------------- #
# 启动流程
# --------------------------------------------------------------------------- #
def boot(paths: dict, port: int = 0):
    daemon = SyncthingDaemon(paths["st_exe"], paths["data"])
    daemon.start()
    jobs = JobStore(paths["data"], daemon)
    ctx = {"paths": paths, "daemon": daemon, "jobs": jobs, "window": None,
           "quit_event": threading.Event()}
    try:
        server = AppServer(ctx, port=port).start()
    except Exception:
        daemon.stop()
        raise
    ctx["server"] = server
    return ctx, server


def run_selftest(out_file: str, paths: dict):
    """无界面自检：供打包后的 exe 验证 守护进程 + 代理 + 前端资源 是否正常。"""
    result = {"ok": False, "time": time.strftime("%Y-%m-%d %H:%M:%S")}
    ctx = None
    try:
        ctx, server = boot(paths)
        d = ctx["daemon"]
        req = urllib.request.Request(server.url + "api/rest/system/version")
        with urllib.request.urlopen(req, timeout=8) as r:
            ver = json.loads(r.read().decode("utf-8"))
        with urllib.request.urlopen(server.url, timeout=8) as r:
            html = r.read().decode("utf-8")
        with urllib.request.urlopen(server.url + "shell/info", timeout=8) as r:
            info = json.loads(r.read().decode("utf-8"))
        with urllib.request.urlopen(server.url + "shell/jobs/list", timeout=8) as r:
            jobs = json.loads(r.read().decode("utf-8"))
        result.update({
            "ok": True, "version": ver.get("version"), "longVersion": ver.get("longVersion"),
            "myID": d.my_id, "guiPort": d.port, "uiPort": server.port,
            "uiHasTitle": "QuantSync" in html, "dataDir": info.get("dataDir"),
            "jobs": len(jobs.get("jobs") or []), "frozen": FROZEN,
        })
    except Exception as e:
        result["error"] = repr(e)
    finally:
        try:
            if ctx:
                ctx["daemon"].stop()
                ctx["server"].stop()
        except Exception:
            pass
    Path(out_file).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if result.get("ok") else 1


def run_serve(port: int, paths: dict):
    """仅启动本地服务（不弹窗），用于开发调试/截图。"""
    ctx, server = boot(paths, port=port or 0)
    print("READY " + server.url, flush=True)
    print("DAEMON " + ctx["daemon"].base + " key=" + ctx["daemon"].api_key, flush=True)
    try:
        while True:
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    finally:
        ctx["daemon"].stop()
        server.stop()
    return 0


def run_gui(paths: dict, debug: bool = False):
    """
    桌面模式：
      同步内核 + 本地 UI/API 服务 由本进程托管；
      界面由系统 Edge / Chrome 的「应用模式（--app）」独立窗口呈现
      （无标签页、无地址栏，使用程序私有的浏览器配置目录保存在 data/browser 下）。
      窗口关闭 → 自动优雅停止守护进程 → 进程退出。
    """
    ctx, server = boot(paths)
    browser = find_browser()
    if not browser:
        ctx["daemon"].stop()
        server.stop()
        raise RuntimeError("未找到 Microsoft Edge 或 Google Chrome。\n本程序使用系统浏览器的“应用模式”独立窗口呈现界面，请安装 Edge 后重试。")

    profile = paths["data"] / "browser"
    profile.mkdir(parents=True, exist_ok=True)

    # 依据屏幕大小选择窗口尺寸（默认 1280×860）
    try:
        sw = ctypes.windll.user32.GetSystemMetrics(0)
        sh = ctypes.windll.user32.GetSystemMetrics(1)
    except Exception:
        sw, sh = 1920, 1080
    w = max(1000, min(1280, sw - 120))
    h = max(700, min(860, sh - 140))

    args = [
        str(browser),
        "--app=" + server.url,
        "--window-size=%d,%d" % (w, h),
        "--user-data-dir=" + str(profile),
        "--no-first-run", "--no-default-browser-check",
        "--disable-sync", "--no-service-autorun", "--hide-crash-restore-bubble",
        "--disable-features=msEdgeSidebarV2,msEdgeTranslate",
    ]
    if debug:
        args.append("--auto-open-devtools-for-tabs")
    proc = subprocess.Popen(args, cwd=str(browser.parent), stdin=subprocess.DEVNULL,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def stop_browser():
        for hwnd in list_app_windows(APP_NAME):
            try:
                ctypes.windll.user32.PostMessageW(ctypes.c_void_p(hwnd), 0x0010, 0, 0)  # WM_CLOSE
            except Exception:
                pass

    ctx["stop_browser"] = stop_browser
    ctx["quit_event"].clear()

    seen = False
    deadline = time.time() + 45
    try:
        while True:
            time.sleep(0.6)
            wins = list_app_windows(APP_NAME)
            if wins:
                seen = True
            if ctx["quit_event"].is_set():
                break
            if seen and not wins:
                break  # 用户关闭了界面窗口
            if not seen and time.time() > deadline:
                stop_browser()
                raise RuntimeError("等待界面窗口超时（浏览器可能被安全软件拦截）")
    finally:
        try:
            stop_browser()
        except Exception:
            pass
        time.sleep(0.4)
        if proc.poll() is None:
            try:
                proc.terminate()
            except Exception:
                pass
        try:
            ctx["daemon"].stop()
        finally:
            server.stop()
    return 0


def main():
    parser = argparse.ArgumentParser(prog="QuantSync", add_help=True)
    parser.add_argument("--selftest", metavar="OUT_JSON", help="无界面自检并把结果写入文件")
    parser.add_argument("--serve", type=int, metavar="PORT", help="仅启动本地 HTTP 服务（调试）")
    parser.add_argument("--data-dir", help="覆盖数据目录（调试/多实例）")
    parser.add_argument("--debug", action="store_true", help="开启界面调试（自动打开开发者工具）")
    args = parser.parse_args()

    paths = resolve_paths(args.data_dir)

    if args.selftest:
        return run_selftest(args.selftest, paths)
    if args.serve is not None:
        return run_serve(args.serve, paths)
    if not FROZEN and "--serve" not in sys.argv and not IS_WIN:
        return run_serve(0, paths)

    if not acquire_single_instance():
        message_box("QuantSync 已经在运行中。\n请切换到已打开的窗口。", APP_NAME)
        return 0

    if not paths["st_exe"].exists():
        message_box("未找到内置的 syncthing.exe：\n%s\n\n请确认程序目录完整（syncthing 子目录不能删除）。" % paths["st_exe"], APP_NAME, error=True)
        return 1

    try:
        return run_gui(paths, debug=args.debug)
    except Exception as e:  # 启动失败给出可读提示
        detail = "%s" % e
        try:
            log_tail = (paths["data"] / "log.txt").read_text(encoding="utf-8", errors="replace")[-800:]
            detail += "\n\n--- log.txt 最后 800 字 ---\n" + log_tail
        except Exception:
            pass
        message_box("启动失败：\n" + detail, APP_NAME, error=True)
        return 1


if __name__ == "__main__":
    sys.exit(main())
