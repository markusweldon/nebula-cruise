"""Generate hangar thumbnails from the in-flight geometry on the Vite dev server."""
import base64
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page()
    page.on("pageerror", lambda e:print(e))
    page.goto(os.getenv("GAME_URL","http://localhost:5173")+"/tools/fleet.html")
    page.wait_for_function("window.thumbs")
    for name, data in zip(["vesper","kestrel","manta","comet"], page.evaluate("thumbs")):
        Path(f"public/fleet/{name}.webp").write_bytes(base64.b64decode(data))
    browser.close()
