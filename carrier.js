import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hullMaterial } from "./hull.js";

// Meridian class. Bake the plating and running lights into two draw calls.
export function carrier() {
  const group = new T.Group(),
    hull = [],
    lights = [],
    bounds = [];
  const steel = 0x768899,
    dark = 0x283342,
    bone = 0xc6cbd0,
    rust = 0xef6127,
    ice = 0x87ecff;
  function add(geo, color, x, y, z, lit = false) {
    geo = geo.toNonIndexed().translate(x, y, z);
    const c = new T.Color(color),
      rgb = [];
    for (let i = 0; i < geo.attributes.position.count; i++)
      rgb.push(c.r, c.g, c.b);
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    (lit ? lights : hull).push(geo);
  }
  const box = (x, y, z, w, h, d, c, lit) =>
    add(new T.BoxGeometry(w, h, d), c, x, y, z, lit);
  function windows(x, y, z, count) {
    for (let i = 0; i < count; i++)
      if (i % 7 !== 4)
        box(x + i * 10, y, z, 6, 2, 2, i % 5 ? ice : 0xffbf71, true);
  }
  box(0, 0, 0, 1280, 94, 120, dark);
  for (let i = 0; i < 16; i++) {
    const x = -600 + i * 80,
      r = i < 5 ? 104 : i > 12 ? 62 : 79;
    bounds.push(new T.Sphere(new T.Vector3(x, 0, 0), r));
    box(x, 0, 0, 74, r * 1.44, r * 1.82, steel);
    for (const s of [-1, 1]) {
      box(x, 0, s * r * 0.94, 76, 46, 14, dark);
      windows(x - 33, 6, s * (r * 0.94 + 8), 7);
      for (const t of [-1, 1]) {
        box(
          x,
          t * r * 0.44,
          s * r * 0.85,
          78,
          r * 0.43,
          r * 0.42,
          i === 4 || i === 13 ? rust : bone,
        );
        box(x - 11, t * r * 0.47, s * r * 1.065, 39, 9, 4, steel);
      }
      box(
        x,
        -8,
        s * (r * 0.94 + 8),
        57,
        2,
        3,
        i % 4 ? 0x459aba : 0xff812a,
        true,
      );
    }
    for (let j = 0; j < 4; j++)
      box(x - 30 + j * 19, r * 0.73, 0, 14, 8 + ((i * j) % 5) * 3, 98, dark);
  }
  for (const s of [-1, 1]) {
    box(-417, 0, s * 130, 424, 92, 83, steel);
    box(-437, 0, s * 173, 365, 52, 6, dark);
    for (let i = 0; i < 5; i++) {
      const x = -581 + i * 70;
      box(x, 0, s * 177, 58, 35, 4, 0x121921);
      box(x, 16, s * 180, 56, 3, 2, ice, true);
      box(x, -17, s * 180, 56, 2, 2, rust, true);
      bounds.push(new T.Sphere(new T.Vector3(x, 0, s * 125), 61));
    }
    for (const z of [48, 131]) {
      for (const [x, r, len, c, lit] of [
        [-650, 44, 69, dark, false],
        [-682, 40, 13, steel, false],
        [-690, 34, 5, 0x219dff, true],
        [-694, 24, 4, 0xe3ffff, true],
      ]) {
        add(
          new T.CylinderGeometry(r, r, len, 16).rotateZ(Math.PI / 2),
          c,
          x,
          0,
          s * z,
          lit,
        );
      }
    }
  }
  box(-324, 103, 0, 113, 83, 78, steel);
  box(-306, 150, 0, 176, 23, 106, dark);
  box(-305, 164, 0, 182, 9, 112, bone);
  bounds.push(new T.Sphere(new T.Vector3(-324, 118, 0), 70));
  for (const s of [-1, 1]) windows(-384, 153, 53 * s, 17);
  for (let i = 0; i < 6; i++)
    box(-370 + i * 15, 175, 0, 3, 35 + (i % 3) * 24, 3, steel);
  const geo = mergeGeometries(hull);
  group.add(
    new T.Mesh(geo, hullMaterial(geo, 145)),
    new T.Mesh(
      mergeGeometries(lights),
      new T.MeshBasicMaterial({ vertexColors: true }),
    ),
  );
  group.rotation.set(0.1, 0.49, -0.13);
  group.position.set(-215, 341, -1630);
  group.updateMatrix();
  group.userData.bounds = bounds.map((s) => s.applyMatrix4(group.matrix));
  return group;
}
