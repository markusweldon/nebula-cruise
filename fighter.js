import { hullMaterial } from "./hull.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function fighter() {
  const group = new T.Group(),
    parts = [];
  const white = 0xabb6be,
    gray = 0x546072,
    black = 0x202834,
    orange = 0xff5722;
  function part(g, color, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
    g.rotateZ(rz).rotateX(rx).translate(x, y, z);
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    const c = new T.Color(color),
      rgb = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      rgb.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    parts.push(g);
  }
  const box = (c, x, y, z, w, h, d, rz) =>
    part(new T.BoxGeometry(w, h, d), c, x, y, z, 0, rz);
  function tube(c, x, y, z, r, l, r2 = r) {
    part(new T.CylinderGeometry(r, r2, l, 16), c, x, y, z, Math.PI / 2);
  }
  function loft(c, rings) {
    const v = [];
    let last;
    for (const [z, w, h, y, x = 0] of rings) {
      let row = [
        [1, 0.42],
        [0.62, 1],
        [-0.62, 1],
        [-1, 0.42],
        [-1, -0.42],
        [-0.62, -1],
        [0.62, -1],
        [1, -0.42],
      ].map(([a, b]) => [x + a * w, y + b * h, z]);
      if (last)
        row.forEach((p, i) => {
          const j = (i + 1) % 8;
          v.push(...last[i], ...last[j], ...p, ...p, ...last[j], ...row[j]);
        });
      last = row;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    if (c === null) {
      const glass = new T.ShaderMaterial({
        vertexShader: `varying vec3 n,v;
        void main(){n=normalMatrix*normal;v=-(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(-v,1.);}`,
        fragmentShader: `varying vec3 n,v;
        void main(){
        vec3 r=reflect(-normalize(v),normalize(n));
        float edge=pow(1.-abs(dot(normalize(n),normalize(v))),3.);
        vec3 tint=mix(vec3(.012,.055,.085),vec3(.25,.62,.84),edge);
        gl_FragColor=vec4(tint+vec3(.68,.8,1.)*pow(max(0.,1.-abs(r.y-.2)),18.),1.);}`,
        side: T.DoubleSide,
      });
      group.add(new T.Mesh(g, glass));
    } else part(g, c);
  }
  loft(white, [
    [-6, 0.04, 0.03, -0.12],
    [-4, 0.46, 0.26, -0.08],
    [-1, 0.86, 0.51, 0],
    [1, 1, 0.56, 0],
    [3, 0.7, 0.34, 0],
    [3.01, 0, 0, 0],
  ]);
  loft(null, [
    [-3.4, 0.12, 0.03, 0.22],
    [-1.6, 0.59, 0.61, 0.48],
    [-0.78, 0.58, 0.58, 0.5],
    [0.35, 0.42, 0.1, 0.46],
  ]);
  loft(gray, [
    [-1, 0.05, 0.06, 0.83],
    [-0.52, 0.5, 0.34, 0.55],
    [1, 0.52, 0.2, 0.5],
    [2.6, 0.32, 0.11, 0.39],
  ]);
  for (let i = 0; i < 10; i++)
    box(black, 0, 0.69 - i * 0.017, 0.7 + i * 0.16, 0.63, 0.055, 0.09);
  for (const s of [-1, 1]) {
    const wing = (x, y, z, w, d, h, c) => {
      let shape = new T.Shape();
      shape.moveTo(x, z);
      shape.lineTo(x + w, z + d);
      shape.lineTo(x + w, z + d + h * 0.29);
      shape.lineTo(x, z + h);
      shape.closePath();
      const g = new T.ExtrudeGeometry(shape, {
        depth: 0.14,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 1,
      });
      g.rotateX(Math.PI / 2);
      if (s < 0) g.rotateY(Math.PI).scale(1, 1, -1);
      part(g, c, 0, y, 0);
    };
    wing(0.55, 0, -2.55, 5.7, 4.1, 5.1, gray);
    wing(0.8, 0.065, -2.1, 5.2, 3.8, 4.26, white);
    wing(1.3, 0.13, -1.35, 3.1, 2.35, 3.14, gray);
    wing(1.42, 0.17, -1.04, 2.35, 1.8, 2.62, white);
    for (let i = 0; i < 3; i++)
      box(
        i === 0 ? orange : black,
        s * (4.86 + i * 0.48),
        0.09,
        1.82 + i * 0.22,
        i === 0 ? 0.57 : 0.12,
        0.05,
        1.68 - i * 0.19,
      );
    const x = s * 1.48;
    tube(black, x, 0, 1, 0.66, 4, 0.56);
    for (let i = 0; i < 12; i++)
      tube(i % 2 ? gray : black, x, 0, 2 + i * 0.1, 0.67, 0.08);
    tube(white, x, 0, 0.26, 0.73, 2.75, 0.64);
    tube(orange, x, 0, 1.32, 0.74, 0.33);
    tube(gray, x, 0, -1.55, 0.64, 0.83, 0.46);
    tube(black, x, 0, 3.1, 0.62, 0.35, 0.7);
    tube(gray, x, 0, 3.34, 0.58, 0.16);
    for (let j = 0; j < 14; j++) {
      let a = (j * Math.PI) / 7;
      box(
        black,
        x + 0.66 * Math.cos(a),
        0.66 * Math.sin(a),
        2.4,
        0.08,
        0.14,
        1.55,
        a,
      );
    }
    for (let j = 0; j < 6; j++)
      box(black, x, 0.724, 0.22 + j * 0.14, 0.39, 0.026, 0.077);
    // Split swept stabilizers, forward sensor lances and armored outboard drives.
    for (const t of [-1, 1]) {
      const fin = new T.Shape();
      fin.moveTo(-0.76, 0);
      fin.lineTo(2.09, 0);
      fin.lineTo(3.95, 1.74);
      fin.lineTo(3.12, 1.84);
      fin.closePath();
      const g = new T.ExtrudeGeometry(fin, {
        depth: 0.1,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 1,
      });
      g.rotateY(-Math.PI / 2).rotateX(t < 0 ? Math.PI : 0);
      if (t < 0) g.rotateY(Math.PI);
      else g.scale(1, 1.32, 1);
      part(g, t > 0 ? gray : black, 2.27 * s, 0, 0, 0, -s * t * 0.65);
    }
    const m = 5.65 * s;
    loft(gray, [
      [-4, 0.04, 0.08, -0.15, m],
      [-1.2, 0.3, 0.27, -0.06, m],
      [1, 0.46, 0.42, 0, m],
      [2.9, 0.39, 0.36, 0.08, m],
      [3, 0.01, 0.01, 0.08, m],
    ]);
    tube(black, m, 0.08, 3.04, 0.345, 0.48);
    tube(white, m, 0.08, 2.58, 0.405, 0.67);
    tube(orange, m, 0.08, 2.17, 0.417, 0.14);
    tube(black, m, -0.14, -4.12, 0.088, 3.14);
    tube(gray, m, -0.14, -5.82, 0.045, 1.36);
    for (let j = 0; j < 6; j++)
      tube(gray, m, 0.08, 2.99 + j * 0.06, 0.36, 0.025);
    const core = new T.Mesh(
      new T.CircleGeometry(0.26, 24),
      new T.MeshBasicMaterial({ color: 0x8afaff }),
    );
    core.position.set(m, 0.08, 3.3);
    group.add(core);
    for (let j = 0; j < 4; j++)
      tube(
        black,
        s * (3.05 + j * 0.16),
        0.23,
        0.66 + j * 0.12,
        0.068,
        1.66 - j * 0.12,
      );
    for (let j = 0; j < 7; j++)
      box(gray, s * 2.9, 0.16, 1.1 + j * 0.14, 0.58, 0.05, 0.075);
    box(black, s * 0.7, 0.2, 1.8, 0.26, 0.33, 2.1);
    for (let i = 0; i < 2; i++) {
      const disc = new T.Mesh(
        new T.CircleGeometry(i ? 0.354 : 0.49, 32),
        new T.MeshBasicMaterial({ color: i ? 0xebffff : 0x009aff }),
      );
      disc.position.set(x, 0, 3.43 + i * 0.01);
      group.add(disc);
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d"),
      gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    ["white", "#47cfff", "#157aff88", "#125bff33", "transparent"].forEach(
      (c, i) => gradient.addColorStop([0, 0.13, 0.29, 0.49, 1][i], c),
    );
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const mat = new T.SpriteMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const auxiliary = new T.Sprite(mat);
    auxiliary.position.set(m, 0.08, 3.43);
    auxiliary.scale.setScalar(1.9);
    group.add(auxiliary);
    for (let i = 0; i < 14; i++) {
      let flare = new T.Sprite(mat);
      flare.position.set(x, 0, 3.55 + i * 0.19);
      flare.scale.setScalar(i ? 1.75 - i * 0.075 : 4);
      flare.material = i ? mat.clone() : mat;
      flare.material.opacity = i ? 0.52 * (1 - i / 14) : 1;
      group.add(flare);
    }
  }
  const geo = mergeGeometries(parts);
  group.add(new T.Mesh(geo, hullMaterial(geo, 3.2)));
  return group;
}
