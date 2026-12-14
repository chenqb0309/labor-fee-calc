"""把 src/index.src.html 與 calc.js 打包成根目錄 index.html（GitHub Pages 用）。

用法: python src/build.py
"""
import pathlib

R = pathlib.Path(__file__).resolve().parent.parent
html = (R / "src" / "index.src.html").read_text(encoding="utf-8")
js = (R / "calc.js").read_text(encoding="utf-8")
tag = '<script src="calc.js"></script>'
assert tag in html, "index.src.html 缺少 calc.js 的 script 標籤"
out = html.replace(tag, "<script>\n" + js + "\n</script>", 1)
(R / "index.html").write_text(out, encoding="utf-8")
print(f"build ok: index.html {len(out):,} bytes, 自帶={'calc.js' not in out}")
