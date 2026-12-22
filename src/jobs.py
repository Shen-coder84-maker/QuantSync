# -*- coding: utf-8 -*-
"""
任务（Job）与同步引擎
--------------------------------------------------------------------------
模型：每个任务 = 「源文件夹（左）」→「目标文件夹（右）」

目标类型 targetType：
  local  —— 本机上的另一个文件夹。完全由本模块的文件同步引擎处理，
             不依赖网络、不限局域网，可在本机不同磁盘/目录之间同步。
  device —— 另一台 Syncthing 设备（局域网或互联网均可，按设备 ID 直连/中继）。
             由内置 Syncthing 内核负责传输，本模块只负责维护对应的 folder 配置。

方向 direction：
  to     单向：源 → 目标（只新增/覆盖，不删除目标多余文件）
  both   双向：源 ↔ 目标（较新者覆盖较旧者，不删除）
  mirror 镜像：源 → 目标，并删除目标中源端已不存在的文件
"""
import json
import os
import shutil
import threading
import time
from pathlib import Path

SKIP_NAMES = {".stfolder", ".stignore", ".stversions", ".DS_Store", "Thumbs.db"}
MAX_ITEMS = 60000
MTIME_TOLERANCE = 2.0  # 秒；FAT/NTFS 与索引时间戳精度差异


# --------------------------------------------------------------------------- #
# 文件系统工具
# --------------------------------------------------------------------------- #
def norm(p):
    s = str(p or "").strip().strip('"')
    if not s:
        return ""
    return os.path.normpath(os.path.abspath(s))


def is_within(child, parent):
    c, p = os.path.normcase(norm(child)), os.path.normcase(norm(parent))
    return c == p or c.startswith(p.rstrip(os.sep) + os.sep)


def rel_posix(rel):
    return str(rel or "").replace("\\", "/").strip("/")


def join_rel(root, rel):
    parts = [p for p in rel_posix(rel).split("/") if p and p not in (".", "..")]
    return os.path.join(root, *parts) if parts else root


def list_level(root, rel):
    """列出 root 下 rel 目录的一层内容（与 Syncthing 索引路径统一用 / 分隔）。"""
    root_abs = norm(root)
    rel = rel_posix(rel)
    parts = [p for p in rel.split("/") if p and p not in (".", "..")]
    target = os.path.normpath(os.path.join(root_abs, *parts)) if parts else root_abs
    if not is_within(target, root_abs):
        raise ValueError("路径超出文件夹根目录")
    out = {"ok": True, "root": root_abs, "path": "/".join(parts),
           "parent": "/".join(parts[:-1]), "exists": os.path.isdir(target), "entries": []}
    if not out["exists"]:
        return out
    try:
        names = os.listdir(target)
    except OSError as e:
        out["ok"] = False
        out["error"] = str(e)
        return out
    for name in names:
        if name in SKIP_NAMES or name.startswith("~syncthing~"):
            continue
        p = os.path.join(target, name)
        try:
            st = os.stat(p)
        except OSError:
            continue
        is_dir = os.path.isdir(p)
        out["entries"].append({
            "name": name, "isDir": is_dir,
            "size": 0 if is_dir else st.st_size,
            "mtime": st.st_mtime,
            "path": "/".join(parts + [name]),
        })
    out["entries"].sort(key=lambda e: (not e["isDir"], e["name"].lower()))
    return out


def walk(root):
    """递归扫描整棵树，返回 {相对路径: {isDir,size,mtime}}。"""
    out = {}
    root_abs = norm(root)
    if not os.path.isdir(root_abs):
        return out
    stack = [""]
    while stack:
        rel = stack.pop()
        cur = join_rel(root_abs, rel)
        try:
            names = os.listdir(cur)
        except OSError:
            continue
        for name in names:
            if name in SKIP_NAMES or name.startswith("~syncthing~"):
                continue
            r = (rel + "/" + name) if rel else name
            p = os.path.join(cur, name)
            try:
                st = os.stat(p)
            except OSError:
                continue
            is_dir = os.path.isdir(p)
            out[r] = {"isDir": is_dir, "size": 0 if is_dir else st.st_size, "mtime": st.st_mtime}
            if is_dir:
                stack.append(r)
            if len(out) >= MAX_ITEMS:
                return out
    return out


def diff_maps(src, dst):
    """全树差异：路径 -> 状态。"""
    status = {}
    for p in set(src) | set(dst):
        a, b = src.get(p), dst.get(p)
        if a and not b:
            status[p] = "only-local"       # 源独有
        elif b and not a:
            status[p] = "only-remote"      # 目标独有
        elif a["isDir"] != b["isDir"]:
            status[p] = "conflict"
        elif a["isDir"]:
            status[p] = "same"
        elif a["size"] != b["size"] or abs(a["mtime"] - b["mtime"]) > MTIME_TOLERANCE:
            status[p] = "changed"
        else:
            status[p] = "same"
    return status


def level_diff(analysis, prefix, dir_names):
    """把全树差异下钻到当前一层的每个条目（目录内有差异时标记 changed）。"""
    pre = rel_posix(prefix)
    base = pre + "/" if pre else ""
    out = {}
    for p, st in analysis.items():
        if st == "same" or not p.startswith(base):
            continue
        tail = p[len(base):]
        first = tail.split("/")[0]
        if not first:
            continue
        if "/" in tail:
            # 后代有差异 → 目录标记为「含差异」
            if out.get(first) in (None, "same"):
                out[first] = "changed"
        else:
            prev = out.get(first)
            if prev in (None, "same", "changed"):
                out[first] = st
    for d in dir_names:
        if d not in out:
            out[d] = "same"
    return out


def summarize(status):
    c = {"only-local": 0, "only-remote": 0, "changed": 0, "conflict": 0, "same": 0}
    for v in status.values():
        if v in c:
            c[v] += 1
    return c


def copy_path(src_root, dst_root, rel, src_info):
    """把 src_root/rel 复制到 dst_root/rel；目录递归创建/复制。"""
    s = join_rel(src_root, rel)
    d = join_rel(dst_root, rel)
    if src_info.get("isDir"):
        os.makedirs(d, exist_ok=True)
        return 0
    os.makedirs(os.path.dirname(d), exist_ok=True)
    shutil.copy2(s, d)
    return src_info.get("size") or 0


def remove_path(root, rel, info):
    d = join_rel(root, rel)
    if info.get("isDir"):
        if os.path.isdir(d):
            shutil.rmtree(d)
    elif os.path.isfile(d):
        os.remove(d)


# --------------------------------------------------------------------------- #
# 任务存储
# --------------------------------------------------------------------------- #
class JobStore:
    def __init__(self, data_dir: Path, daemon):
        self.path = Path(data_dir) / "jobs.json"
        self.daemon = daemon
        self.lock = threading.RLock()
        self.jobs = []
        self.analysis = {}   # id -> {"time": ts, "status": {...}, "src": {...}, "dst": {...}}
        self.progress = {}   # id -> 进度字典
        self._load()

    # ---- 持久化 ----
    def _load(self):
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
            jobs = data.get("jobs", []) if isinstance(data, dict) else data
        except Exception:
            jobs = []
        self.jobs = [self._normalize(j) for j in jobs if isinstance(j, dict) and j.get("id")]

    def _save(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps({"version": 2, "jobs": self.jobs}, ensure_ascii=False, indent=2), encoding="utf-8")
        tmp.replace(self.path)

    @staticmethod
    def _normalize(j):
        return {
            "id": str(j.get("id") or ""),
            "name": str(j.get("name") or j.get("id") or "未命名任务"),
            "source": norm(j.get("source") or ""),
            "targetType": j.get("targetType") if j.get("targetType") in ("local", "device") else "local",
            "targetPath": norm(j.get("targetPath") or ""),
            "deviceID": str(j.get("deviceID") or ""),
            "direction": j.get("direction") if j.get("direction") in ("to", "both", "mirror") else "to",
            "paused": bool(j.get("paused")),
            "createdAt": int(j.get("createdAt") or 0),
            "lastAnalyze": int(j.get("lastAnalyze") or 0),
            "lastSync": int(j.get("lastSync") or 0),
        }

    def get(self, jid):
        return next((j for j in self.jobs if j["id"] == jid), None)

    def folder_id(self, job):
        return "st-" + job["id"]

    # ---- 校验 ----
    @staticmethod
    def validate(payload, devices):
        name = str(payload.get("name") or "").strip()
        source = norm(payload.get("source") or "")
        ttype = payload.get("targetType")
        direction = payload.get("direction") or "to"
        if not name:
            raise ValueError("请填写任务名称")
        if not source or source in (".", os.sep):
            raise ValueError("请选择源文件夹")
        if not os.path.isdir(source):
            raise ValueError("源文件夹不存在或不可访问：" + source)
        if direction not in ("to", "both", "mirror"):
            raise ValueError("同步方向不合法")
        if ttype == "local":
            target = norm(payload.get("targetPath") or "")
            if not target or target in (".", os.sep):
                raise ValueError("请选择目标文件夹")
            if os.path.normcase(source) == os.path.normcase(target):
                raise ValueError("源文件夹与目标文件夹不能相同")
            if is_within(target, source) or is_within(source, target):
                raise ValueError("源文件夹与目标文件夹不能互相嵌套，否则会无限递归复制")
            return {"name": name, "source": source, "targetType": "local",
                    "targetPath": target, "deviceID": "", "direction": direction}
        if ttype == "device":
            did = str(payload.get("deviceID") or "").strip()
            if not did:
                raise ValueError("请选择目标设备（可先在「设备管理」中添加）")
            if did not in devices:
                raise ValueError("目标设备不在设备列表中，请先在「设备管理」中添加")
            return {"name": name, "source": source, "targetType": "device",
                    "targetPath": "", "deviceID": did, "direction": direction}
        raise ValueError("目标类型不合法")

    # ---- CRUD ----
    def upsert(self, payload):
        devices = self._device_ids()
        clean = self.validate(payload, devices)
        with self.lock:
            jid = str(payload.get("id") or "").strip()
            if jid:
                old = self.get(jid)
                if not old:
                    raise ValueError("任务不存在：" + jid)
                old.update(clean)
                job = old
            else:
                jid = "job-" + str(int(time.time() * 1000))[-9:]
                job = dict(clean, id=jid, paused=False, createdAt=int(time.time() * 1000),
                           lastAnalyze=0, lastSync=0)
                self.jobs.append(job)
            self._save()
            if job["targetType"] == "local":
                try:
                    self._ensure_target(job)
                except OSError as e:
                    raise ValueError("无法创建目标文件夹：%s" % e)
            self._sync_folder_config(job)
            return dict(job)

    def delete(self, jid):
        with self.lock:
            job = self.get(jid)
            if not job:
                raise ValueError("任务不存在")
            if job["targetType"] == "device":
                try:
                    self.daemon.api("DELETE", "/rest/config/folders/" + self.folder_id(job), timeout=5)
                except Exception:
                    pass
            self.jobs = [j for j in self.jobs if j["id"] != jid]
            self.analysis.pop(jid, None)
            self.progress.pop(jid, None)
            self._save()
            return True

    def set_paused(self, jid, paused):
        with self.lock:
            job = self.get(jid)
            if not job:
                raise ValueError("任务不存在")
            job["paused"] = bool(paused)
            self._save()
            if job["targetType"] == "device":
                try:
                    self.daemon.api("PATCH", "/rest/config/folders/" + self.folder_id(job),
                                    {"paused": bool(paused)}, timeout=5)
                except Exception:
                    pass
            return dict(job)

    def _device_ids(self):
        try:
            cfg = self.daemon.api("GET", "/rest/config", timeout=5)
            return {d.get("deviceID") for d in (cfg.get("devices") or [])}
        except Exception:
            return set()

    def _sync_folder_config(self, job):
        """device 型任务：确保 Syncthing 里有对应的 folder 配置。"""
        if job["targetType"] != "device":
            return
        fid = self.folder_id(job)
        st_type = {"to": "sendonly", "both": "sendreceive", "mirror": "sendonly"}[job["direction"]]
        body = {
            "id": fid, "label": job["name"], "path": job["source"], "type": st_type,
            "paused": job["paused"], "fsWatcherEnabled": True, "rescanIntervalS": 3600,
            "autoNormalize": True, "ignorePerms": True,
            "devices": [{"deviceID": x} for x in {self.daemon.my_id, job["deviceID"]} if x],
        }
        try:
            self.daemon.api("PATCH", "/rest/config/folders/" + fid, body, timeout=6)
        except Exception:
            try:
                self.daemon.api("POST", "/rest/config/folders", body, timeout=6)
                self.daemon.api("POST", "/rest/db/scan?folder=" + fid, timeout=6)
            except Exception as e:
                raise ValueError("创建远端设备同步配置失败：%s" % e)

    # ---- 对外数据 ----
    def public(self):
        with self.lock:
            return [dict(j) for j in self.jobs]

    def status_all(self):
        with self.lock:
            return {k: dict(v) for k, v in self.progress.items()}

    def summaries(self):
        """最近一次全树分析的差异汇总，供界面首屏直接显示。"""
        with self.lock:
            return {k: summarize(v["status"]) for k, v in self.analysis.items()}

    # ---- 分析 ----
    def analyze(self, jid):
        job = self.get(jid)
        if not job:
            raise ValueError("任务不存在")
        if job["targetType"] == "device":
            self.daemon.api("POST", "/rest/db/scan?folder=" + self.folder_id(job), timeout=10)
            with self.lock:
                job["lastAnalyze"] = int(time.time() * 1000)
                self._save()
            return {"ok": True, "device": True, "summary": {}, "time": job["lastAnalyze"]}
        self._ensure_target(job)
        src, dst = walk(job["source"]), walk(job["targetPath"])
        status = diff_maps(src, dst)
        with self.lock:
            self.analysis[jid] = {"time": time.time(), "status": status, "src": src, "dst": dst}
            job["lastAnalyze"] = int(time.time() * 1000)
            self._save()
        return {"ok": True, "device": False, "summary": summarize(status),
                "time": job["lastAnalyze"], "total": len(status)}

    def analysis_of(self, jid):
        with self.lock:
            return self.analysis.get(jid)

    def _ensure_target(self, job):
        if job["targetType"] == "local" and job["targetPath"]:
            os.makedirs(job["targetPath"], exist_ok=True)

    # ---- 目录树（双栏共用一次请求） ----
    def tree(self, jid, path, device_id=""):
        job = self.get(jid)
        if not job:
            raise ValueError("任务不存在")
        path = rel_posix(path)
        left = list_level(job["source"], path)
        right = self._target_level(job, path, device_id)
        left_names = [e["name"] for e in left.get("entries", [])]
        right_names = [e["name"] for e in right.get("entries", [])]
        names = set(left_names) | set(right_names)
        if job["targetType"] == "local":
            # 当前层级一律用实时磁盘比较，避免分析快照过期导致差异误判；
            # 分析快照只用于把「子目录内存在差异」下钻标记到目录行上。
            base = path + "/" if path else ""
            live = self._quick_diff(job, path)
            dmap = {n: live.get(base + n, "same") for n in names}
            a = self.analysis_of(jid)
            if a and time.time() - a["time"] < 120:
                for p, st in a["status"].items():
                    if st == "same" or not p.startswith(base):
                        continue
                    tail = p[len(base):]
                    if "/" in tail:
                        first = tail.split("/")[0]
                        if dmap.get(first) == "same":
                            dmap[first] = "changed"
        else:
            dmap = self._browse_diff(left, right, path)
        for e in left.get("entries", []):
            e["diff"] = dmap.get(e["name"], "same")
        for e in right.get("entries", []):
            e["diff"] = dmap.get(e["name"], "same")
        return {"ok": True, "local": left, "remote": right,
                "diff": dmap, "direction": job["direction"],
                "targetType": job["targetType"], "paused": job["paused"],
                "completion": self._completion(job, device_id)}

    def _quick_diff(self, job, prefix):
        """无缓存分析时，按当前层级即时比较两侧目录（不递归）。"""
        pre = rel_posix(prefix)
        a, b = list_level(job["source"], pre), list_level(job["targetPath"], pre)
        am = {e["name"]: e for e in a.get("entries", [])}
        bm = {e["name"]: e for e in b.get("entries", [])}
        base = pre + "/" if pre else ""
        out = {}
        for n in set(am) | set(bm):
            x, y = am.get(n), bm.get(n)
            if x and not y:
                s = "only-local"
            elif y and not x:
                s = "only-remote"
            elif x["isDir"] != y["isDir"]:
                s = "conflict"
            elif x["isDir"]:
                s = "same"
            elif x["size"] != y["size"] or abs(x["mtime"] - y["mtime"]) > MTIME_TOLERANCE:
                s = "changed"
            else:
                s = "same"
            out[base + n] = s
        return out

    @staticmethod
    def _browse_diff(left, right, prefix):
        """device 型任务：与 Syncthing 全局索引做层级比较。"""
        am = {e["name"]: e for e in left.get("entries", [])}
        bm = {e["name"]: e for e in right.get("entries", [])}
        base = rel_posix(prefix)
        base = base + "/" if base else ""
        out = {}
        for n in set(am) | set(bm):
            x, y = am.get(n), bm.get(n)
            if x and not y:
                s = "only-local"
            elif y and not x:
                s = "only-remote"
            elif x["isDir"] != y["isDir"]:
                s = "conflict"
            elif x["isDir"]:
                s = "same"
            elif x["size"] != y["size"]:
                s = "changed"
            else:
                s = "same"
            out[base + n] = s
        return out

    def _target_level(self, job, path, device_id):
        if job["targetType"] == "local":
            return list_level(job["targetPath"], path)
        fid = self.folder_id(job)
        q = "/rest/db/browse?folder=" + fid + "&levels=0"
        if rel_posix(path):
            q += "&prefix=" + rel_posix(path)
        try:
            raw = self.daemon.api("GET", q, timeout=10)
        except Exception as e:
            return {"ok": False, "root": "", "path": rel_posix(path), "exists": True,
                    "error": "读取远端索引失败：" + str(e), "entries": []}
        pre = rel_posix(path)
        base = pre + "/" if pre else ""
        entries = []
        for e in (raw or []):
            if e.get("name") in SKIP_NAMES:
                continue
            entries.append({
                "name": e.get("name", ""),
                "isDir": "DIRECTORY" in str(e.get("type") or ""),
                "size": int(e.get("size") or 0),
                "mtime": e.get("modTime") or 0,
                "path": base + e.get("name", ""),
            })
        entries.sort(key=lambda e: (not e["isDir"], e["name"].lower()))
        return {"ok": True, "root": "远端设备全局索引", "path": pre, "exists": True, "entries": entries}

    def _completion(self, job, device_id):
        if job["targetType"] != "device":
            return None
        did = device_id or job["deviceID"]
        try:
            r = self.daemon.api("GET", "/rest/db/completion?folder=" + self.folder_id(job) +
                                "&device=" + did, timeout=6)
            return r.get("completion") if isinstance(r, dict) else None
        except Exception:
            return None

    # ---- 同步 ----
    def sync(self, jid, keys=None):
        job = self.get(jid)
        if not job:
            raise ValueError("任务不存在")
        with self.lock:
            p = self.progress.get(jid)
            if p and p.get("running"):
                return {"ok": True, "started": False, "running": True, "total": p.get("total", 0)}
        if job["targetType"] == "device":
            return self._sync_device(job)
        self._ensure_target(job)
        src, dst = walk(job["source"]), walk(job["targetPath"])
        status = diff_maps(src, dst)
        chosen = None
        if keys:
            chosen = set()
            for k in keys:
                rel = rel_posix(str(k).split("|", 1)[-1])
                if not rel:
                    continue
                chosen.add(rel)
                for p in status:
                    if p.startswith(rel + "/"):
                        chosen.add(p)
        targets = [p for p, s in status.items()
                   if s != "same" and (chosen is None or p in chosen)]
        # 复制/新建按路径深度升序（先目录后文件），删除按深度降序
        targets.sort(key=lambda p: (p.count("/"), p.lower()))
        prog = {"running": True, "done": 0, "total": len(targets), "copied": 0,
                "deleted": 0, "skipped": 0, "bytes": 0, "errors": [],
                "startedAt": int(time.time() * 1000), "finishedAt": 0}
        with self.lock:
            self.progress[jid] = prog
            self.analysis[jid] = {"time": time.time(), "status": status, "src": src, "dst": dst}
        t = threading.Thread(target=self._run_local_sync, args=(jid, job, src, dst, status, targets, prog),
                             daemon=True)
        t.start()
        return {"ok": True, "started": True, "running": True, "total": len(targets)}

    def _sync_device(self, job):
        fid = self.folder_id(job)
        try:
            self.daemon.api("PATCH", "/rest/config/folders/" + fid, {"paused": False}, timeout=6)
        except Exception:
            pass
        try:
            self.daemon.api("POST", "/rest/db/scan?folder=" + fid, timeout=10)
        except Exception as e:
            raise ValueError("触发远端同步失败：" + str(e))
        with self.lock:
            job["lastSync"] = int(time.time() * 1000)
            self._save()
            self.progress[job["id"]] = {"running": False, "done": 0, "total": 0, "copied": 0,
                                        "deleted": 0, "skipped": 0, "bytes": 0, "errors": [],
                                        "startedAt": 0, "finishedAt": job["lastSync"], "device": True}
        return {"ok": True, "started": True, "device": True, "total": 0}

    def _run_local_sync(self, jid, job, src, dst, status, targets, prog):
        direction = job["direction"]
        sroot, droot = job["source"], job["targetPath"]
        deletes = []
        try:
            for p in targets:
                st = status.get(p, "same")
                try:
                    if st == "only-local" or (st == "changed" and direction in ("to", "mirror")):
                        prog["bytes"] += copy_path(sroot, droot, p, src[p])
                        prog["copied"] += 1
                    elif st == "changed" and direction == "both":
                        if src[p]["mtime"] >= dst[p]["mtime"]:
                            prog["bytes"] += copy_path(sroot, droot, p, src[p])
                        else:
                            prog["bytes"] += copy_path(droot, sroot, p, dst[p])
                        prog["copied"] += 1
                    elif st == "only-remote":
                        if direction == "both":
                            prog["bytes"] += copy_path(droot, sroot, p, dst[p])
                            prog["copied"] += 1
                        elif direction == "mirror":
                            deletes.append(p)   # 稍后按深度倒序删除
                        else:
                            prog["skipped"] += 1
                    elif st == "conflict":
                        prog["skipped"] += 1
                        prog["errors"].append("类型冲突，已跳过：" + p)
                    else:
                        prog["skipped"] += 1
                    prog["done"] += 1
                except Exception as e:
                    prog["done"] += 1
                    prog["errors"].append("%s：%s" % (p, e))
                    if len(prog["errors"]) > 30:
                        prog["errors"] = prog["errors"][:30]
            for p in sorted(deletes, key=lambda x: (-x.count("/"), x.lower())):
                try:
                    remove_path(droot, p, dst[p])
                    prog["deleted"] += 1
                except Exception as e:
                    prog["errors"].append("删除失败 %s：%s" % (p, e))
        finally:
            now = int(time.time() * 1000)
            with self.lock:
                prog["running"] = False
                prog["finishedAt"] = now
                j = self.get(jid)
                if j:
                    j["lastSync"] = now
                    self._save()
                # 同步后刷新分析快照，保证界面差异即时收敛
                try:
                    s2, d2 = walk(sroot), walk(droot)
                    self.analysis[jid] = {"time": time.time(), "status": diff_maps(s2, d2),
                                          "src": s2, "dst": d2}
                except Exception:
                    pass
