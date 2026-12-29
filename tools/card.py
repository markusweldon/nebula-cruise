"""Render the link preview from the same artwork and vector type as the launch page."""
import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":1200,"height":630})
    page.goto(os.getenv("GAME_URL","http://localhost:4173"),wait_until="networkidle")
    page.add_style_tag(content="""
      body > :not(main,#poster), main > :not(#brand) {display:none!important}
      .menu main {left:5%;top:50%;width:36%}
      .menu #brand {margin:0}
      .menu #poster {mask-image:none;background-size:auto,cover;background-position:center}
    """)
    page.evaluate("document.querySelector('#brand').decode()")
    page.screenshot(path="public/nebula-cruise-horizon.jpg",quality=94)
    browser.close()
