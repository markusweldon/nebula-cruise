"""Exercise manual climbs, assisted re-entry and FPS telemetry on a fixed clock."""
import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 560, "height": 340})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    page.add_init_script("""
      let clock=0,callbacks=[];
      window.requestAnimationFrame=fn=>callbacks.push(fn);
      window.tick=(count,ms)=>{
        for(let i=0;i<count;i++){
          clock+=ms;
          callbacks.splice(0).forEach(f=>f(clock));
        }
      }
      // Exercise input and the simulation without drawing thousands of frames.
      for(const method of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced","clear"]){
        WebGL2RenderingContext.prototype[method]=()=>{};
      }
    """)
    page.goto(os.getenv("GAME_URL","http://localhost:4173"),wait_until="networkidle")
    def advance(n,ms=50):
        page.evaluate(f"tick({n},{ms})")
    def action():
        return page.text_content("#altitude")
    page.select_option("#destination","3")
    page.evaluate("document.querySelector('#launch').click()")
    advance(128)
    assert action()=="To orbit"
    page.keyboard.down("Shift")
    page.keyboard.down("ArrowUp")
    advance(14)
    page.keyboard.up("ArrowUp")
    advance(395)
    assert action()=="Re-enter",action()
    page.keyboard.down("ArrowDown")
    advance(28)
    page.keyboard.up("ArrowDown")
    advance(397)
    page.keyboard.up("Shift")
    assert action()=="To orbit",action()
    page.keyboard.press("o")
    advance(145)
    assert action()=="Re-enter"
    page.evaluate("document.querySelector('#altitude').click()")
    advance(144)
    assert action()=="To orbit"
    advance(22,100)
    assert page.text_content("#fps")=="10 FPS"
    assert not errors,errors
    browser.close()
