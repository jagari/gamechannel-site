#!/usr/bin/env python3
"""Build the site's pages: _src/layout.html + _src/pages/<name>.html -> <name>.html at the site root.

Each page starts with comment lines that set its fields:
  <!-- title: 페이지 제목 -->          browser tab title (" · GameChannel" is added unless it is the home page)
  <!-- description: 한 줄 설명 -->     meta description
  <!-- nav: features -->             which header item is the current page (optional)
  <!-- banner: features -->          real game screen behind the page title: assets/shots/bn-<name>.webp (optional)
Run:  python3 _src/build.py
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_src"
NAV = [("features", "features.html", "기능"), ("compatibility", "compatibility.html", "확인된 게임"),
       ("safety", "safety.html", "안전"), ("install", "install.html", "설치 방법"), ("support", "support.html", "지원")]

# banner name -> the tested game it was captured from (its record id in data/games.json)
BANNER_GAME = {"features": "deep-rock-galactic", "compatibility": "misery", "safety": "little-nightmares",
               "install": "core-keeper", "support": "deep-rock-galactic", "updates": "emily-is-away",
               "notices": "repo"}
GAMES = {g["id"]: g["title"] for g in json.loads((ROOT / "data" / "games.json").read_text())["games"]}

def banner(name):
    gid = BANNER_GAME[name]
    return (f'<div class="pbanner" aria-hidden="true"><img src="assets/shots/bn-{name}.webp" width="2000" height="833" alt=""></div>\n'
            f'<a class="pbanner-cap" href="compatibility.html#{gid}">{GAMES[gid]} · M1 Pro에서 실행한 실제 화면</a>\n')

layout = (SRC / "layout.html").read_text()
for page in sorted((SRC / "pages").glob("*.html")):
    text = page.read_text()
    fields = dict(re.findall(r"<!-- (\w+): (.*?) -->\n", text))
    body = re.sub(r"<!-- \w+: .*? -->\n", "", text)
    current = fields.get("nav", "")
    nav = "".join(f'<a href="{href}"' + (' aria-current="page"' if key == current else "") + f">{label}</a>"
                  for key, href, label in NAV)
    title = fields["title"] if page.stem == "index" else f'{fields["title"]} · GameChannel'
    url = "" if page.stem == "index" else f"{page.stem}.html"
    html = (layout.replace("{{title}}", title).replace("{{description}}", fields["description"])
            .replace("{{url}}", url).replace("{{nav}}", nav).replace("{{main}}", (banner(fields["banner"]) if "banner" in fields else "") + body.strip()))
    (ROOT / f"{page.stem}.html").write_text(html)
    print("wrote", f"{page.stem}.html")
