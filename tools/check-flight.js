import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
import { surface } from "../surface.js";

test("terrain grid is stationary through camera movement and tile recycling", (t) => {
  t.mock.method(T.TextureLoader.prototype, "load", () => new T.Texture());
  const ground = surface();
  const camera = new T.PerspectiveCamera();
  function sample(x, z) {
    camera.position.set(x, 100, z);
    ground.update(1, camera, camera.position);
    ground.mesh.updateMatrixWorld();
    const tile = ground.mesh.children.find(
      (m) =>
        m.matrixWorld.elements[12] === 0 && m.matrixWorld.elements[14] === 0,
    );
    assert.ok(tile);
    return new T.Vector3()
      .fromBufferAttribute(tile.geometry.attributes.position, 78)
      .applyMatrix4(tile.matrixWorld)
      .toArray();
  }
  const fixed = sample(0, 0);
  for (const [x, z] of [
    [3.99, 4.01],
    [255.99, 255.99],
    [256.01, 256.01],
    [-512, 512],
    [1700, -1300],
  ])
    assert.deepEqual(sample(x, z), fixed);
  ground.update(0, camera, camera.position);
  assert.equal(ground.mesh.visible, false);
});

test("social crawlers see the title and a public card without JavaScript", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /<title>Nebula Cruise<\/title>/);
  const meta = (key) =>
    html.match(
      new RegExp('(?:name|property)="' + key + '"\\s+content="([^"]+)"'),
    )?.[1];
  const url = new URL(meta("og:image"));
  assert.equal(url.origin, "https://nebula-cruise.vercel.app");
  assert.equal(meta("twitter:image"), url.href);
  assert.equal(meta("twitter:card"), "summary_large_image");
  assert.equal(meta("og:title"), "Nebula Cruise");
  const jpeg = readFileSync("public" + url.pathname);
  const sof = jpeg.indexOf(Buffer.from([255, 192]));
  assert.ok(sof > 0);
  assert.equal(jpeg.readUInt16BE(sof + 5), 630);
  assert.equal(jpeg.readUInt16BE(sof + 7), 1200);
});

test("ion fire and hull impacts use separate cues over a steady ambient loop", async (t) => {
  const played = [];
  const node = () => ({
    connect: (n) => n,
    gain: { setTargetAtTime() {} },
    playbackRate: { setTargetAtTime() {} },
    pan: {},
    start() {
      played.push([this.buffer, this.loop]);
    },
  });
  class Context {
    createGain = node;
    createStereoPanner = node;
    createBufferSource = node;
    createDynamicsCompressor() {
      return {
        ...node(),
        threshold: {},
        knee: {},
        ratio: {},
        attack: {},
        release: {},
      };
    }
    async decodeAudioData(url) {
      return url;
    }
    resume() {}
  }
  t.mock.method(globalThis, "fetch", async (url) => ({
    ok: readFileSync("public" + url).length > 0,
    arrayBuffer: async () => url,
  }));
  globalThis.window = { AudioContext: Context };
  t.after(() => {
    delete globalThis.window;
  });
  const { audio } = await import("../audio.js");
  audio.play(true);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(played.some(([url, loop]) => url === "/sfx/drift.mp3" && loop));
  played.length = 0;
  audio.fire();
  audio.enemy(0, 100);
  audio.hit();
  assert.deepEqual(played, [
    ["/sfx/ion.mp3", false],
    ["/sfx/ion.mp3", false],
    ["/sfx/hit.mp3", false],
  ]);
});
