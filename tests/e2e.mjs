// Headless end-to-end check of the built app (dist/ via `vite preview`).
// Stubs the NASA API so it runs without internet. Usage: npm run test:e2e
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const PORT = 4199;
const BASE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOT_DIR || "tests/shots";

const PNG_1PX = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

let failures = 0;
function check(name, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
  if (!ok) failures++;
}

async function stubNasa(page) {
  await page.route("**/images-api.nasa.gov/search**", (route) => {
    const u = new URL(route.request().url());
    const p = Number(u.searchParams.get("page") || 1);
    const items = Array.from({ length: 12 }, (_, i) => ({
      links: [{ href: `https://images-assets.nasa.gov/thumb-${p}-${i}.jpg` }],
      data: [{ title: `Test image p${p} #${i}`, nasa_id: `id-${p}-${i}` }],
    }));
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ collection: { metadata: { total_hits: 50 }, items } }),
    });
  });
  await page.route("**/images-api.nasa.gov/asset/**", (route) => {
    route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        collection: { items: [{ href: "https://images-assets.nasa.gov/picked~medium.jpg" }] },
      }),
    });
  });
  await page.route("**/images-assets.nasa.gov/**", (route) => {
    route.fulfill({ contentType: "image/png", body: PNG_1PX });
  });
}

function watchErrors(page, bucket) {
  page.on("pageerror", (e) => bucket.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") bucket.push("console: " + m.text());
  });
}

const wrapRate = (page) =>
  page.evaluate(() => {
    const a = document.querySelector(".wrap").getAnimations()[0];
    return a ? Number(a.playbackRate.toFixed(2)) : null;
  });

const settle = (page) =>
  page.evaluate(() => new Promise((r) => setTimeout(r, 400)));

async function main() {
  const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], {
    stdio: "pipe",
  });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("preview server timeout")), 15000);
    server.stdout.on("data", (d) => {
      if (String(d).includes(String(PORT))) { clearTimeout(t); resolve(); }
    });
    server.on("exit", () => reject(new Error("preview exited early")));
  });

  const browser = await chromium.launch();

  try {
    // ── Desktop flow ───────────────────────────────────────────────────────
    const errors = [];
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    watchErrors(page, errors);
    await stubNasa(page);
    await page.goto(BASE);

    await page.screenshot({ path: `${SHOTS}/01-overlay-desktop.png` });
    check("overlay shown", await page.isVisible("#engage"));

    await page.click("#engage");
    check("stage engaged", await page.evaluate(() => document.querySelector(".stage").classList.contains("engaged")));
    check("starfield canvas sized", await page.evaluate(() => document.getElementById("stars").width > 0));

    // Speed → playbackRate (settles async via WAAPI)
    await page.fill("#speedRange", "28");
    await settle(page);
    check("warp 28 → playbackRate 10", (await wrapRate(page)) === 10);

    // All 9 built-in themes retexture + recolor
    const themes = await page.$$eval("#theme option", (os) => os.map((o) => o.value));
    check("9 built-in themes", themes.length === 9, themes.join(","));
    let themesOk = true;
    for (const id of themes) {
      await page.selectOption("#theme", id);
      await page.waitForFunction(
        (tid) => localStorage.getItem("nebula.theme") === tid,
        id,
        { timeout: 5000 },
      );
      const tex = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--wall-texture"),
      );
      if (!tex.includes("galaxy")) themesOk = false;
    }
    check("every theme applies a texture", themesOk);

    await page.selectOption("#theme", "emerald");
    await settle(page);
    await page.screenshot({ path: `${SHOTS}/02-cruise-desktop.png` });

    // Persistence across reload
    await page.reload();
    check("theme persists after reload", (await page.inputValue("#theme")) === "emerald");

    // ── Picker: smooth handoff, pagination, decode-before-apply ───────────
    await page.click("#engage");
    await page.fill("#speedRange", "28");
    await settle(page);
    const rateBefore = await wrapRate(page);

    await page.click("#addGalaxyBtn");
    check("dialog open", await page.evaluate(() => document.querySelector("dialog.picker").open));
    check("stage fading (dimmed)", await page.evaluate(() => document.querySelector(".stage").classList.contains("dimmed")));
    await page.waitForFunction(() => document.querySelector(".stage").classList.contains("freed"));
    check("textures freed after fade", await page.evaluate(() =>
      getComputedStyle(document.querySelector(".wall")).backgroundImage === "none"));
    check("tunnel paused, not display:none", await page.evaluate(() =>
      getComputedStyle(document.querySelector(".wall")).animationPlayState === "paused" &&
      getComputedStyle(document.querySelector(".scene")).display !== "none"));

    await page.waitForSelector(".gx-thumb");
    check("12 thumbs on page 1", (await page.$$(".gx-thumb")).length === 12);
    check("pager text", (await page.textContent("#gxPageNum")).trim() === "Page 1 / 5");
    check("prev disabled on page 1", await page.isDisabled("#gxPrev"));

    await page.click("#gxNext");
    await page.waitForFunction(() =>
      document.getElementById("gxPageNum").textContent.includes("Page 2") &&
      document.querySelectorAll(".gx-thumb").length > 0);
    check("page 2 loads", (await page.$$(".gx-thumb")).length === 12);
    check("prev enabled on page 2", !(await page.isDisabled("#gxPrev")));
    await page.screenshot({ path: `${SHOTS}/03-picker-desktop.png` });

    // Pick a thumb → decodes, applies, closes, speed preserved
    await page.click(".gx-thumb");
    await page.waitForFunction(() => !document.querySelector("dialog.picker").open);
    await page.waitForFunction(() => !document.querySelector(".stage").classList.contains("dimmed"));
    const texAfterPick = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--wall-texture"));
    check("picked NASA texture applied (~medium)", texAfterPick.includes("picked~medium"));
    check("walls repainted after close", await page.evaluate(() =>
      getComputedStyle(document.querySelector(".wall")).backgroundImage !== "none"));
    await settle(page);
    check("warp speed preserved across picker", (await wrapRate(page)) === rateBefore,
      `before=${rateBefore} after=${await wrapRate(page)}`);

    // Custom galaxy persisted
    await page.reload();
    const savedCustom = await page.evaluate(() => JSON.parse(localStorage.getItem("nebula.galaxies") || "[]"));
    check("custom galaxy persisted", savedCustom.length === 1 && savedCustom[0].texture.includes("picked~medium"));

    // Add by URL
    await page.click("#engage");
    await page.click("#addGalaxyBtn");
    await page.waitForSelector("#gxUrl");
    await page.fill("#gxUrl", "https://images-assets.nasa.gov/by-url.png");
    await page.click("#gxApply");
    await page.waitForFunction(() => !document.querySelector("dialog.picker").open);
    check("add by URL applied", (await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--wall-texture"))).includes("by-url"));

    // Add by file (goes through FileReader → data URL)
    await page.click("#addGalaxyBtn");
    await page.setInputFiles("#gxFile", { name: "my-nebula.png", mimeType: "image/png", buffer: PNG_1PX });
    await page.click("#gxApply");
    await page.waitForFunction(() => !document.querySelector("dialog.picker").open, null, { timeout: 5000 });
    check("add by file applied (data URL)", (await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--wall-texture"))).includes("data:image"));

    // Escape closes cleanly (first Esc clears the focused search field —
    // native input[type=search] behavior — the second cancels the dialog)
    await page.click("#addGalaxyBtn");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector(".stage").classList.contains("dimmed"));
    check("esc closes picker and restores stage", true);

    // Keyboard: M toggles sound
    await page.keyboard.press("m");
    check("M toggles sound on", (await page.getAttribute("#soundToggle", "aria-pressed")) === "true");
    await page.keyboard.press("m");

    check("no console/page errors (desktop)", errors.length === 0, errors.join(" | "));
    await page.close();

    // ── Mobile viewport ────────────────────────────────────────────────────
    const mErrors = [];
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      hasTouch: true,
      isMobile: true,
    });
    watchErrors(mobile, mErrors);
    await stubNasa(mobile);
    await mobile.goto(BASE);
    await mobile.tap("#engage");
    await mobile.tap("#addGalaxyBtn");
    await mobile.waitForSelector(".gx-thumb");
    const focused = await mobile.evaluate(() => document.activeElement?.id || "");
    check("no search autofocus on touch (keyboard stays down)", focused !== "gxSearch", `focus=${focused}`);
    await mobile.screenshot({ path: `${SHOTS}/04-picker-mobile.png` });
    await mobile.tap("#gxCancel");
    await mobile.waitForFunction(() => !document.querySelector(".stage").classList.contains("dimmed"));
    await mobile.screenshot({ path: `${SHOTS}/05-cruise-mobile.png` });
    check("no console/page errors (mobile)", mErrors.length === 0, mErrors.join(" | "));
    await mobile.close();

    // ── Reduced motion ─────────────────────────────────────────────────────
    const rm = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await rm.goto(BASE);
    check("reduced-motion note shown", (await rm.textContent("body")).includes("gentle drift"));
    await rm.click("#engage");
    await settle(rm);
    check("gentle drift → playbackRate 1", (await wrapRate(rm)) === 1);
    await rm.close();
  } finally {
    await browser.close();
    server.kill();
  }

  console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("E2E RUN FAILED:", e);
  process.exit(1);
});
