import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hullMaterial } from "./hull.js";

const canvas = document.createElement("canvas");
canvas.width = canvas.height = 128;
const pen = canvas.getContext("2d"),
  grad = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [r, a] of [
  [0, 1],
  [0.09, 0.86],
  [0.23, 0.38],
  [0.5, 0.09],
  [1, 0],
])
  grad.addColorStop(r, "rgba(255,255,255," + a + ")");
pen.fillStyle = grad;
pen.fillRect(0, 0, 128, 128);
const glow = new T.CanvasTexture(canvas);
export function flare(color, size, aspect = 1) {
  const f = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  f.scale.set(size, size * aspect, 1);
  return f;
}

// Local +Z points at the target. Bake armor and luminous inserts separately.
export function interceptor() {
  const group = new T.Group(),
    armor = [],
    lamps = [];
  function part(g, c, x, y, z, lit = false) {
    g = g.index ? g.toNonIndexed() : g;
    g.translate(x, y, z);
    const rgb = new T.Color(c),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(rgb.r, rgb.g, rgb.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    (lit ? lamps : armor).push(g);
  }
  const dark = 0x303944,
    steel = 0x99a5af,
    enamel = 0xb83721;
  function pod(x, y, z, r, end, len, c, lit = false) {
    part(
      new T.CylinderGeometry(end, r, len, 12).rotateX(Math.PI / 2),
      c,
      x,
      y,
      z,
      lit,
    );
  }
  pod(0, 0, -1, 1.45, 2.12, 6, dark);
  pod(0, 0, 4, 2.13, 0.38, 4, steel);
  pod(0, 0, 3.65, 1.64, 1.47, 0.31, enamel);
  part(
    new T.SphereGeometry(1, 16, 10).scale(1.26, 1.06, 2.3),
    0x16212a,
    0,
    1.21,
    1.53,
  );
  for (const s of [-1, 1]) {
    // Swept gull wings with an armored leading edge and a split vertical rudder
    function foil(points, thick, y, bank, c) {
      const shape = new T.Shape(
        points.map(([x, z]) => new T.Vector2(s * x, z)),
      );
      const g = new T.ExtrudeGeometry(shape, {
        depth: thick,
        bevelThickness: 0.055,
        bevelSize: 0.055,
        bevelSegments: 1,
      });
      part(
        g
          .rotateX(Math.PI / 2)
          .translate(-s, 0, 0)
          .rotateZ(bank * s),
        c,
        s,
        y,
        0,
      );
    }
    foil(
      [
        [1, 3],
        [4.8, 1.6],
        [11, -5.4],
        [10.6, -6],
        [4, -3],
        [1, -3],
      ],
      0.62,
      0.32,
      0.19,
      dark,
    );
    foil(
      [
        [1.25, 2.9],
        [4.7, 1.5],
        [10.7, -5.25],
        [4, -0.85],
        [1.25, 0.4],
      ],
      0.18,
      0.59,
      0.19,
      steel,
    );
    foil(
      [
        [5.6, 0.32],
        [6.26, -0.46],
        [6.26, -2.23],
        [5.6, -1.82],
      ],
      0.25,
      0.74,
      0.19,
      enamel,
    );
    foil(
      [
        [1, 0.7],
        [4.55, -4.8],
        [4.6, -6],
        [1, -3.8],
      ],
      0.28,
      0.65,
      1.13,
      steel,
    );
    foil(
      [
        [1, 0.2],
        [3.15, -4],
        [2.8, -4.7],
        [1, -2],
      ],
      0.24,
      -0.6,
      -1.06,
      dark,
    );
    const x = s * 3.58;
    pod(x, 0.42, -1, 1.34, 1.08, 7, steel);
    pod(x, 0.42, 2.26, 1.15, 1, 0.83, enamel);
    pod(x, 0.42, 2.74, 0.95, 0.86, 0.25, dark);
    for (let i = 0; i < 9; i++)
      pod(
        x,
        0.42,
        2.9 + i * 0.08,
        0.79 - i * 0.064,
        0.74 - i * 0.064,
        0.09,
        i % 2 ? steel : dark,
      );
    pod(x, 0.42, 4.14, 0.29, 0.21, 1.48, dark);
    pod(x, 0.42, 4.84, 0.22, 0.2, 0.22, 0xff5522, true);
    for (let i = 0; i < 7; i++)
      pod(
        x,
        0.42,
        -4.55 - i * 0.22,
        1.35 - i * 0.06,
        1.28 - i * 0.06,
        0.21,
        i % 2 ? dark : steel,
      );
    pod(x, 0.42, -6, 0.86, 0.86, 0.35, 0xff4411, true);
    for (let i = 0; i < 6; i++)
      part(new T.BoxGeometry(1.1, 0.13, 0.21), dark, x, 1.59, -1.95 + i * 0.43);
    part(
      new T.BoxGeometry(1.45, 0.19, 0.18).rotateY(0.56 * s),
      0xff3812,
      s * 0.84,
      0.63,
      4.57,
      true,
    );
    for (const [px, py, pz, size] of [
      [x, 0.42, -6.2, 8],
      [x, 0.42, 5, 4],
      [s * 0.84, 0.63, 4.82, 5],
    ]) {
      const f = flare(0xff4116, size, 0.62);
      f.position.set(px, py, pz);
      group.add(f);
    }
  }
  const g = mergeGeometries(armor);
  group.add(
    new T.Mesh(g, hullMaterial(g, 3)),
    new T.Mesh(
      mergeGeometries(lamps),
      new T.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  return group;
}

export function projectile(hostile) {
  const group = new T.Group(),
    color = hostile ? 0xff3914 : 0x29dfff;
  const length = hostile ? 10 : 22;
  for (const [radius, tint, opacity] of [
    [0.21, 0xffffff, 1],
    [0.43, color, 0.65],
    [0.88, color, 0.19],
    [1.55, color, 0.06],
  ]) {
    const ray = new T.Mesh(
      new T.CylinderGeometry(radius, radius * 0.26, length, 8).rotateX(
        Math.PI / 2,
      ),
      new T.MeshBasicMaterial({
        color: tint,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(ray);
  }
  group.add(flare(color, 6));
  return group;
}
