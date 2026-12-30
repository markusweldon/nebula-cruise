import { starTrails } from "./jump.js";
import { hullMaterial } from "./hull.js";
import { surface } from "./surface.js";
import { carrier } from "./carrier.js";
import { drawCockpit } from "./cockpit.js";
let cockpit = false;
import * as T from "three";
import "@fontsource/orbitron/latin-900.css";
import "@fontsource/space-grotesk/latin-600.css";
import "./styles.css";
import "./audio.js";
import { fighter } from "./fighter";
import { sky } from "./sky";
const $ = (id) => document.getElementById(id),
  audio = window.EngineAudio;
const renderer = new T.WebGLRenderer({
  canvas: $("space"),
  antialias: true,
  preserveDrawingBuffer: true,
});
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(55, 1, 0.1, 10000),
  ship = new T.Group(),
  model = fighter(),
  skybox = sky();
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
const altitudeAt = (p) => ground.height(sector, p.x, p.z);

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
const names = ["Aster Prime", "Ember Reach", "Vega Drift"],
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
const droneTemplate = buildDrone();
function buildDrone() {
  const drone = new T.Group();
  function component(geo, color, x, y, z, lit = false) {
    const item = mesh(geo, color, lit);
    item.position.set(x, y, z);
    drone.add(item);
    return item;
  }
  component(new T.IcosahedronGeometry(2.7, 1), 0x353a44, 0, 0, 0).scale.set(
    1,
    0.63,
    1.55,
  );
  component(new T.BoxGeometry(3, 0.48, 1.5), 0xff4615, 0, 0, 3.5, true);
  for (const s of [-1, 1]) {
    const foil = component(
      new T.ConeGeometry(2.7, 9, 4),
      0x7c858f,
      4 * s,
      0,
      -0.45,
    );
    foil.rotation.z = -s * 1.17;
    foil.scale.z = 1.4;
    for (const [r, len, z, color] of [
      [1.1, 7, -0.4, 0x1c2128],
      [0.86, 2, 3, 0x9e4025],
      [0.58, 2.3, 3.25, 0xff3521],
    ]) {
      component(
        new T.CylinderGeometry(r, r * 0.63, len, 10),
        color,
        4.45 * s,
        0,
        z,
        color === 0xff3521,
      ).rotation.x = Math.PI / 2;
    }
    component(
      new T.BoxGeometry(0.36, 3.5, 3.4),
      0x333942,
      s * 5.67,
      0.3,
      -1,
    ).rotation.z = -s * 0.65;
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      component(
        new T.TorusGeometry(1.12, 0.075, 6, 20),
        0x887d74,
        4.45 * s,
        0,
        1.7 + j * 0.24,
      );
    component(new T.BoxGeometry(0.4, 0.46, 7.5), 0x2c333c, s * 2.12, -0.12, -1);
    component(
      new T.BoxGeometry(0.39, 0.38, 1.4),
      0xff561e,
      s * 2.12,
      -0.12,
      -4.4,
      true,
    );
  }
  for (const m of drone.children) {
    if (m.material.isMeshBasicMaterial) continue;
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const colors = [];
    for (let i = 0; i < geo.attributes.position.count; i++)
      colors.push(...m.material.color.toArray());
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    m.geometry = geo;
    m.material = hullMaterial(geo, 3.4);
  }
  return drone;
}
function enterSector() {
  for (const o of [...enemies, ...shots, ...sparks]) field.remove(o);
  enemies = [];
  shots = [];
  sparks = [];
  pos.set(0, 0, 0);
  rot.identity();
  steeringInput = pitchInput = lift = 0;
  timer = 3;
  descent = sector ? 1 : 0;
  rocks.visible = dust.visible = !sector;
  light.color.set([0xffe1c6, 0xffc68e, 0xeaf7ff][sector]);
  keyVector.set(6, sector ? 4 : 5, sector ? -9 : -4).setLength(24);

  pos.y = sector ? 3100 : 0;
  if (sector) {
    speed = 215;
    throttle = 115;
    altitude = 3100;
  }
  $("route").textContent = "Jump · " + names[(sector + 1) % 3];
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
  for (let i = 0; i < 5; i++) spawn();
  enemies[0].position.set(0, 0, -280);
}
function change(next) {
  state = next;

  document.body.className = state;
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
      : names[sector] + " / " + kills + (kills === 1 ? " kill" : " kills");
  $("launch").querySelector("span").textContent =
    state === "paused"
      ? "Resume flight"
      : state === "over"
        ? "Retry flight"
        : "Launch";
  $("home").style.display = ["over", "paused"].includes(state)
    ? "flex"
    : "none";
  audio.setSpeed(1);
}
function start() {
  if (state !== "paused") {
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
    target = (sector + 1) % 3;
    warp = jumpTime;
    descent = 0;
    aim.set(0, 0);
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
$("camera").onclick = () => {
  cockpit = !cockpit;
  $("camera").setAttribute("aria-pressed", cockpit);
};
window.onkeydown = (e) => {
  if (state === "playing" && e.code === "KeyC" && !e.repeat)
    $("camera").click();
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
const bolt = mesh(new T.BoxGeometry(0.48, 0.48, 15), 0x60ffff, true),
  red = mesh(new T.BoxGeometry(1, 1, 9), 0xff4326, true),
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
      ground.height(sector, p.x + dir.x * distance, p.z + dir.z * distance) +
        26 -
        distance * 0.21,
    );
  }
  return minimum;
}
function update(dt) {
  if (warp) {
    const prev = warp;
    if (target && !ground.ready(target) && warp <= 1.6) return;
    warp = Math.max(0, warp - dt);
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
  if (sector) {
    const floor = altitudeAt(pos);
    const travel = forward();
    const safe = clearance(pos, travel, speed);
    pos.y = clamp(
      T.MathUtils.damp(pos.y, Math.max(pos.y, safe), 9, dt),
      floor + 15,
      2350,
    );
    altitude = pos.y - floor;
    const limit = travel.y < 0 ? altitude : 2350 - pos.y;
    if (limit < 64) {
      // Ease the nose level near the ground or ceiling without snapping pitch.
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
    if (damage <= 0 && speed > 10) {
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
  if (cool <= 0 && (held("Space") || held("mouse"))) {
    cool = 0.115;
    audio.fire();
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
        pos.clone().add(new V(5 * s, 0, 0).applyQuaternion(rot)),
        dir.clone(),
        false,
      );
  }
  for (const e of enemies) {
    const data = e.userData,
      delta = pos.clone().sub(e.position),
      distance = delta.length();
    e.lookAt(pos);
    e.rotateZ(0.5 * Math.sin(data.phase + elapsed * 1.25));
    e.position.addScaledVector(
      delta.normalize(),
      dt * (distance > 170 ? 22 : -35),
    );
    e.position.x += dt * 13 * Math.sin(elapsed + data.phase);
    e.position.y += dt * 9 * Math.cos(elapsed + data.phase);
    if (distance > 1100) e.position.copy(pos).addScaledVector(forward(), 600);
    if (sector)
      e.position.y = Math.max(altitudeAt(e.position) + 24, e.position.y);
    if ((data.fire -= dt) < 0 && distance < 460) {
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
      (sector && o.position.y < altitudeAt(o.position)) ||
      obstacles.some((s) => near(s.center) < s.radius - 2)
    ) {
      field.remove(o);
      return false;
    }
    if (b.hostile && near(pos) < 7) {
      hull -= 10;
      damage = 0.38;
      b.life = 0;
    }
    if (!b.hostile)
      for (const e of enemies)
        if (near(e.position) < 11) {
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
    f.scale.multiplyScalar(Math.exp(-dt * 4));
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
  if (sector && !warp) ctx.fillText(Math.round(altitude) + " M AGL", 0, -42);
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
let last = 0;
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
  if (state === "playing") update(dt);
  const progress = warp / jumpTime;
  $("route").disabled = !!warp;
  const tunnel = T.MathUtils.smoothstep(
    Math.min(progress, 1 - progress),
    0,
    0.255,
  );
  const phase = 1 - progress;
  trails.visible = warp > 0;
  trails.material.uniforms.phase.value = phase;
  trails.material.uniforms.height.value = h;
  const reveal = descent * T.MathUtils.smoothstep(1 - progress, 0.51, 1);
  const arc = T.MathUtils.smoothstep(reveal, 0.06, 1);
  ship.visible = !cockpit;
  skybox.material.uniforms.offset.value = -0.45;
  light.target.position.copy(pos);
  light.position.copy(pos).add(keyVector);
  const z = mobile ? (23 * h) / w : 25;
  const offset = new V(-0.78 * arc, 0.246 + 0.18 * arc, 1).normalize();
  const range = T.MathUtils.lerp(z, Math.max(15.4, (18.2 * h) / w), arc);
  camera.position
    .copy(offset)
    .multiplyScalar(cockpit ? 0 : range)
    .applyQuaternion(rot)
    .add(pos);
  if (sector && !warp)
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
        child.userData.nozzle * (1.6 + speed * 0.009 + 6 * tunnel);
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
  ground.update(descent < 0.71 && tunnel < 0.2 ? sector : 0, camera, pos);
  rim.intensity = 0.84 + tunnel * 1.9;
  light.intensity = (sector === 1 ? 6.6 : 5.1) * (1 - tunnel * 0.92);
  rim.color.set([0x8cbcfa, 0xffc09b, 0xa3d7ff][sector]).lerp(jumpBlue, tunnel);

  camera.fov =
    55 + 9 * Math.max(0, (speed - 120) / 145) * (1 - arc) + 16 * tunnel;

  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (state === "playing") {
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
    if (cockpit) {
      const inverse = rot.clone().invert();
      drawCockpit(
        ctx,
        w,
        h,
        speed,
        hull,
        kills,
        (warp || descent ? [] : enemies).map((e) =>
          e.position.clone().sub(pos).applyQuaternion(inverse),
        ),
        names[sector],
        model.rotation.z,
      );
    }
    hud();
  }
  renderer.render(scene, camera);

  requestAnimationFrame(frame);
}
frame(0);
