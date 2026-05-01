"""生成小程序 TabBar 图标（81×81 PNG，3× 超采样），写入 miniprogram/assets/。"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

OUT = 81
SCALE = 3
SZ = OUT * SCALE
GRAY = (100, 116, 139, 255)
GREEN = (22, 101, 52, 255)


def canvas() -> Image.Image:
    return Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))


def downscale(im: Image.Image) -> Image.Image:
    return im.resize((OUT, OUT), Image.Resampling.LANCZOS)


def draw_home(im: Image.Image, color: tuple[int, int, int, int], w: int, filled: bool) -> None:
    d = ImageDraw.Draw(im)
    roof = [(18 * SCALE, 40 * SCALE), (40 * SCALE, 14 * SCALE), (62 * SCALE, 40 * SCALE)]
    body = [20 * SCALE, 38 * SCALE, 61 * SCALE, 66 * SCALE]
    if filled:
        d.polygon(roof, fill=color)
        d.rounded_rectangle(body, radius=5 * SCALE, fill=color)
    else:
        d.line([roof[0], roof[1], roof[2]], fill=color, width=w)
        d.rounded_rectangle(body, radius=5 * SCALE, outline=color, width=w)


def draw_scan(im: Image.Image, color: tuple[int, int, int, int], w: int, filled: bool) -> None:
    """取景框 + 中心镜头：线宽略大于其他 Tab，避免「识别」看起来偏淡。"""
    d = ImageDraw.Draw(im)
    m = 13 * SCALE
    box = [m, m, SZ - m, SZ - m]
    lw = max(w + 3, int(2.4 * SCALE))
    r = 10 * SCALE
    d.rounded_rectangle(box, radius=r, outline=color, width=lw)
    # 中心圆：未选中为粗线环，选中为实心圆（与其它 Tab 选中态体量接近）
    cx0, cx1 = 28 * SCALE, SZ - 28 * SCALE
    if filled:
        d.ellipse([cx0, cx0, cx1, cx1], fill=color)
    else:
        d.ellipse([cx0, cx0, cx1, cx1], outline=color, width=max(lw - 1, 4))


def draw_list(im: Image.Image, color: tuple[int, int, int, int], w: int, filled: bool) -> None:
    d = ImageDraw.Draw(im)
    y0, gap = 24 * SCALE, 14 * SCALE
    for i in range(3):
        y = y0 + i * gap
        d.rounded_rectangle([22 * SCALE, y, 28 * SCALE, y + 6 * SCALE], radius=2 * SCALE, fill=color)
        row = [34 * SCALE, y, 58 * SCALE, y + 6 * SCALE]
        if filled:
            d.rounded_rectangle(row, radius=2 * SCALE, fill=color)
        else:
            d.rounded_rectangle(row, radius=2 * SCALE, outline=color, width=max(2, w - 1))


def draw_user(im: Image.Image, color: tuple[int, int, int, int], w: int, filled: bool) -> None:
    d = ImageDraw.Draw(im)
    head = [28 * SCALE, 14 * SCALE, 52 * SCALE, 38 * SCALE]
    if filled:
        d.ellipse(head, fill=color)
        d.pieslice([16 * SCALE, 36 * SCALE, 64 * SCALE, 82 * SCALE], 200, 340, fill=color)
    else:
        d.ellipse(head, outline=color, width=w)
        d.arc([16 * SCALE, 36 * SCALE, 64 * SCALE, 78 * SCALE], start=200, end=340, fill=color, width=w)


def save_pair(out_dir: Path, base: str, draw_fn) -> None:
    w = max(3, int(3 * SCALE / 2))
    for suffix, color, filled in (
        ("", GRAY, False),
        ("-active", GREEN, True),
    ):
        im = canvas()
        draw_fn(im, color, w, filled)
        path = out_dir / f"{base}{suffix}.png"
        downscale(im).save(path, "PNG")
        print(path)


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    out = root / "miniprogram" / "assets"
    out.mkdir(parents=True, exist_ok=True)
    save_pair(out, "tab-home", draw_home)
    save_pair(out, "tab-scan", draw_scan)
    save_pair(out, "tab-list", draw_list)
    save_pair(out, "tab-user", draw_user)
    print("done")


if __name__ == "__main__":
    main()
