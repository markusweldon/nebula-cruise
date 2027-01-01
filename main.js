import { starTrails } from "./jump.js";
import { interceptor, flare, projectile } from "./combat.js";
import { surface } from "./surface.js";
import { carrier } from "./carrier.js";
import { drawCockpit, radar } from "./cockpit.js";
import { director, views } from "./views.js";
const lens = director();
let cockpit = false,
  view = 0,
  cruise = true,
  clean = false,
  craft = "Vesper",
  labelTimer;

import * as T from "three";
import "@fontsource/orbitron/latin-900.css";
import "@fontsource/space-grotesk/latin-600.css";
import "./styles.css";
import { audio } from "./audio.js";
import { fighter } from "./fighter";
import { sky } from "./sky";
const $ = (id) => document.getElementById(id);
const renderer = new T.WebGLRenderer({
  canvas: $("space"),
  antialias: true,
  preserveDrawingBuffer: true,
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, 0.1, 30000),
  ship = new T.Group(),
  skybox = sky();
let model = fighter(craft);
const fleet = new Map([[craft, model]]);
ship.add(model);
const trails = starTrails();
const escorts = [model.clone(), model.clone()];
scene.add(trails, ...escorts);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;

const ground = surface();
scene.add(ground.mesh);
let steeringInput = 0,
  pitchInput = 0,
  lift = 0;
let descent = 0,
  target = 0,
  altitude = 0;
const jumpTime = 3;
// Aster's carrier and asteroids are centered on its orbital launch point.
const datum = () => (sector === 0 ? -5200 : 0);
const altitudeAt = (p) => datum() + ground.height(sector, p.x, p.z);
let assist = null,
  orbitTime = 0;
function changeAltitude() {
  if (state !== "playing" || warp || descent || !ground.ready(sector)) return;
  if (assist) {
    assist = null;
    return;
  }
  const rising = pos.y - datum() < 3500;
  const heading = forward().setY(0);
  if (heading.lengthSq() < 0.001) heading.set(0, 0, -1);
  heading.normalize();
  assist = { rising, heading, initial: rot.clone(), start: pos.y, t: 0 };
  aim.set(0, 0);
}
$("altitude").onclick = changeAltitude;

const light = new T.DirectionalLight(0xffe1c6, 4.6);
light.castShadow = true;
light.shadow.mapSize.set(1024, 1024);
Object.assign(light.shadow.camera, {
  left: -9,
  right: 9,
  bottom: -9,
  top: 9,
  near: 1,
  far: 48,
});
light.shadow.normalBias = 0.018;
light.shadow.bias = -0.0003;
scene.add(light.target);
const keyVector = new T.Vector3();
const jumpBlue = new T.Color(0x398dff);
const rim = new T.DirectionalLight(0x76bbff, 2.4);
rim.position.set(-5, 1, 3);
scene.add(rim);
scene.add(skybox, ship, light, new T.HemisphereLight(0xddecff, 0x4765ad, 1.52));
const ctx = $("hud").getContext("2d");
let w, h;
function resize() {
  w = innerWidth;
  h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const dpi = Math.min(devicePixelRatio, 1.6);
  renderer.setPixelRatio(dpi);
  renderer.setSize(w, h, false);
  $("hud").width = w * dpi;
  $("hud").height = h * dpi;
  ctx.scale(dpi, dpi);
}
resize();
window.onresize = resize;

const V = T.Vector3,
  random = (range) => range * (Math.random() - 0.5);
function mesh(geometry, color, unlit = false) {
  return new T.Mesh(
    geometry,
    unlit
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshStandardMaterial({ color, flatShading: true }),
  );
}
const field = new T.Group();
scene.add(field);
const rockGeo = new T.IcosahedronGeometry(1, 4);
const attr = rockGeo.attributes.position;
for (let i = 0; i < attr.count; i++) {
  const p = new V().fromBufferAttribute(attr, i);
  p.multiplyScalar(
    0.9 +
      0.15 * Math.sin(5 * p.x + 6 * p.z) * Math.cos(7 * p.y) +
      0.067 * Math.cos(p.x * 19 + p.y * 9) * Math.sin(17 * p.z),
  );
  attr.setXYZ(i, ...p.toArray());
}
rockGeo.computeVertexNormals();
const regolith = new T.TextureLoader().load("/strata.webp");
regolith.wrapS = regolith.wrapT = T.RepeatWrapping;
regolith.repeat.set(3, 2);
const rocks = new T.InstancedMesh(
  rockGeo,
  new T.MeshStandardMaterial({
    color: 0x776c62,
    map: regolith,
    bumpMap: regolith,
    bumpScale: 0.12,
    roughness: 1,
  }),
  360,
);
const flagship = carrier();
field.add(rocks, flagship);
const obstacles = [];
const dust = new T.Points(
  new T.BufferGeometry().setFromPoints(
    Array.from(
      { length: 1500 },
      () => new V(random(320), random(320), random(320)),
    ),
  ),
  new T.PointsMaterial({
    color: 0xc8eaff,
    size: 0.22,
    transparent: true,
    opacity: 0.65,
  }),
);
field.add(dust);
let enemies = [],
  shots = [],
  sparks = [],
  state = "menu",
  sector = 1,
  kills = 0,
  hull = 100,
  speed = 0,
  throttle = 46,
  timer = 0,
  cool = 0,
  warp = 0,
  damage = 0,
  elapsed = 0;
const names = [
    "Aster Prime",
    "Ember Reach",
    "Vega Drift",
    "Azure Shoals",
    "Cinder Rift",
  ],
  pos = new V(),
  rot = new T.Quaternion(),
  keys = new Set(),
  aim = new T.Vector2();
const forward = () => new V(0, 0, -1).applyQuaternion(rot);
function spawn() {
  const drone = droneTemplate.clone();
  drone.position
    .set(random(420), random(190), -350 - Math.random() * 340)
    .applyQuaternion(rot)
    .add(pos);
  drone.userData = { phase: random(7), fire: 2 + Math.random() * 4 };
  enemies.push(drone);
  field.add(drone);
}
const droneTemplate = interceptor();
const muzzle = new T.Group(),
  flash = new T.PointLight(0x67eaff, 0, 17);
flash.position.set(0, 1, -4);
muzzle.add(flash);
for (const side of [-1, 1]) {
  for (const f of [flare(0x35dfff, 5), flare(0xafffff, 9, 0.063)]) {
    f.position.set(5.65 * side, -0.14, -6.55);
    muzzle.add(f);
  }
}
model.add(muzzle);
const buttons = document.querySelectorAll("#fleet button");
for (const button of buttons)
  button.onclick = () => {
    craft = button.textContent.trim();
    for (const b of buttons) b.setAttribute("aria-pressed", b === button);
    if (!fleet.has(craft)) fleet.set(craft, fighter(craft));
    ship.remove(model);
    model = fleet.get(craft);
    ship.add(model);
    model.add(muzzle);
  };

let burn = 0,
  kick = 0;
const pan = (p) =>
  clamp(
    p.clone().sub(pos).normalize().applyQuaternion(rot.clone().invert()).x,
    -1,
    1,
  );
function enterSector() {
  for (const o of [...enemies, ...shots, ...sparks]) field.remove(o);
  enemies = [];
  shots = [];
  sparks = [];
  lens.reset();
  model.rotation.z = 0;
  pos.set(0, 0, 0);
  rot.identity();
  steeringInput = pitchInput = lift = 0;
  timer = 3;
  assist = null;
  descent = sector ? 1 : 0;
  rocks.visible = dust.visible = !sector;
  light.color.set([0xffe1c6, 0xffc68e, 0xeaf7ff, 0xffecd0, 0xff9764][sector]);
  keyVector.set(6, sector ? 4 : 5, sector ? -9 : -4).setLength(24);

  pos.y = sector ? 3100 : 0;
  if (sector) {
    speed = 215;
    throttle = 115;
    altitude = 3100;
  }
  $("route").textContent = "Jump · " + names[(sector + 1) % names.length];
  skybox.material.uniforms.sector.value = sector;
  $("sector").textContent = names[sector];
  $("number").textContent = "Sector 0" + (sector + 1);
  obstacles.length = 0;
  flagship.visible = sector === 0;
  if (flagship.visible) obstacles.push(...flagship.userData.bounds);
  const rock = new T.Object3D();
  for (let i = 0; i < rocks.count; i++) {
    rock.position.set(random(2400), random(480), random(2400));
    rock.rotation.set(random(6), random(6), random(6));
    rock.scale.setScalar(2 + Math.random() ** 3 * 27);
    if (Math.abs(rock.position.x) < 55 && Math.abs(rock.position.y) < 55)
      rock.position.x += 120;
    if (!sector)
      obstacles.push(new T.Sphere(rock.position.clone(), rock.scale.x + 2));
    rock.updateMatrix();
    rocks.setMatrixAt(i, rock.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  if (cruise) return;
  for (let i = 0; i < 5; i++) spawn();
  enemies[0].position.set(0, 0, -280);
  // A flanking interceptor crosses the player's port side on the first merge.
  enemies[1].position.set(-31, 7, -92);
  enemies[1].userData.pass = 1.9;
}
function change(next) {
  state = next;

  document.body.className = state;
  setClean(false);
  document.body.classList.toggle("cruise", cruise);
  $("angle").textContent = "";

  keys.clear();
  touchKeys.clear();
  $("stick").firstElementChild.style.transform = "";
  aim.set(0, 0);
  $("title").innerHTML =
    state === "menu"
      ? "Nebula<br>Cruise"
      : state === "over"
        ? "Ship<br>Lost"
        : "Paused";
  $("intro").textContent =
    state === "menu"
      ? ""
      : names[sector] +
        " / " +
        craft +
        (cruise ? " / Cruise" : " / " + kills + " kills");
  $("launch").querySelector("span").textContent =
    state === "paused"
      ? "Resume flight"
      : state === "over"
        ? "Retry flight"
        : "Launch";
  $("home").style.display = ["over", "paused"].includes(state)
    ? "flex"
    : "none";
  audio.play(state === "playing");
  if (state === "menu" || state === "over") {
    audio.reset();
    burn = kick = 0;
  }
}
function start() {
  if (state !== "paused") {
    cruise = $("mode").value === "cruise";
    chooseView(0, false);
    speed = 0;
    throttle = 46;
    hull = 100;
    kills = warp = cool = damage = 0;
    enterSector();
  }
  change("playing");
}
function jump() {
  if (!warp && state === "playing") {
    target = (sector + 1) % names.length;
    assist = null;
    warp = jumpTime;
    descent = 0;
    aim.set(0, 0);
    audio.boost(false);
    audio.jump();
  }
}
$("launch").onclick = start;
$("route").onclick = jump;
$("destination").onchange = () => {
  sector = Number($("destination").value);
  $("sector").textContent = names[sector];
  $("number").textContent = "Sector 0" + (sector + 1);
};

$("home").onclick = () => {
  sector = 1;
  $("destination").value = "1";
  warp = 0;
  enterSector();
  change("menu");
};
$("pause").onclick = () => change("paused");
$("help").onclick = () =>
  $("help").blur() || document.querySelector("dialog").showModal();
$("sound").onclick = () => {
  audio.setMuted(!audio.isMuted());
  $("sound").setAttribute("aria-pressed", !audio.isMuted());
};
if (!document.fullscreenEnabled) $("full").style.display = "none";
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function setClean(value) {
  clean = value;
  document.body.classList.toggle("clean", clean);
}
function chooseView(index, announce = true) {
  view = index;
  cockpit = view === 1;
  lens.reset();
  aim.set(0, 0);
  $("camera").dataset.view = views[view];
  $("camera").title = views[view] + " · Next view (C)";
  clearTimeout(labelTimer);
  if (announce) {
    $("angle").textContent = views[view] + "   /   " + (view + 1) + " of 6";
    labelTimer = setTimeout(() => ($("angle").textContent = ""), 1600);
  }
}
$("camera").onclick = () => chooseView((view + 1) % views.length);
window.onkeydown = (e) => {
  if (state === "playing" && !e.repeat) {
    if (e.code === "KeyO") changeAltitude();
    if (e.code === "KeyC") $("camera").click();
    if (/^Digit[1-6]$/.test(e.code)) chooseView(Number(e.code.slice(-1)) - 1);
    if (e.code === "KeyH") setClean(!clean);
  }
  if (document.querySelector("dialog").open) return;
  if (e.code === "Space") e.preventDefault();
  if (!e.repeat && e.code === "Escape") {
    if (state === "playing") change("paused");
    else if (state === "paused") start();
  }
  if (e.code === "KeyJ" && !e.repeat) jump();
  keys.add(e.code);
};
window.onkeyup = (e) => keys.delete(e.code);
// Browser controls and embedded previews can take focus during a touch gesture.
// Only pause when the document actually leaves the screen.
window.onblur = () => {
  keys.delete("mouse");
  for (const key of keys) if (!touchKeys.has(key)) keys.delete(key);
  if (!touchKeys.has("pad")) aim.set(0, 0);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state === "playing") change("paused");
});
document.addEventListener("freeze", () => {
  if (state === "playing") change("paused");
});
const touchKeys = new Map();
window.onpointermove = (e) => {
  if (
    state === "playing" &&
    !warp &&
    e.pointerType === "mouse" &&
    !e.target.closest("button")
  )
    aim
      .set(((e.clientX - w / 2) * 3) / w, ((e.clientY - h / 2) * 3) / h)
      .clampLength(0, 1);
};
window.onpointerdown = (e) => {
  if (
    state === "playing" &&
    !e.target.closest("button, #stick") &&
    (cruise || clean)
  ) {
    setClean(!clean);
    aim.set(0, 0);
    return;
  }
  if (e.pointerType === "mouse" && !e.target.closest("button"))
    keys.add("mouse");
};
window.onpointerup = () => keys.delete("mouse");
$("jump").onclick = jump;
for (const [id, key] of [
  ["fire", "Space"],
  ["boost", "ShiftLeft"],
  ["stick", "pad"],
]) {
  const el = $(id);
  el.onpointerdown = (e) => {
    if (touchKeys.has(key)) return;
    touchKeys.set(key, e.pointerId);
    el.setPointerCapture(e.pointerId);
    keys.add(key);
  };
  el.onpointercancel =
    el.onpointerup =
    el.onlostpointercapture =
      (e) => {
        if (touchKeys.get(key) !== e.pointerId) return;
        touchKeys.delete(key);
        keys.delete(key);
        if (id === "stick") {
          aim.set(0, 0);
          el.firstChild.style.transform = "";
        }
      };
  if (id === "stick")
    el.onpointermove = (e) => {
      if (touchKeys.get(key) !== e.pointerId) return;
      const rect = el.getBoundingClientRect();
      aim
        .set((e.clientX - rect.x - 56) / 38, (e.clientY - rect.y - 56) / 38)
        .clampLength(0, 1);
      el.firstChild.style.transform =
        "translate(" + aim.x * 38 + "px," + aim.y * 38 + "px)";
    };
}
const bolt = projectile(false),
  red = projectile(true),
  spark = mesh(new T.OctahedronGeometry(1.6), 0xff953e, true);
function shoot(origin, dir, hostile) {
  const o = (hostile ? red : bolt).clone();
  o.position.copy(origin);
  o.lookAt(origin.clone().add(dir));
  o.userData = {
    hostile,
    vel: dir.multiplyScalar(hostile ? 165 : 900),
    life: 4,
  };
  field.add(o);
  shots.push(o);
}
const held = (k) => Number(keys.has(k)),
  clamp = T.MathUtils.clamp;
function clearance(p, dir, velocity) {
  // Look ahead of the nose so cliffs cause a gradual climb, not a camera teleport.
  let minimum = altitudeAt(p) + 24;
  for (let i = 1; i <= 18; i++) {
    const distance = i * Math.max(4, velocity * 0.045);
    minimum = Math.max(
      minimum,
      datum() +
        ground.height(sector, p.x + dir.x * distance, p.z + dir.z * distance) +
        26 -
        distance * 0.21,
    );
  }
  return minimum;
}
function update(dt) {
  orbitTime += dt;
  kick = Math.max(0, kick - dt * 13);
  const boosting = !!(
    !warp &&
    !descent &&
    !assist &&
    (held("ShiftLeft") || held("ShiftRight"))
  );
  audio.boost(boosting);
  burn = T.MathUtils.damp(burn, boosting ? 1 : 0, boosting ? 8 : 4, dt);
  if (warp) {
    const prev = warp;
    if (target && !ground.ready(target) && warp <= 1.6) return;
    warp = Math.max(0, warp - dt);
    if (prev > 0.34 && warp <= 0.34) audio.exit();
    if (prev > 1.5 && warp <= 1.5) {
      sector = target;
      enterSector();
      hull = 100;
    }
    return;
  }
  if (descent) {
    if (!ground.ready(sector)) return;
    descent = Math.max(0, descent - dt / 6);
    const steering = held("ArrowRight") - held("ArrowLeft") || aim.x;
    steeringInput = T.MathUtils.damp(steeringInput, steering, 6, dt);
    pos.x += steeringInput * dt * 110;
    pos.z = -1650 * (1 - descent);
    // The approach follows a smooth arc, independent of fine terrain detail.
    const approach = 148 + 2952 * descent ** 2;
    const ahead = clearance(pos, new V(0, 0, -1), 275);
    lift = T.MathUtils.damp(lift, Math.max(0, ahead - approach), 7, dt);
    pos.y = Math.max(altitudeAt(pos) + 25, approach + lift);
    altitude = pos.y - altitudeAt(pos);
    rot.setFromEuler(new T.Euler(-0.34 * Math.sin(descent * Math.PI), 0, 0));
    model.rotation.z = -steeringInput * 0.54 - 0.38 * Math.sin(descent * 4.8);
    audio.setSpeed(27);
    if (!descent) {
      for (const e of enemies) e.position.add(pos);
      aim.set(0, 0);
      timer = 2;
    }
    return;
  }
  if (assist) {
    const a = assist;
    a.t = Math.min(1, a.t + dt / 7);
    const ease = T.MathUtils.smoothstep(a.t, 0, 1);
    const pitch = (a.rising ? 0.53 : -0.47) * Math.sin(Math.PI * a.t);
    rot
      .copy(a.initial)
      .slerp(
        new T.Quaternion().setFromEuler(
          new T.Euler(pitch, Math.atan2(-a.heading.x, -a.heading.z), 0, "YXZ"),
        ),
        Math.min(1, a.t * 6),
      );
    speed = T.MathUtils.damp(speed, 224, 3, dt);
    pos.addScaledVector(a.heading, speed * dt);
    const safe = clearance(pos, a.heading, speed);
    pos.y = Math.max(
      safe,
      T.MathUtils.lerp(a.start, datum() + (a.rising ? 5200 : 195), ease),
    );
    altitude = pos.y - altitudeAt(pos);
    model.rotation.z *= Math.exp(-5 * dt);
    audio.setSpeed(24);
    if (a.t === 1) {
      assist = null;
      aim.set(0, 0);
    }
    return;
  }
  elapsed += dt;
  timer -= dt;
  cool -= dt;
  damage -= dt;
  const axis = (v) => (Math.sign(v) * Math.max(0, Math.abs(v) - 0.055)) / 0.945;
  steeringInput = T.MathUtils.damp(
    steeringInput,
    held("ArrowRight") - held("ArrowLeft") || axis(aim.x),
    10,
    dt,
  );
  pitchInput = T.MathUtils.damp(
    pitchInput,
    held("ArrowDown") - held("ArrowUp") || axis(aim.y),
    10,
    dt,
  );
  const x = steeringInput,
    y = pitchInput;

  rot
    .multiply(
      new T.Quaternion().setFromEuler(
        new T.Euler(
          -y * dt * 1.4,
          -x * dt * 1.4,
          (held("KeyA") - held("KeyD")) * dt * 2,
        ),
      ),
    )
    .normalize();
  throttle = clamp(throttle + (held("KeyW") - held("KeyS")) * dt * 85, 0, 120);
  speed = T.MathUtils.damp(
    speed,
    held("ShiftLeft") || held("ShiftRight") ? 265 : throttle,
    2,
    dt,
  );
  audio.setSpeed(1 + speed * 0.1);
  pos.addScaledVector(forward(), speed * dt);
  if (ground.ready(sector)) {
    const floor = altitudeAt(pos);
    const travel = forward();
    const safe = clearance(pos, travel, speed);
    pos.y = Math.max(
      T.MathUtils.damp(pos.y, Math.max(pos.y, safe), 9, dt),
      floor + 15,
    );
    altitude = pos.y - floor;
    const limit = travel.y < 0 ? altitude : Infinity;
    if (limit < 64) {
      // Ease the nose level near the ground without snapping pitch.
      const level = travel.clone().setY(0);
      if (level.lengthSq() < 0.0001)
        level.set(0, 1, 0).applyQuaternion(rot).setY(0);
      const correction = new T.Quaternion().setFromUnitVectors(
        travel,
        level.normalize(),
      );
      rot.premultiply(
        new T.Quaternion().slerp(
          correction,
          1 - Math.exp(-9 * dt * (1 - limit / 64)),
        ),
      );
    }
  }
  for (const sphere of obstacles) {
    if (!sphere.containsPoint(pos)) continue;
    const normal = pos.clone().sub(sphere.center).normalize();
    pos.copy(sphere.center).addScaledVector(normal, sphere.radius + 1);
    if (!cruise && damage <= 0 && speed > 10) {
      audio.hit();
      hull -= 20;
      damage = 0.6;
    }
    speed = throttle = 0;
  }
  model.rotation.z = T.MathUtils.damp(model.rotation.z, -x * 0.62, 5, dt);
  const a = dust.geometry.attributes.position;
  const p = new V();
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i).sub(pos);
    p.x -= 320 * Math.round(p.x / 320);
    p.y -= 320 * Math.round(p.y / 320);
    p.z -= 320 * Math.round(p.z / 320);
    p.add(pos);
    a.setXYZ(i, p.x, p.y, p.z);
  }
  a.needsUpdate = true;
  dust.frustumCulled = false;
  if (!cruise && cool <= 0 && (held("Space") || held("mouse"))) {
    cool = 0.115;
    audio.fire();
    kick = 1;
    let dir = forward(),
      best = 0.995;
    for (const e of enemies) {
      const v = e.position.clone().sub(pos).normalize(),
        score = v.dot(forward());
      if (score > best) {
        dir = v;
        best = score;
      }
    }
    for (const s of [-1, 1])
      shoot(
        pos
          .clone()
          .add(
            new V(5.65 * s, -0.14, -6.5)
              .applyQuaternion(model.quaternion)
              .applyQuaternion(rot),
          ),
        dir.clone(),
        false,
      );
  }
  for (const e of enemies) {
    const data = e.userData,
      delta = pos.clone().sub(e.position),
      distance = delta.length();
    if (data.pass > 0) {
      data.pass -= dt;
      const velocity = new V(11, 3, 97);
      e.lookAt(e.position.clone().add(velocity));
      e.rotateZ(-0.52 + 0.32 * Math.sin(data.pass * 3));
      e.position.addScaledVector(velocity, dt);
      if (ground.ready(sector))
        e.position.y = Math.max(altitudeAt(e.position) + 24, e.position.y);
      if (distance < 60 && !data.flyby) {
        data.flyby = true;
        audio.pass(pan(e.position));
      }
      continue;
    }
    e.lookAt(pos);
    e.rotateZ(0.5 * Math.sin(data.phase + elapsed * 1.25));
    e.position.addScaledVector(
      delta.normalize(),
      dt * (distance > 170 ? 22 : -35),
    );
    e.position.x += dt * 13 * Math.sin(elapsed + data.phase);
    e.position.y += dt * 9 * Math.cos(elapsed + data.phase);
    if (distance > 1100) e.position.copy(pos).addScaledVector(forward(), 600);
    if (ground.ready(sector))
      e.position.y = Math.max(altitudeAt(e.position) + 24, e.position.y);
    if ((data.fire -= dt) < 0 && distance < 460) {
      audio.enemy(pan(e.position), distance);
      shoot(e.position, delta, true);
      data.fire = 3 + Math.random() * 3;
    }
  }
  shots = shots.filter((o) => {
    const b = o.userData,
      segment = new T.Line3(
        o.position.clone(),
        o.position.addScaledVector(b.vel, dt),
      );
    const closest = new V();
    const near = (p) =>
      segment.closestPointToPoint(p, true, closest).distanceTo(p);
    if (
      (ground.ready(sector) && o.position.y < altitudeAt(o.position)) ||
      obstacles.some((s) => near(s.center) < s.radius - 2)
    ) {
      field.remove(o);
      return false;
    }
    if (b.hostile && near(pos) < 7) {
      audio.hit();
      hull -= 10;
      damage = 0.38;
      b.life = 0;
    }
    if (!b.hostile)
      for (const e of enemies)
        if (near(e.position) < 11) {
          audio.blast(pan(e.position), pos.distanceTo(e.position));
          for (const f of [
            flare(0xff5a14, 125),
            flare(0xffec9a, 53),
            flare(0xffb859, 190, 0.055),
          ]) {
            f.position.copy(e.position);
            f.userData.vel = new V();
            f.userData.burst = true;
            sparks.push(f);
            field.add(f);
          }
          for (let i = 0; i < 27; i++) {
            const f = spark.clone();
            f.position.copy(e.position);
            f.userData.vel = new V(random(75), random(75), random(75));
            sparks.push(f);
            field.add(f);
          }
          field.remove(e);
          enemies.splice(enemies.indexOf(e), 1);
          kills++;
          spawn();
          b.life = 0;
          break;
        }
    if ((b.life -= dt) > 0) return true;
    field.remove(o);
    return false;
  });
  sparks = sparks.filter((f) => {
    f.position.addScaledVector(f.userData.vel, dt);
    f.scale.multiplyScalar(Math.exp(-dt * (f.userData.burst ? 9 : 4)));
    if (f.scale.x > 0.05) return true;
    field.remove(f);
    return false;
  });
  if (hull <= 0) change("over");
}
function hud() {
  const cx = w / 2,
    cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.textAlign = "center";
  ctx.letterSpacing = "0px";
  ctx.font = "bold 13px monospace";
  ctx.shadowColor = "#021322";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  if (
    (descent || warp) &&
    (!(warp ? target : sector) || ground.ready(warp ? target : sector))
  ) {
    if (cockpit) {
      ctx.restore();
      return;
    }
    ctx.fillStyle = "#fff5e7";
    ctx.shadowBlur = 6;
    ctx.letterSpacing = w < 500 ? "1px" : "3px";
    ctx.font = "600 12px Space Grotesk";
    ctx.fillText(
      (warp ? "JUMP  /  " : "") + names[warp ? target : sector].toUpperCase(),
      0,
      cy * (w < 500 ? -0.63 : 0.81),
    );
    ctx.restore();
    return;
  }
  if (sector || warp) {
    ctx.fillStyle = "#051427aa";
    if (!cockpit) ctx.fillRect(-141, cy - 36, 282, 25);
    if (!warp) ctx.fillRect(-54, -57, 108, 22);
    if (timer > 0 || warp || descent)
      ctx.fillRect(-132, -cy * 0.57 - 16, 264, 23);
  }
  if (damage > 0) {
    ctx.fillStyle = "rgba(255,56,0," + damage * 0.6 + ")";
    ctx.fillRect(-cx, -cy, w, h);
  }
  ctx.strokeStyle = ctx.fillStyle = "#9afaff";
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, 7);
  ctx.stroke();
  ctx.fillRect(-2, -2, 4, 4);
  for (const s of [-1, 1]) ctx.fillRect(s * 24 - 5, -1, 10, 2);
  if (!cockpit)
    ctx.fillText(
      Math.round(speed) +
        " M/S   |   HULL " +
        hull +
        "%   |   " +
        kills +
        (kills === 1 ? " KILL" : " KILLS"),
      0,
      cy - 20,
    );
  if (ground.ready(sector) && !warp)
    ctx.fillText(Math.round(altitude) + " M AGL", 0, -42);
  if (timer > 0 || warp || descent)
    ctx.fillText(
      (warp && target && !ground.ready(target)) ||
        (!warp && descent && !ground.ready(sector))
        ? "LOADING TERRAIN"
        : warp
          ? "HYPERJUMP  /  " + names[target].toUpperCase()
          : names[sector].toUpperCase() +
            (descent ? "  /  ENTRY" : "  /  INTERCEPT DRONES"),
      0,
      -cy * 0.57,
    );
  if (warp || descent) {
    ctx.restore();
    return;
  }
  for (const e of enemies) {
    const p = e.position.clone().project(camera);
    let x = p.x * cx,
      y = -p.y * cy;
    ctx.strokeStyle = ctx.fillStyle = "#ff755d";
    if (p.z > 1 || Math.abs(x) > cx - 28 || Math.abs(y) > cy - 45) {
      if (p.z > 1) {
        x = -x;
        y = -y;
      }
      const a = Math.atan2(y, x);
      ctx.save();
      ctx.rotate(a);
      ctx.fillText("▶", Math.min(cx, cy) * 0.8, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.restore();
      ctx.fillText(Math.round(pos.distanceTo(e.position)) + " m", x, y + 32);
    }
  }
  ctx.restore();
}
let last = 0,
  frames = 0,
  sampleStart = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.clearRect(0, 0, w, h);
  const menu = state === "menu",
    mobile = w <= h;
  if (menu) {
    requestAnimationFrame(frame);
    return;
  }
  if (state === "playing") {
    if (!sampleStart) sampleStart = now;
    frames++;
    if (now - sampleStart >= 600) {
      $("fps").textContent =
        Math.round((frames * 1000) / (now - sampleStart)) + " FPS";
      sampleStart = now;
      frames = 0;
    }
    update(dt);
  } else {
    sampleStart = frames = 0;
  }
  const elevation = pos.y - datum();
  $("altitude").disabled = !!(warp || descent || !ground.ready(sector));
  const action = assist
    ? assist.rising
      ? "Climbing · Cancel"
      : "Descending · Cancel"
    : elevation >= 3500
      ? "Re-enter"
      : "To orbit";
  if ($("altitude").textContent !== action) $("altitude").textContent = action;

  const progress = warp / jumpTime;
  $("route").disabled = !!warp;
  const tunnel = T.MathUtils.smoothstep(
    Math.min(progress, 1 - progress),
    0,
    0.255,
  );
  const phase = 1 - progress;
  const punch = Math.exp(-(((phase - 0.244) / 0.042) ** 2)),
    exit = Math.exp(-(((phase - 0.889) / 0.062) ** 2));
  trails.visible = warp > 0 || burn > 0.01;
  trails.material.uniforms.burn.value = warp ? 0 : burn;
  trails.material.uniforms.travel.value = elapsed * 2.7;
  muzzle.visible = kick > 0.01;
  flash.intensity = kick * 230;
  for (const f of muzzle.children) if (f.isSprite) f.material.opacity = kick;

  trails.material.uniforms.phase.value = phase;
  trails.material.uniforms.height.value = h;
  const reveal = descent * T.MathUtils.smoothstep(1 - progress, 0.51, 1);
  const arc = T.MathUtils.smoothstep(reveal, 0.06, 1);
  ship.visible = !cockpit;
  skybox.material.uniforms.alt.value = elevation;
  skybox.material.uniforms.orbitTime.value = orbitTime;
  light.target.position.copy(pos);
  light.position.copy(pos).add(keyVector);
  const z =
    (mobile ? (23 * h) / w : 25) *
    (craft === "Vesper" || craft === "Manta" ? 1.18 : 1);
  const offset = new V(-0.78 * arc, 0.246 + 0.18 * arc, 1).normalize();
  const range = T.MathUtils.lerp(z, Math.max(15.4, (18.2 * h) / w), arc);
  camera.position
    .copy(offset)
    .multiplyScalar(cockpit ? 0 : range)
    .applyQuaternion(rot)
    .add(pos);
  if (ground.ready(sector) && !warp)
    camera.position.y = Math.max(
      camera.position.y,
      altitudeAt(camera.position) + 5,
    );
  camera.quaternion.copy(rot);
  if (!cockpit) {
    camera.rotateY(Math.atan2(offset.x, offset.z));
    camera.rotateX(-arc * 0.37);
  }
  ship.position.copy(pos);
  ship.quaternion.copy(rot);
  for (const child of model.children)
    if (child.userData.nozzle) {
      child.scale.z =
        child.userData.nozzle *
        (1.6 +
          speed * 0.009 +
          8 * tunnel +
          burn * (7 + 0.46 * Math.sin(elapsed * 61)));
      child.material.uniforms.heat.value = Math.max(tunnel, burn);
      child.material.uniforms.clock.value = elapsed + 3 - warp;
    }
  // Wingmates fan out and leave the flight path before weapons come online.
  escorts.forEach((mate, i) => {
    mate.visible = descent > 0 && !warp;
    if (!mate.visible) return;
    const sign = i ? 1 : -1,
      peel = 1 - T.MathUtils.smoothstep(descent, 0.04, 0.43);
    mate.position
      .set(
        sign * (16 + peel * 125),
        1 + sign * (1 + peel * 24),
        -34 - i * 19 - 18 * descent,
      )
      .applyQuaternion(rot)
      .add(pos);
    mate.quaternion.copy(rot);
    mate.rotateY(-sign * peel * 0.85);
    mate.rotateZ(sign * (0.21 + peel));
  });
  const uniforms = skybox.material.uniforms;
  uniforms.transit.value = tunnel;
  uniforms.clock.value = jumpTime - warp;
  uniforms.descent.value = descent;
  uniforms.sector.value = sector;
  field.visible = !descent && tunnel < 0.2;
  ground.update(
    tunnel < 0.2 ? sector : null,
    camera,
    pos,
    1 - T.MathUtils.smoothstep(elevation, 1500, 3050),
    orbitTime,
  );
  dust.visible = elevation > 3100;
  rim.intensity = 0.84 + tunnel * 1.9 + burn * 1.5 + 6 * (punch + exit);
  light.intensity = (sector === 1 ? 6.6 : 5.1) * (1 - tunnel * 0.92);
  rim.color
    .set([0x8cbcfa, 0xffc09b, 0xa3d7ff, 0x67e6ff, 0xad89ff][sector])
    .lerp(jumpBlue, tunnel);

  camera.fov =
    55 +
    9 * Math.max(0, (speed - 120) / 145) * (1 - arc) +
    18 * tunnel +
    9 * punch -
    6 * exit +
    burn * 6 +
    kick * 0.52;

  if (view >= 2 && !warp) {
    lens.track(
      camera,
      view,
      state === "playing" ? dt : 0,
      pos,
      rot,
      speed,
      craft === "Vesper" || craft === "Manta" ? 1.23 : 1,
      (p) => altitudeAt(p),
    );
    trails.visible = false;
  }
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (state === "playing") {
    if (punch + exit > 0.001) {
      ctx.fillStyle = "rgba(190,226,255," + (0.34 * punch + 0.49 * exit) + ")";
      ctx.fillRect(0, 0, w, h);
    }
    if (cockpit && kick) {
      for (const x of [0, w]) {
        const g = ctx.createRadialGradient(
          x,
          h * 0.65,
          0,
          x,
          h * 0.65,
          w * 0.35,
        );
        g.addColorStop(0, "rgba(75,217,255," + kick * 0.51 + ")");
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }
    if (descent && !warp) {
      const cloud = Math.exp(-Math.pow((descent - 0.71) * 17, 2));
      const plasma = ctx.createRadialGradient(
        w / 2,
        h / 2,
        0,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.65,
      );
      plasma.addColorStop(0, "transparent");
      plasma.addColorStop(0.8, "#ff641395");
      plasma.addColorStop(1, "#ffda71");
      ctx.globalAlpha = Math.sin(descent * Math.PI) * 0.55;
      ctx.fillStyle = plasma;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = cloud;
      ctx.fillStyle = sector === 1 ? "#ffeacc" : "#e6f3ff";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    const inverse = rot.clone().invert();
    const contacts = (warp || descent ? [] : enemies).map((e) =>
      e.position.clone().sub(pos).applyQuaternion(inverse),
    );
    if (!clean && cockpit) {
      drawCockpit(
        ctx,
        w,
        h,
        speed,
        hull,
        kills,
        contacts,
        names[sector],
        model.rotation.z,
        elapsed,
        craft,
        cruise,
      );
    } else if (!clean && !cruise && view === 0 && !warp && !descent) {
      ctx.save();
      const compact = w < 800 || matchMedia("(pointer:coarse)").matches;
      ctx.translate(
        compact ? w - 72 : 124,
        compact ? Math.max(104, h * 0.05 + 84) : h - 81,
      );
      const scale = compact ? 0.77 : 1.26;
      ctx.scale(scale, scale);
      ctx.fillStyle = "#020d17ce";
      ctx.strokeStyle = "#55878f";
      ctx.beginPath();
      ctx.roundRect(-85, -43, 170, 86, 10);
      ctx.fill();
      ctx.stroke();
      radar(ctx, contacts, elapsed, craft);
      ctx.restore();
    }
    if (!clean && view < 2) {
      if (!cruise || descent || warp) hud();
      else if (!cockpit) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.font = "bold 12px monospace";
        ctx.fillStyle = "#defaff";
        ctx.shadowColor = "#031120";
        ctx.shadowBlur = 5;
        ctx.fillText(
          names[sector].toUpperCase() +
            "   /   " +
            Math.round(speed) +
            " M/S" +
            (elevation >= 3500
              ? "   /   ORBIT"
              : "   /   " + Math.round(altitude) + " M AGL"),
          w / 2,
          h - 19,
        );
        ctx.restore();
      }
    }
  }
  renderer.render(scene, camera);

  requestAnimationFrame(frame);
}
frame(0);
