"""Capture the running production preview with Chromium and encode a silent GIF."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    # Control only the clock and random seed. All views come from normal gameplay.
    page.add_init_script("""
      let seed=9957, clock=0, queue=[];
      Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
      window.requestAnimationFrame=f=>queue.push(f);
      window.step=()=>{clock+=50;queue.splice(0).forEach(f=>f(clock))}
    """)
    page.goto(os.getenv("GAME_URL", "http://localhost:4173"), wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.evaluate("step()")
    page.screenshot(path="images/hangar.jpg", quality=94)
    page.evaluate("document.querySelector('#launch').click()")
    page.keyboard.down("Space")
    for name in ["combat","cockpit"]:
        for _ in range(4):
            page.evaluate("step()")
        page.screenshot(path=f"images/{name}.jpg", quality=93)
        page.keyboard.press("c")
    page.set_viewport_size({"width": 720, "height": 406})
    page.keyboard.down("Shift")
    for i in range(48):
        if i == 12:
            page.keyboard.press("c")
        if i == 21:
            page.keyboard.press("j")
        if i == 43:
            page.keyboard.press("c")
        page.evaluate("step();step()")
        page.screenshot(path=Path(folder)/f"{i:03}.png")
    browser.close()
    subprocess.run(["ffmpeg","-loglevel","error","-y","-framerate","10",
                    "-i",folder+"/%03d.png","-filter_complex",
                    "split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
                    "-loop","0","images/flight.gif"],check=True)
    subprocess.run(["node", "tools/readme.js", "--captured", "--write"], check=True)
