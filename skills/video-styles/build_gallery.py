#!/usr/bin/env python3
"""Build gallery.html from the style table in SKILL.md."""
import html
import pathlib
import re

HERE = pathlib.Path(__file__).parent
ROW = re.compile(r"^\| ([^|]+) \| `([a-z0-9-]+)` \| ([^|]+) \| ([^|]+) \|$", re.M)
STYLE = """
*{box-sizing:border-box;margin:0}body{font:16px/1.5 -apple-system,"Segoe UI",sans-serif;color:#1b1d21;background:#fff;padding:32px 20px}
main{max-width:1200px;margin:auto}h1{font-size:28px;letter-spacing:-.02em;margin-bottom:24px}
.grid{display:grid;gap:32px 24px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
video{display:block;width:100%;aspect-ratio:4/5;border-radius:12px;background:#e9ebee}h2{font-size:19px;margin:14px 0 6px}
p{color:#4b515b;font-size:15px;margin-bottom:6px}p b{color:#1b1d21;font-weight:600}
"""


def card(title, style_id, good_for, avoid_for):
    folder = f"styles/{style_id}"
    if not (HERE / folder / "sample.mp4").is_file():
        raise SystemExit(f"{style_id}: sample.mp4 is missing")
    return (f'<article><video src="{folder}/sample.mp4" poster="{folder}/poster.jpg" controls loop muted playsinline autoplay></video>'
            f"<h2>{html.escape(title)}</h2><p><b>Good for:</b> {html.escape(good_for)}</p><p><b>Avoid for:</b> {html.escape(avoid_for)}</p></article>")


def main():
    cards = "".join(card(*row) for row in ROW.findall((HERE / "SKILL.md").read_text()))
    (HERE / "gallery.html").write_text(
        '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        f'<title>Video styles</title><style>{STYLE}</style><main><h1>Video styles</h1><div class="grid">{cards}</div></main></html>')


if __name__ == "__main__":
    main()
