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
const light = new T.DirectionalLight(0xffe1c6, 4.6);
light.position.set(6, 5, -4);
const rim = new T.DirectionalLight(0x76bbff, 2.4);
rim.position.set(-5, 1, 3);
scene.add(rim);
scene.add(skybox, ship, light, new T.HemisphereLight(0xddecff, 0x4765ad, 1.52));
const ctx = $("hud").getContext("2d");
let dirty = true,
  w,
  h;
function resize() {
  dirty = true;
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
T.DefaultLoadingManager.onLoad = () => {
  dirty = true;
};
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
const rockGeo = new T.DodecahedronGeometry(1, 1);
const attr = rockGeo.attributes.position;
for (let i = 0; i < attr.count; i++) {
  const p = new V().fromBufferAttribute(attr, i);
  p.multiplyScalar(
    0.94 + 0.19 * Math.sin(5 * p.x + 6 * p.z) * Math.cos(7 * p.y),
  );
  attr.setXYZ(i, ...p.toArray());
}
const rocks = new T.InstancedMesh(
  rockGeo,
  new T.MeshStandardMaterial({ color: 0x55515a, flatShading: true }),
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
  sector = 0,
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
  const drone = new T.Group();
  drone.add(mesh(new T.OctahedronGeometry(5), 0x56647a));
  for (const s of [-1, 1]) {
    const wing = mesh(new T.BoxGeometry(3, 10, 7), 0x303746);
    wing.position.x = 5 * s;
    wing.rotation.z = s * 0.45;
    drone.add(wing);
    const strip = mesh(new T.BoxGeometry(2, 7, 7.1), 0xff3521, true);
    strip.position.copy(wing.position);
    strip.rotation.copy(wing.rotation);
    drone.add(strip);
  }
  drone.position
    .set(random(420), random(190), -350 - Math.random() * 340)
    .applyQuaternion(rot)
    .add(pos);
  drone.userData = { phase: random(7), fire: 2 + Math.random() * 4 };
  enemies.push(drone);
  field.add(drone);
}
function enterSector() {
  for (const o of [...enemies, ...shots, ...sparks]) field.remove(o);
  enemies = [];
  shots = [];
  sparks = [];
  pos.set(0, 0, 0);
  rot.identity();
  timer = 3;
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
  dirty = true;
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
      ? "Orbital flight simulator"
      : names[sector] + " / " + kills + (kills === 1 ? " kill" : " kills");
  $("launch").querySelector("span").textContent =
    state === "paused"
      ? "Resume flight"
      : state === "over"
        ? "Retry flight"
        : "Launch flight";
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
    warp = 2;
    audio.jump();
  }
}
$("launch").onclick = start;
$("home").onclick = () => {
  sector = 0;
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
  if (state === "playing" && e.pointerType === "mouse")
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
function update(dt) {
  if (warp) {
    const prev = warp;
    warp = Math.max(0, warp - dt);
    if (prev > 1 && warp <= 1) {
      sector = (sector + 1) % 3;
      enterSector();
      hull = 100;
    }
    return;
  }
  elapsed += dt;
  timer -= dt;
  cool -= dt;
  damage -= dt;
  const x = held("ArrowRight") - held("ArrowLeft") || aim.x,
    y = held("ArrowDown") - held("ArrowUp") || aim.y;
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
    e.position.addScaledVector(
      delta.normalize(),
      dt * (distance > 170 ? 22 : -35),
    );
    e.position.x += dt * 13 * Math.sin(elapsed + data.phase);
    e.position.y += dt * 9 * Math.cos(elapsed + data.phase);
    if (distance > 1100) e.position.copy(pos).addScaledVector(forward(), 600);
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
    if (obstacles.some((s) => near(s.center) < s.radius - 2)) {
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
  ctx.font = "bold 13px monospace";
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
  if (timer > 0 || warp)
    ctx.fillText(
      warp
        ? "JUMP IN PROGRESS"
        : names[sector].toUpperCase() + "  /  INTERCEPT DRONES",
      0,
      -cy * 0.57,
    );
  if (warp) {
    ctx.save();
    const k = Math.sin((warp * Math.PI) / 2);
    for (let i = 0; i < 150; i++) {
      ctx.rotate(2.4);
      ctx.fillRect(
        80 + ((i * 199 + elapsed + 1000 * (2 - warp)) % w),
        -1,
        300 * k,
        1.5,
      );
    }
    ctx.fillStyle = "rgba(208,244,255," + Math.pow(k, 18) + ")";
    ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.restore();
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
  field.visible = !menu;
  ship.visible = menu || !cockpit;
  skybox.material.uniforms.offset.value = menu
    ? mobile
      ? 0.24
      : -0.09
    : -0.45;
  if (menu) {
    camera.position.set(0, 0, 0);
    camera.quaternion.identity();
    model.rotation.z = 0;
    ship.rotation.set(0.29, -0.98, -0.38, "YXZ");
    const z = mobile ? (14 * h) / w : Math.max(14, (27 * h) / w);
    ship.position.set(
      mobile ? 0 : (z * 0.215 * w) / h,
      mobile ? z * 0.165 : 0.1,
      -z,
    );
  } else {
    if (state === "playing") update(dt);
    const z = cockpit ? 0 : mobile ? (28 * h) / w : 32;
    camera.position
      .set(0, z * 0.244, z)
      .applyQuaternion(rot)
      .add(pos);
    camera.quaternion.copy(rot);
    ship.position.copy(pos);
    ship.quaternion.copy(rot);
  }
  camera.fov = menu
    ? 55
    : 55 +
      12 * Math.max(0, (speed - 120) / 145) +
      18 * Math.sin((warp * Math.PI) / 2);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (state === "playing") {
    if (cockpit) {
      const inverse = rot.clone().invert();
      drawCockpit(
        ctx,
        w,
        h,
        speed,
        hull,
        kills,
        enemies.map((e) =>
          e.position.clone().sub(pos).applyQuaternion(inverse),
        ),
        names[sector],
        model.rotation.z,
      );
    }
    hud();
  }
  if (!menu || dirty) renderer.render(scene, camera);
  dirty = false;

  requestAnimationFrame(frame);
}
frame(0);
