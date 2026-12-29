"""Exercise both camera views in Chromium's touch emulator against a running preview."""
import os
import shutil

from playwright.sync_api import sync_playwright


def check_controls(page, client):
    def point(name, identifier):
        rect = page.locator("#" + name).bounding_box()
        return dict(x=rect["x"] + rect["width"] / 2,
                    y=rect["y"] + rect["height"] / 2, id=identifier)

    def touch(kind, points):
        client.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

    stick, fire = point("stick", 0), point("fire", 1)
    touch("touchStart", [stick, fire])
    stick["x"] += 25
    touch("touchMove", [stick, fire])
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    assert page.locator("body").get_attribute("class") == "playing"
    assert "translate" in page.locator("#stick div").get_attribute("style")
    touch("touchEnd", [])
    page.tap("#pause")
    assert page.locator("body").get_attribute("class") == "paused"
    page.tap("#launch")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(has_touch=True, is_mobile=True,
                            viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(os.getenv("GAME_URL", "http://localhost:4173"), wait_until="networkidle")
    page.select_option("#destination", "2")
    page.tap("#launch")
    assert page.inner_text("#sector").lower() == "vega drift"
    client = page.context.new_cdp_session(page)
    for cockpit in (False, True):
        if cockpit:
            page.tap("#camera")
        for button in ("fire", "boost", "jump"):
            page.tap("#" + button)
        check_controls(page, client)
    assert not errors, errors
    browser.close()
