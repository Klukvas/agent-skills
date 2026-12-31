#!/usr/bin/env python3
"""Build preview.html from palettes.json."""
import html
import json
import pathlib

HERE = pathlib.Path(__file__).parent
ROLES = ["base", "surface", "second", "muted", "line", "accent"]
STYLE = """
*{box-sizing:border-box;margin:0}body{font:16px/1.5 -apple-system,"Segoe UI",sans-serif;background:#fff;color:#1b1d21;padding:32px 20px}
main{max-width:1120px;margin:auto;display:grid;gap:40px}h1{font-size:28px;letter-spacing:-.02em}
.head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 24px;margin-bottom:12px}.note{color:#5b616b;max-width:62ch}
.page{border:1px solid #dfe2e7;border-radius:12px;overflow:hidden;background:var(--base);color:var(--text)}
.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 24px;background:var(--second);color:var(--on-second)}
.hero{padding:40px 24px;display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:center}
.hero h3{font-size:34px;line-height:1.15;letter-spacing:-.02em;margin-bottom:10px;text-wrap:balance}.hero p{color:var(--muted);margin-bottom:20px}
.go{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:8px;background:var(--accent);color:var(--on-accent);font-weight:600}
.card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:18px}.row{display:flex;justify-content:space-between;padding:10px 0;border-top:1px solid var(--line);font-variant-numeric:tabular-nums}
.row:first-of-type{border:0}.row span{color:var(--muted)}
.shares{display:flex;height:20px;margin-top:12px;border-radius:6px;overflow:hidden;border:1px solid #dfe2e7}
.codes{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:10px;font:13px/1.4 ui-monospace,Menlo,monospace;color:#3f454e}
.codes i{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid #0002;margin-right:6px;vertical-align:-1px}
"""


def section(name, p):
    variables = ";".join(f"--{key.replace('_', '-')}:{value}" for key, value in p.items() if str(value).startswith("#"))
    codes = "".join(f'<span><i style="background:{p[role]}"></i>{role} {p[role]}</span>' for role in ROLES)
    return f"""<section style="{variables}"><div class="head"><h2>{html.escape(p['title'])}</h2><span class="note">{html.escape(p['good_for'])}. Avoid: {html.escape(p['avoid_for'])}.</span></div>
<div class="page"><div class="bar"><b>Product</b><span>Prices</span></div><div class="hero"><div><h3>The button is the only loud thing here</h3><p>Everything else stays in the base and the second colour.</p><span class="go">Start for free</span></div>
<div class="card"><b>This week</b><div class="row"><span>Visits</span>1 284</div><div class="row"><span>Orders</span>96</div><div class="row"><span>Average order</span>42</div></div></div></div>
<div class="shares"><div style="width:60%;background:{p['base']}"></div><div style="width:30%;background:{p['second']}"></div><div style="width:10%;background:{p['accent']}"></div></div><div class="codes">{codes}</div></section>"""


def main():
    palettes = json.loads((HERE / "palettes.json").read_text())
    body = "".join(section(name, palette) for name, palette in palettes.items())
    page = f'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Colour palettes</title><style>{STYLE}</style><main><h1>Colour palettes</h1>{body}</main></html>'
    (HERE / "preview.html").write_text(page)


if __name__ == "__main__":
    main()
