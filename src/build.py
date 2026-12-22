# -*- coding: utf-8 -*-
"""
一键构建 QuantSync：
  1) 生成图标（可选）
  2) 用 PyInstaller 将 src/app.py 打包为单文件窗口程序 QuantSync.exe
  3) 组装 dist/QuantSync/（exe + ui + assets + syncthing + 使用说明）
  4) 压缩为 dist/QuantSync-v1.0.0-win64.zip
用法：.venv/Scripts/python.exe src/build.py [--skip-icon]
"""
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP_NAME = "QuantSync"
APP_VER = "1.0.0"
DIST_DIR = ROOT / "dist" / APP_NAME
BUILD = ROOT / "build"


def run(cmd, **kw):
    print(">>", " ".join(str(c) for c in cmd), flush=True)
    return subprocess.run(cmd, check=True, **kw)


def make_zip():
    st = DIST_DIR / "syncthing" / "syncthing.exe"
    assert st.exists(), "缺少 syncthing/syncthing.exe，请先放置官方发布包内容"
    exe = DIST_DIR / (APP_NAME + ".exe")
    assert exe.exists(), "缺少 %s.exe，请先完整构建" % APP_NAME
    zpath = ROOT / "dist" / ("%s-v%s-win64.zip" % (APP_NAME, APP_VER))
    if zpath.exists():
        zpath.unlink()
    n = 0
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(DIST_DIR.rglob("*")):
            rel = f.relative_to(DIST_DIR)
            if not f.is_file() or rel.parts[0] == "data":
                continue  # 运行期数据不进安装包
            z.write(f, str(Path(APP_NAME) / rel))
            n += 1
    print("zip :", zpath, "%.1f MB (%d files)" % (zpath.stat().st_size / 1048576, n))


def main():
    py = sys.executable
    if "--zip-only" in sys.argv:
        make_zip()
        return 0
    if "--skip-icon" not in sys.argv:
        run([py, str(ROOT / "src" / "make_icon.py")])

    icon = ROOT / "assets" / "icon.ico"
    if BUILD.exists():
        shutil.rmtree(BUILD)
    run([
        py, "-m", "PyInstaller", "--noconfirm", "--clean", "--onefile", "--windowed",
        "--name", APP_NAME, "--icon", str(icon),
        "--distpath", str(BUILD / "dist"), "--workpath", str(BUILD / "work"), "--specpath", str(BUILD),
        "--exclude-module", "tkinter", "--exclude-module", "webview", "--exclude-module", "PIL",
        "--exclude-module", "playwright", "--exclude-module", "numpy", "--exclude-module", "unittest",
        "--exclude-module", "pydoc", "--exclude-module", "test",
        str(ROOT / "src" / "app.py"),
    ], cwd=str(ROOT))

    built = BUILD / "dist" / (APP_NAME + ".exe")
    assert built.exists(), "PyInstaller 未产出 exe"

    # ---------- 组装便携目录 ----------
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    # 清理可能残留的旧运行数据（保证分发包为首次运行状态）
    for junk in ["data", "ui", "assets"]:
        p = DIST_DIR / junk
        if p.exists():
            shutil.rmtree(p)
    shutil.copy2(built, DIST_DIR / (APP_NAME + ".exe"))
    shutil.copytree(ROOT / "src" / "ui", DIST_DIR / "ui")
    (DIST_DIR / "assets").mkdir(exist_ok=True)
    shutil.copy2(ROOT / "assets" / "icon.ico", DIST_DIR / "assets" / "icon.ico")
    shutil.copy2(ROOT / "assets" / "icon.png", DIST_DIR / "assets" / "icon.png")
    if (ROOT / "docs" / "使用说明.txt").exists():
        shutil.copy2(ROOT / "docs" / "使用说明.txt", DIST_DIR / "使用说明.txt")

    st = DIST_DIR / "syncthing" / "syncthing.exe"
    assert st.exists(), "缺少 syncthing/syncthing.exe，请先放置官方发布包内容"

    # ---------- 生成 zip ----------
    make_zip()
    print("\nBUILD OK")
    print("exe :", DIST_DIR / (APP_NAME + ".exe"), "%.1f MB" % ((DIST_DIR / (APP_NAME + ".exe")).stat().st_size / 1048576))
    return 0


if __name__ == "__main__":
    sys.exit(main())
