"""Check real MP3 decoding, source playback and speaker controls in Chromium."""
import os
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 300})
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""
      window.plays = [];
      window.decoded = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        plays.push({duration:this.buffer.duration, loop:this.loop});
        return start.apply(this,args);
      };
      window.AudioContext = class extends AudioContext {
        constructor(...args) { super(...args); window.context = this; }
        async decodeAudioData(data) {
          const buffer = await super.decodeAudioData(data);
          decoded++;
          return buffer;
        }
      };
    """)
    page.goto(os.getenv("GAME_URL", "http://localhost:4173"), wait_until="networkidle")
    page.select_option("#mode","combat")
    page.select_option("#destination", "0")
    page.click("#launch")
    page.wait_for_function("decoded===8 && context.state==='running'")
    page.wait_for_function("plays.filter(p => p.loop).length === 3")
    page.keyboard.down("Space")
    page.keyboard.down("Shift")
    page.wait_for_function("plays.length >= 10")
    page.keyboard.up("Space")
    page.keyboard.up("Shift")
    page.keyboard.press("j")
    page.wait_for_function("plays.some(p => Math.abs(p.duration-3)<.01)")
    for state in ("suspended", "running"):
        page.evaluate("document.querySelector('#sound').click()")
        page.wait_for_function("expected => context.state===expected", arg=state)
    assert not errors, errors
    browser.close()
