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
  ground.update(null, camera, camera.position);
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

test("flyby tracks a passing ship from one world position, then changes sides", async () => {
  const { director, views } = await import("../views.js");
  const lens = director(),
    camera = new T.PerspectiveCamera(55, 1.6, 0.1, 10000);
  const position = new T.Vector3(),
    rotation = new T.Quaternion();
  const step = () =>
    lens.track(
      camera,
      views.indexOf("Flyby"),
      0.05,
      position,
      rotation,
      46,
      1,
      () => -100,
    );
  step();
  const anchor = camera.position.clone();
  assert.ok(anchor.z < 0);
  for (let frame = 1; frame <= 48; frame++) {
    position.z -= 2.3;
    step();
    assert.deepEqual(camera.position, anchor);
    assert.ok(
      camera
        .getWorldDirection(new T.Vector3())
        .dot(position.clone().sub(anchor).normalize()) > 0.99,
    );
  }
  assert.ok(position.z < anchor.z);
  for (let frame = 0; frame < 60; frame++) {
    position.z -= 2.3;
    step();
  }
  assert.ok(camera.position.x * anchor.x < 0);
});

test("external views clear terrain and frame the ship on portrait displays", async () => {
  const { director, views } = await import("../views.js");
  for (const view of ["Orbit", "Wing", "Nose", "Flyby"]) {
    const lens = director(),
      camera = new T.PerspectiveCamera(55, 390 / 844, 0.1, 10000);
    const position = new T.Vector3(0, 120, 0);
    lens.track(
      camera,
      views.indexOf(view),
      0.05,
      position,
      new T.Quaternion(),
      115,
      1.23,
      () => 119,
    );
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    assert.ok(camera.position.y >= 124);
    for (const x of [-9.8, 9.8]) {
      const point = new T.Vector3(x, 120, 3.8).project(camera);
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, view);
    }
  }
});

test("all five launch sites have terrain out to 12 km and a matching route", (t) => {
  const html = readFileSync("index.html", "utf8");
  const options = [...html.matchAll(/<option value="(\d+)"[^>]*>([^·]+) ·/g)];
  assert.equal(options.length, 5);
  const names = JSON.parse(
    readFileSync("main.js", "utf8")
      .match(/const names = (\[[^\]]+\])/)[1]
      .replace(/,\s*\]$/, "]"),
  );
  t.mock.method(T.TextureLoader.prototype, "load", (url) => {
    assert.ok(readFileSync("public" + url).length);
    return new T.Texture();
  });
  const ground = surface();
  const camera = new T.PerspectiveCamera();
  for (const [, id, name] of options) {
    assert.equal(names[Number(id)], name);
    ground.update(Number(id), camera, camera.position);
    assert.ok(ground.mesh.visible);
    assert.ok(ground.mesh.children[0].material.uniforms.mapData.value);
    assert.ok(
      ground.mesh.children.some(
        (t) => t.position.x >= 12000 && t.position.z === 0,
      ),
    );
  }
  ground.update(3, camera, camera.position, 0);
  assert.equal(ground.mesh.visible, false);
});
