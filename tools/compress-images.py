"""压缩 static/images 下的位图，控制小程序包体积。

规则（不改变文件名与扩展名，避免改页面引用）：
- 最长边超过 750px 的等比缩到 750px（750rpx = 2x 屏幕物理像素）。
- 有透明通道的 PNG：RGBA 调色板量化 256 色（Floyd-Steinberg 抖动），保留透明。
- 无透明通道的 PNG：RGB 调色板量化 256 色。
- JPEG：质量 85，progressive。
- 输出不小于原图 95% 的直接放弃压缩，保留原文件。
- 首次处理前把原图备份到回收站 `_pre-compress/`；已备份过的文件再次运行时跳过。

用法：
    python tools/compress-images.py [--dry]
"""

import csv
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "static" / "images"
BACKUP = Path(r"E:\ai-workspaces\_trash\uni-app\20261211-0118\_pre-compress\static\images")
CSV_OUT = ROOT / ".scratch" / "image-compress.csv"
MAX_WIDTH = 750
SUFFIXES = {".png", ".jpg", ".jpeg"}


def has_alpha(im: Image.Image) -> bool:
    if im.mode in ("RGBA", "LA"):
        return im.getchannel("A").getextrema()[0] < 255
    if im.mode == "P":
        return "transparency" in im.info
    return False


def compress(src: Path, dst: Path, dry: bool) -> tuple[int, int, str]:
    before = src.stat().st_size
    im = Image.open(src)
    im.load()
    original_size = im.size
    w, h = im.size
    if w > MAX_WIDTH:
        im = im.resize((MAX_WIDTH, max(1, round(h * MAX_WIDTH / w))), Image.LANCZOS)

    if src.suffix.lower() in (".jpg", ".jpeg"):
        out = im.convert("RGB")
        kwargs = {"format": "JPEG", "quality": 85, "optimize": True, "progressive": True}
    else:
        alpha = has_alpha(im)
        base = im.convert("RGBA") if alpha else im.convert("RGB")
        out = base.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.FLOYDSTEINBERG)
        kwargs = {"format": "PNG", "optimize": True}

    if dry:
        out.save(dst, **kwargs)
        after = dst.stat().st_size
        dst.unlink()
    else:
        assert not dst.exists(), dst
        out.save(dst, **kwargs)
        after = dst.stat().st_size

    if after >= before * 0.95:
        if not dry:
            dst.unlink()
        return before, before, f"keep {original_size}"

    if not dry:
        dst.replace(src)
    return before, after, f"{original_size} -> {out.size}"


def main() -> int:
    dry = "--dry" in sys.argv
    images = sorted(p for p in SRC.rglob("*") if p.suffix.lower() in SUFFIXES)
    total_before = sum(p.stat().st_size for p in images)
    rows = []
    tmp = ROOT / ".scratch" / "compress-tmp"
    tmp.mkdir(parents=True, exist_ok=True)

    for src in images:
        rel = src.relative_to(SRC)
        backup = BACKUP / rel
        if backup.exists() and not dry:
            rows.append((str(rel), src.stat().st_size, src.stat().st_size, "skip (已处理)"))
            continue
        dst = tmp / (src.name + ".out")
        if dst.exists():
            dst.unlink()
        if not dry:
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, backup)  # 先备份原图，compress 会原地替换 src
        before, after, note = compress(src, dst, dry)
        rows.append((str(rel), before, after, note))

    total_after = sum(r[2] for r in rows)
    CSV_OUT.parent.mkdir(parents=True, exist_ok=True)
    with CSV_OUT.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["path", "before_bytes", "after_bytes", "note"])
        w.writerows(rows)

    for row in sorted(rows, key=lambda r: r[1] - r[2], reverse=True)[:15]:
        print(f"{row[1] // 1024:>6}KB -> {row[2] // 1024:>5}KB  {row[0]}  {row[3]}")
    print(f"files {len(rows)}  total {total_before / 1048576:.2f}MB -> {total_after / 1048576:.2f}MB  dry={dry}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
