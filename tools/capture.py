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
      // Skip GPU draws on intermediate ticks when sampling the flight at 5 fps.
      for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','clear']){
        const proto=WebGL2RenderingContext.prototype, draw=proto[name]
        proto[name]=function(...args){if(!window.skip)return draw.apply(this,args)}
      }
      let seed=9957, clock=0, queue=[];
      Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
      window.requestAnimationFrame=f=>queue.push(f);
      window.step=()=>{clock+=50;queue.splice(0).forEach(f=>f(clock))}
    """)
    page.set_default_timeout(90000)
    page.on('pageerror', lambda error:print(error))
    page.on('console', lambda msg: print(msg.text) if msg.type=='error' else None)
    page.goto(os.getenv("GAME_URL", "http://localhost:4173"), wait_until="networkidle")
    # The deterministic frame clock is not a performance measurement.
    page.add_style_tag(content="#fps {visibility:hidden}")
    page.evaluate("document.fonts.ready")
    page.evaluate("step()")
    page.screenshot(path="images/hangar.jpg", quality=94)
    assert page.input_value("#destination") == "1"
    page.evaluate("document.querySelector('#launch').click()")
    page.evaluate("step();step();step()")
    page.screenshot(path="images/entry.jpg",quality=93)
    page.keyboard.press("Escape")
    page.evaluate("document.querySelector('#home').click()")
    page.select_option("#mode","combat")
    page.select_option("#destination","0")
    page.evaluate("document.querySelector('#launch').click()")
    page.keyboard.down("Space")
    for name in ["combat","cockpit"]:
        for _ in range(4):
            page.evaluate("step()")
        page.screenshot(path=f"images/{name}.jpg", quality=93)
        page.keyboard.press("2" if name=="combat" else "1")
    def advance(ticks):
        page.evaluate("""n=>{
          window.skip=true
          for(let i=1;i<n;i++)step()
          window.skip=false
          step()
        }""", ticks)

    def cruise(craft,destination):
        page.keyboard.up("Space")
        page.keyboard.press("Escape")
        page.evaluate("document.querySelector('#home').click()")
        page.get_by_role("button",name=craft,exact=True).evaluate("b=>b.click()")
        page.select_option("#mode","cruise")
        page.select_option("#destination",str(destination))
        page.evaluate("document.querySelector('#launch').click()")
        assert page.locator("body.cruise").count()
        page.keyboard.press("h")
    cruise("Kestrel",1)
    advance(9)
    page.screenshot(path="images/kestrel.jpg",quality=93)
    cruise("Manta",0)
    page.keyboard.press("3")
    advance(3)
    page.screenshot(path="images/manta.jpg",quality=93)
    page.set_viewport_size({"width": 640, "height": 360})
    page.wait_for_function("document.querySelector('#space').width === innerWidth", polling=50)
    for i in range(58):
        if i==12:
            page.keyboard.press("6")
        if i==24:
            page.keyboard.press("j")
        if i==41:
            page.keyboard.press("4")
        advance(4)
        if i == 31:
            page.screenshot(path="images/transit.jpg",quality=95)
        page.screenshot(path=Path(folder)/f"{i:03}.png")
    page.set_viewport_size({"width": 1440, "height": 900})
    page.wait_for_function("document.querySelector('#space').width === innerWidth", polling=50)
    advance(64)
    page.screenshot(path="images/desert.jpg",quality=93)
    cruise("Comet",2)
    page.keyboard.press("5")
    advance(122)
    page.screenshot(path="images/comet.jpg",quality=93)
    page.keyboard.press("3")
    advance(12)
    page.screenshot(path="images/glacier.jpg",quality=93)
    page.keyboard.press("j")
    advance(192)
    assert page.inner_text("#sector").lower()=="azure shoals"
    cruise("Vesper",3)
    advance(130)
    page.screenshot(path="images/azure.jpg",quality=93)
    page.keyboard.press("o")
    advance(146)
    assert page.text_content("#altitude")=="Re-enter"
    page.screenshot(path="images/orbit.jpg",quality=93)
    page.keyboard.press("o")
    advance(146)
    assert page.text_content("#altitude")=="To orbit"
    page.keyboard.press("j")
    advance(190)
    assert page.inner_text("#sector").lower()=="cinder rift"
    page.screenshot(path="images/cinder.jpg",quality=93)
    page.keyboard.press("j")
    advance(66)
    assert page.inner_text("#sector").lower()=="aster prime"
    browser.close()
    subprocess.run(["ffmpeg","-loglevel","error","-y","-framerate","10",
                    "-i",folder+"/%03d.png","-filter_complex",
                    "split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
                    "-loop","0","images/flight.gif"],check=True)
    subprocess.run(["node", "tools/readme.js", "--captured", "--write"], check=True)
