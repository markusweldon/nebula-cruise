import { hullMaterial } from "./hull.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function fighter(type = "Kestrel") {
  const vesper = type === "Vesper",
    manta = type === "Manta",
    comet = type === "Comet";

  const group = new T.Group(),
    parts = [];
  const white = vesper
      ? 0x435473
      : manta
        ? 0xe7eeee
        : comet
          ? 0xc62431
          : 0x627185,
    gray = 0x323947,
    black = 0x202834,
    orange = vesper ? 0xffc973 : manta ? 0x00d3c8 : comet ? 0xffcf7e : 0xff772c;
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
  const hardware = [];
  function alloy(g, c, x, y, z, rx = 0, rz = 0) {
    part(g, c, x, y, z, rx, rz);
    hardware.push(parts.pop());
  }
  const box = (c, x, y, z, w, h, d, rz) =>
    part(new T.BoxGeometry(w, h, d), c, x, y, z, 0, rz);
  function tube(c, x, y, z, r, l, r2 = r) {
    const add = c === black || c === gray ? alloy : part;
    add(new T.CylinderGeometry(r, r2, l, 32), c, x, y, z, Math.PI / 2);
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
    [vesper ? -4.85 : manta ? -5.5 : comet ? -10.3 : -8.6, 0.04, 0.03, -0.12],
    [-4.6, 0.46, 0.26, -0.08],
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
    if (vesper) {
      // A reverse-swept crescent built from individually tapered spars.
      const gold = 0xe4a250,
        pearl = 0xd7dee7;
      for (const [w, y, c] of [
        [1, 0, gray],
        [0.94, 0.19, white],
        [0.83, 0.36, pearl],
      ]) {
        loft(c, [
          [-7.65, 0.024, 0.018, y + 0.76, s * 7.65],
          [-5.1, 0.49 * w, 0.19 * w, y + 0.49, s * 7.85],
          [-2.7, 1.18 * w, 0.35 * w, y + 0.26, s * 7.34],
          [0.15, 2.38 * w, 0.48 * w, y, s * 5.78],
          [1.62, 2.59 * w, 0.41 * w, y - 0.075, s * 4.34],
          [2.73, 1.82 * w, 0.31 * w, y - 0.09, s * 3.38],
          [3.71, 0.05, 0.03, y - 0.08, s * 2.42],
        ]);
      }
      loft(gold, [
        [-7.71, 0.012, 0.01, 1.12, s * 7.65],
        [-5.1, 0.17, 0.05, 1.05, s * 7.85],
        [-2.7, 0.25, 0.042, 0.97, s * 7.42],
        [0.15, 0.44, 0.02, 0.855, s * 6.43],
        [2.74, 0.026, 0.01, 0.48, s * 4.67],
      ]);
      // Ribbed wing roots, dorsal glass and split vertical stabilizers.
      loft(white, [
        [-4, 0.03, 0.02, 0.12, s * 0.68],
        [-1.24, 1.4, 0.54, 0.1, s * 1.79],
        [1.22, 2.3, 0.52, 0.16, s * 2.52],
        [2.12, 1.59, 0.27, 0.09, s * 2.98],
        [2.23, 0, 0, 0, s * 2.98],
      ]);
      loft(null, [
        [-3.46, 0.02, 0.02, 0.33, s * 0.78],
        [-0.6, 0.37, 0.28, 0.57, s * 1.09],
        [0.48, 0.02, 0.02, 0.61, s * 1.3],
      ]);
      for (let j = 0; j < 12; j++) {
        const a = j * 0.11;
        box(
          gray,
          s * (4.64 - a),
          0.73,
          0.46 + a,
          0.063,
          0.095,
          1.14,
          -s * 0.14,
        );
      }
      for (const v of [-1, 1]) {
        loft(v > 0 ? gray : white, [
          [-1, 0.06, 0.02, 0.31 * v, s * 2.32],
          [0.5, 0.17, 0.41, 0.63 * v, s * 2.37],
          [2.8, 0.115, 0.66, 1.64 * v, s * 2.73],
          [4.14, 0.015, 0.03, 2.49 * v, s * 3.01],
        ]);
        loft(gold, [
          [0.9, 0.09, 0.02, v * 1.27, s * 2.46],
          [2.8, 0.12, 0.045, v * 2.28, s * 2.74],
          [4.2, 0.013, 0.01, v * 2.53, s * 3.01],
        ]);
      }
      for (let j = 0; j < 13; j++) {
        const t = j / 13;
        const node = new T.Mesh(
          new T.BoxGeometry(0.28, 0.07, 0.13),
          new T.MeshBasicMaterial({ color: 0x74eeff }),
        );
        node.position.set(
          s * (3.12 + t * 3.63),
          0.025,
          3.5 - 1.86 * t - 0.95 * t * t,
        );
        node.rotation.y = s * (0.51 + t * 0.33);
        group.add(node);
      }
    } else {
      wing(0.55, 0, -2.55, 5.25, 3.68, 5.1, gray);
      wing(0.8, 0.065, -2.1, 5.2, 3.8, 4.26, white);
      wing(1.3, 0.13, -1.35, 3.1, 2.35, 3.14, gray);
      wing(1.42, 0.17, -1.04, 2.35, 1.8, 2.62, white);
      // Paint follows the taper of the main wing.
      for (const [start, end] of [
        [0.56, 0.69],
        [0.715, 0.75],
      ]) {
        const edge = (f) => 1 - 0.71 * f;
        const w = 5.2 * (end - start);
        const h = 4.26 * edge(start);
        const patch = new T.Shape();
        patch.moveTo(0, 0);
        patch.lineTo(w, 3.8 * (end - start));
        patch.lineTo(w, 3.8 * (end - start) + 4.26 * edge(end));
        patch.lineTo(0, h);
        patch.closePath();
        const paint = new T.ShapeGeometry(patch).rotateX(Math.PI / 2);
        part(
          paint.scale(s, 1, 1),
          orange,
          s * (0.8 + start * 5.2),
          0.116,
          -2.1 + start * 3.8,
        );
      }
      for (let i = 0; i < 6; i++) {
        const a = 2.38 + i * 0.48;
        box(black, s * a, -0.02, 2.62 + i * 0.038, 0.455, 0.16, 0.28);
        box(gray, s * a, 0.07, 2.62 + i * 0.038, 0.422, 0.034, 0.22);
      }
    }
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
    // Recessed turbine, concentric heat shielding and individual nozzle petals.
    for (let j = 0; j < 28; j++) {
      const a = (j * Math.PI) / 14,
        radius = 0.642;
      alloy(
        new T.BoxGeometry(0.08, 0.115, 0.69),
        j % 3 ? 0x544f4a : 0x878582,
        x + radius * Math.cos(a),
        radius * Math.sin(a),
        3.32,
        0,
        a,
      );
      if (j % 2 === 0) {
        tube(
          0x776451,
          x + 0.73 * Math.cos(a),
          0.73 * Math.sin(a),
          2.15,
          0.038,
          1.38,
        );
      }
    }
    for (let j = 0; j < 8; j++) {
      const torus = new T.TorusGeometry(0.675, 0.022, 6, 40);
      alloy(torus, j % 2 ? 0x28292b : 0x797a78, x, 0, 2.08 + j * 0.112);
    }
    tube(black, x, 0, 3.55, 0.593, 0.4);
    alloy(new T.TorusGeometry(0.55, 0.038, 8, 48), 0x83848a, x, 0, 3.75);
    for (let i = 0; i < 5; i++) {
      const z = 0.32 + i * 0.45;
      alloy(
        new T.BoxGeometry(0.19, 0.14, 0.4),
        0x484445,
        s * 2.28,
        0.29,
        z,
        0,
        -s * 0.38,
      );
      tube(black, s * 2.11, 0.4, z, 0.053, 0.45);
      box(black, s * 0.56, 0.62, z, 0.21, 0.15, 0.32);
    }
    if (manta) {
      // Broad, bent wings with swept leading edges and split trailing tips.
      function sail(points, c, depth) {
        const shape = new T.Shape(
          points.map(([x, z]) => new T.Vector2(x * s, z)),
        );
        const skin = new T.ExtrudeGeometry(shape, {
          depth,
          bevelSize: 0.035,
          bevelThickness: 0.028,
          bevelSegments: 1,
        });
        part(skin.rotateX(Math.PI / 2), c, 0, 0.27, 0, 0, 0.09 * s);
      }
      sail(
        [
          [0.7, -4.1],
          [3.6, -2.9],
          [8.9, 1.4],
          [9.8, 3.8],
          [6.3, 2.4],
          [2.2, 1.7],
        ],
        white,
        0.49,
      );
      sail(
        [
          [0.8, -4.13],
          [3.62, -2.93],
          [8.96, 1.4],
          [8.4, 1.29],
          [3.32, -2.47],
        ],
        orange,
        0.52,
      );
      sail(
        [
          [6.35, 1.42],
          [8.52, 2],
          [9.42, 3.47],
          [6.38, 2.2],
        ],
        gray,
        0.51,
      );
      loft(white, [
        [-4.45, 0.01, 0.01, 0, s * 0.62],
        [-2.9, 0.75, 0.48, 0.12, s * 1.29],
        [0.44, 1.1, 0.73, 0.1, s * 1.54],
        [1.9, 0.77, 0.69, 0.1, s * 1.52],
      ]);
      for (let j = 0; j < 6; j++)
        box(
          black,
          s * 1.55,
          0.79 - j * 0.026,
          0.24 - j * 0.29,
          0.79,
          0.072,
          0.13,
        );
    } else if (comet) {
      // Long racing nacelles, staggered canards and twin upright rudders.
      loft(white, [
        [-8.2, 0.01, 0.01, -0.2, s * 2.98],
        [-4.4, 0.31, 0.28, -0.06, s * 3.03],
        [-1, 0.51, 0.5, 0, s * 3.16],
        [2.48, 0.36, 0.31, 0, s * 3.16],
        [3.7, 0.01, 0.01, 0, s * 3.14],
      ]);
      wing(0.49, 0.01, -5.3, 2.64, 1.5, 2.2, white);
      wing(0.68, 0.06, -5.29, 2.38, 1.38, 0.43, orange);
      for (const [top, tint] of [
        [3.05, white],
        [3.15, orange],
      ]) {
        const fin = new T.Shape([
          new T.Vector2(-2, 0),
          new T.Vector2(2.5, 0),
          new T.Vector2(4.3, top),
          new T.Vector2(3.52, top),
        ]);
        const g = new T.ExtrudeGeometry(fin, {
          depth: tint === white ? 0.13 : 0.08,
          bevelEnabled: false,
        });
        part(
          g
            .rotateY(-Math.PI / 2)
            .translate(tint === white ? 0.065 : 0.04, 0, 0),
          tint,
          s * 3.12,
          0,
          0,
          0,
          -s * 0.12,
        );
      }
      for (let j = 0; j < 9; j++)
        tube(j % 2 ? gray : orange, s * 3.15, 0, 1.26 + j * 0.14, 0.45, 0.11);
    } else if (!vesper) {
      // Kestrel's split prow runs into two canted, copper-tipped stabilizers.
      const copper = 0xff8d38;
      loft(white, [
        [-7.7, 0.018, 0.02, -0.28, s * 1.08],
        [-4.2, 0.38, 0.31, -0.14, s * 1.24],
        [-1.55, 0.68, 0.47, -0.14, s * 1.45],
        [0.6, 0.71, 0.48, -0.12, s * 1.55],
      ]);
      loft(copper, [
        [-7.55, 0.026, 0.02, -0.26, s * 1.08],
        [-4.2, 0.095, 0.03, 0.17, s * 1.24],
        [-2.25, 0.12, 0.023, 0.31, s * 1.36],
      ]);
      function blade(points, tint, offset = 0) {
        const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)));
        const fin = new T.ExtrudeGeometry(shape, {
          depth: 0.082,
          bevelThickness: 0.014,
          bevelSize: 0.012,
          bevelSegments: 1,
        });
        part(
          fin.rotateY(-Math.PI / 2).translate(0.041 + offset, 0, 0),
          tint,
          s * 2.38,
          0.14,
          0,
          0,
          -s * 0.55,
        );
      }
      blade(
        [
          [-1.7, 0],
          [1.4, 0],
          [4.35, 2.9],
          [3.22, 2.9],
        ],
        gray,
      );
      blade(
        [
          [-1.48, 0.06],
          [3.17, 2.72],
          [3.94, 2.72],
          [1.13, 0.08],
        ],
        white,
        s * 0.04,
      );
      blade(
        [
          [2.19, 2.32],
          [3.22, 2.9],
          [4.35, 2.9],
          [3.76, 2.32],
        ],
        copper,
        s * 0.07,
      );
      blade(
        [
          [1.57, 1.97],
          [1.82, 2.11],
          [3.51, 2.11],
          [3.37, 1.97],
        ],
        orange,
        s * 0.07,
      );
      blade(
        [
          [2.19, 2.32],
          [3.22, 2.9],
          [4.35, 2.9],
          [3.76, 2.32],
        ],
        copper,
        -s * 0.07,
      );
      // Layered ventral winglets and recessed ion strips.
      for (const [height, span, tint] of [
        [-0.16, 7.18, gray],
        [-0.12, 6.96, white],
        [-0.08, 6.7, copper],
      ]) {
        const tip = span - 5;
        loft(tint, [
          [-0.45, 0.01, 0.01, height, s * 4.55],
          [1.4, tip * 0.48, 0.075, height - 0.4, s * 5.34],
          [3.75, 0.35, 0.05, height - 1.07, s * (span - 0.36)],
          [4.85, 0.005, 0.005, height - 1.28, s * span],
        ]);
      }
    }
    for (const [a, b, z, len] of [
      [2.43, 0.39, 2.07, 0.77],
      [3.69, 0.25, 2.3, 1.4],
      [1.0, 0.58, 1.5, 0.78],
    ]) {
      const strip = new T.Mesh(
        new T.BoxGeometry(len, 0.054, 0.085),
        new T.MeshBasicMaterial({ color: comet ? 0xffac49 : 0x7afaff }),
      );
      strip.position.set(s * a, b, z);
      strip.rotation.y = -s * 0.15;
      group.add(strip);
    }
    // Layered nacelle collars and heat louvers catch the light in chase view.
    for (let j = 0; j < 4; j++) {
      tube(j === 0 ? orange : black, x, 0, -0.93 + j * 0.11, 0.736, 0.058);
      tube(
        j === 3 ? orange : gray,
        5.65 * s,
        0.08,
        2.36 + j * 0.12,
        0.415,
        0.052,
      );
    }
    if (manta) {
      loft(gray, [
        [-2.8, 0.02, 0.01, 0.51, s * 3.5],
        [0.1, 0.52, 0.22, 0.67, s * 4.4],
        [2.21, 0.49, 0.21, 0.69, s * 4.74],
        [3.96, 0.03, 0.01, 0.93, s * 5.02],
      ]);
      for (let j = 0; j < 7; j++)
        box(
          black,
          s * (4.43 + j * 0.047),
          0.886,
          0.37 + j * 0.21,
          0.55,
          0.051,
          0.082,
        );
    }
    if (comet) {
      wing(0.75, -0.29, -3.12, 5.14, 4.69, 4.23, white);
      loft(orange, [
        [-8, 0.01, 0.02, -0.15, s * 2.98],
        [-4.4, 0.08, 0.02, 0.23, s * 3.03],
        [-1, 0.19, 0.02, 0.51, s * 3.16],
        [0.4, 0.02, 0.01, 0.47, s * 3.17],
      ]);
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
    const aperture = new T.Mesh(
      new T.CircleGeometry(0.5, 48),
      new T.ShaderMaterial({
        vertexShader: `varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 st;void main(){
       float r=length(st);
       float blades=.5+.5*cos(34.*atan(st.y,st.x));
       vec3 heat=mix(vec3(.83,.98,1.),vec3(.02,.36,.85),smoothstep(.23,.98,r));
       heat*=1.-.52*blades*smoothstep(.65,.89,r);
       gl_FragColor=vec4(heat+.22*exp(-abs(r-.72)*64.),1.);
      }`,
      }),
    );
    aperture.position.set(x, 0, 3.77);
    group.add(aperture);
    for (const [cx, cy, cz, size] of [
      [x, 0, 3.82, 1],
      [m, 0.08, 3.34, 0.53],
    ]) {
      const glow = new T.Sprite(
        new T.SpriteMaterial({
          map: engineHalo(),
          opacity: 0.61,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      glow.position.set(cx, cy, cz);
      glow.scale.set(6 * size, 3 * size, 1);
      group.add(glow);
      const jet = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.44, 1, 24, 1, true)
          .rotateX(Math.PI / 2)
          .translate(0, 0, 0.5),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.AdditiveBlending,
          uniforms: { heat: { value: 0 }, clock: { value: 0 } },
          vertexShader: `varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec2 tex;uniform float heat,clock;
 void main(){
 float z=tex.y;
 float shock=pow(.5+.5*cos(30.*z-1.2*sin(clock*17.)),4.);
 float wave=sin(91.*z-clock*44.+sin(tex.x*25.));
 vec3 rgb=mix(vec3(.13,.56,1.),vec3(.45,.96,1.),heat*shock);
 gl_FragColor=vec4(rgb,pow(1.-z,2.-heat)*(.39+heat*(.29+.36*shock+.11*wave)));
 }`,
        }),
      );
      jet.position.copy(glow.position);
      jet.scale.set(size, size, 2 * size);
      jet.userData.nozzle = size;
      group.add(jet);
    }
  }
  const geo = mergeGeometries(parts);
  const armor = new T.Mesh(geo, hullMaterial(geo, 2.6));
  const metal = new T.Mesh(
    mergeGeometries(hardware),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.39,
      metalness: 0.61,
      side: T.DoubleSide,
    }),
  );
  for (const m of [armor, metal]) {
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

let halo;
function engineHalo() {
  if (halo) return halo;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const context = c.getContext("2d");
  const g = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#9aecff");
  g.addColorStop(0.24, "#1d9cff9c");
  g.addColorStop(1, "#006aff00");
  context.fillStyle = g;
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = "#63d5ff70";
  context.fillRect(8, 63, 112, 2);
  halo = new T.CanvasTexture(c);
  return halo;
}
