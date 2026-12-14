"""新增一頁內容頁，並同步 nav.json、sitemap.xml、首頁延伸閱讀，最後重建首頁。

用法:
  python src/new_page.py --slug fee-exemption-180k --title "頁面標題" \
      --desc "meta description" --h1 "頁面大標" --lead "導言一句" --body body.html

body 檔案內容為 <h2> / <p> / <table> / <ul> 等片段（不需 <html> 外殼）。
"""
import argparse, json, pathlib, re, subprocess, sys, datetime

R = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://chenqb0309.github.io/labor-fee-calc/"

PIXEL = ("<script>/* 頁面計數（hits.sh，無需帳號）：僅送出請求，不收集使用者資料 */\n"
         "(function(){try{var i=new Image();"
         "i.src='https://hits.sh/chenqb0309.github.io/labor-fee-calc.svg?_='+Date.now();"
         "}catch(e){}})();\n</script>")

PAGE = """<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{site}{slug}/">
<meta property="og:title" content="{h1}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="article">
<style>
{css}</style>
</head>
<body>
<div class="wrap">
<h1>{h1}</h1>
<p class="lead">{lead}</p>
{body}
<a class="cta" href="/labor-fee-calc/">輸入金額，立即試算扣繳與補充保費</a>
<footer>
本文依 2026 年（民國 115 年）現行規定整理，僅供參考，不構成稅務或法律意見。
實際申報以給付時法令、主管機關解釋及個案事實為準。<br>
法源：各類所得扣繳率標準第 2 條、第 13 條；薪資所得扣繳辦法第 6 條；全民健康保險補充保險費相關規定。
</footer>
</div>
{PIXEL}
</body>
</html>
"""


def main():
    ap = argparse.ArgumentParser()
    for k in ("slug", "title", "desc", "h1", "lead", "body"):
        ap.add_argument("--" + k, required=True)
    a = ap.parse_args()

    css = (R / "src" / "style.css").read_text(encoding="utf-8")
    body = pathlib.Path(a.body).read_text(encoding="utf-8")

    page_dir = R / a.slug
    page_dir.mkdir(exist_ok=True)
    (page_dir / "index.html").write_text(
        PAGE.format(css=css, slug=a.slug, title=a.title, desc=a.desc,
                    h1=a.h1, lead=a.lead, body=body, site=SITE, PIXEL=PIXEL),
        encoding="utf-8")
    print("頁面:", page_dir / "index.html")

    # nav
    navp = R / "src" / "nav.json"
    nav = json.loads(navp.read_text(encoding="utf-8"))
    if not any(x["slug"] == a.slug for x in nav):
        nav.append({"slug": a.slug, "title": a.h1})
        navp.write_text(json.dumps(nav, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 首頁延伸閱讀
    isrc = R / "src" / "index.src.html"
    html = isrc.read_text(encoding="utf-8")
    items = "\n".join(
        f'    <li><a href="/labor-fee-calc/{x["slug"]}/">{x["title"]}</a></li>' for x in nav)
    block = "<h2>延伸閱讀</h2>\n  <ul>\n" + items + "\n  </ul>"
    html2, n = re.subn(r"<h2>延伸閱讀</h2>\s*<ul>.*?</ul>", block, html, flags=re.S)
    assert n == 1, "首頁找不到延伸閱讀區塊"
    isrc.write_text(html2, encoding="utf-8")

    # sitemap
    smp = R / "sitemap.xml"
    sm = smp.read_text(encoding="utf-8")
    loc = f"{SITE}{a.slug}/"
    if loc not in sm:
        today = datetime.date.today().isoformat()
        entry = (f"  <url><loc>{loc}</loc><lastmod>{today}</lastmod>"
                 f"<changefreq>monthly</changefreq><priority>0.8</priority></url>\n")
        sm = sm.replace("</urlset>", entry + "</urlset>")
        smp.write_text(sm, encoding="utf-8")

    # 重建首頁
    subprocess.run([sys.executable, str(R / "src" / "build.py")], check=True)
    print("done:", a.slug)


if __name__ == "__main__":
    main()
