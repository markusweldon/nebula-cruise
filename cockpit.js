// Coordinates follow the viewport, with instruments scaled separately for portrait displays.
export function drawCockpit(
  c,
  w,
  h,
  speed,
  hull,
  kills,
  contacts,
  sector,
  bank,
  clock,
  craft,
  cruise,
) {
  c.save();
  const x = w / 2,
    y = h / 2;
  c.translate(x, y);
  c.rotate(bank * 0.055);
  const cyan = "#79f6ff",
    amber = "#ff9a51";
  function metal(a, b) {
    const g = c.createLinearGradient(a, 0, b, 0);
    [
      "#030713",
      "#455260",
      "#151d2a",
      "#080c13",
      "#040611",
      "#26313f",
      "#0c121b",
    ].forEach((v, i) => g.addColorStop(i / 6, v));
    return g;
  }
  function panel(points, fill, stroke = "#52616e") {
    c.beginPath();
    for (const [a, b] of points) c.lineTo(a, b);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.stroke();
  }
  const glass = c.createRadialGradient(0, 0, y * 0.34, 0, 0, Math.hypot(x, y));
  glass.addColorStop(0, "#56ccff00");
  glass.addColorStop(0.82, "#679fff17");
  glass.addColorStop(1, "#c6edff44");
  c.fillStyle = glass;
  c.fillRect(-x * 1.3, -y * 1.3, w * 1.3, h * 1.3);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    const rail = new Path2D();
    rail.moveTo(0.38 * x, -1.2 * y);
    rail.bezierCurveTo(
      0.83 * x,
      -0.83 * y,
      0.78 * x,
      0.38 * y,
      0.96 * x,
      0.92 * y,
    );
    for (const [size, color] of [
      [1, "#65717e"],
      [0.95, "#03060c"],
      [0.73, "#323b47"],
      [0.64, "#121824"],
      [0.39, "#050911"],
      [0.26, "#1b2532"],
    ]) {
      c.lineWidth = Math.min(w * 0.045, 59) * size;
      c.strokeStyle = color;
      c.stroke(rail);
    }
    c.lineWidth = 1;
    panel(
      [
        [0.46 * x, 0.89 * y],
        [1.13 * x, 0.37 * y],
        [1.2 * x, 1.25 * y],
        [0.4 * x, 1.2 * y],
      ],
      metal(0.55 * x, x),
    );
    c.restore();
  }
  const dash = c.createLinearGradient(0, 0.56 * y, 0, y);
  ["#73808c", "#222b39", "#070b13", "#161f2a", "#070a12"].forEach((v, i) =>
    dash.addColorStop([0, 0.06, 0.19, 0.37, 1][i], v),
  );
  panel(
    [
      [-1.15 * x, y],
      [-0.61 * x, 0.71 * y],
      [-0.31 * x, 0.68 * y],
      [-0.23 * x, 0.56 * y],
      [0.23 * x, 0.56 * y],
      [0.31 * x, 0.68 * y],
      [0.61 * x, 0.71 * y],
      [1.15 * x, y],
      [1.15 * x, y * 1.3],
      [-1.15 * x, y * 1.3],
    ],
    dash,
  );
  c.translate(0, y * 0.815);
  const scale = Math.min(w / 620, h / 750, 1.6);
  c.scale(scale, scale);
  function bezel(a, b, r) {
    c.fillStyle = "#020407";
    c.strokeStyle = "#465364";
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(a, b, r, 100, 10);
    c.fill();
    c.stroke();
    c.fillStyle = "#061922";
    c.fillRect(a + 9, b + 9, r - 18, 82);
    for (const i of [5, r - 5])
      for (const j of [6, 94]) {
        c.fillStyle = "#657183";
        c.fillRect(a + i - 1, b + j - 1, 3, 3);
      }
  }
  function print(txt, a, b, size, color = cyan) {
    c.font = "bold " + size + "px monospace";
    c.fillStyle = color;
    c.textAlign = "center";
    c.fillText(txt, a, b);
  }
  for (const s of [-1, 1]) {
    c.save();
    c.translate(199 * s, 13);
    c.rotate(0.082 * s);
    bezel(-91, -50, 182);
    const val = s < 0 ? speed : hull,
      color = s < 0 ? cyan : hull < 35 ? "#ff564f" : amber;
    print(s < 0 ? "VELOCITY" : "HULL", 0, -21, 13, color);
    print(Math.round(val) + (s < 0 ? " M/S" : "%"), 0, 9, 26, "#eefaff");
    for (let i = 0; i < 20; i++) {
      c.fillStyle = i < (val / (s < 0 ? 265 : 100)) * 20 ? color : "#203743";
      c.fillRect(i * 7.4 - 73, 21, 5, 10);
    }
    c.restore();
  }
  bezel(-90, -70, 180);
  c.save();
  c.translate(0, -20);
  radar(c, contacts, clock, craft, cruise);
  c.restore();
  print(
    sector.toUpperCase() + "  /  " + (cruise ? "CRUISE" : kills + " KILLS"),
    0,
    51,
    11,
  );
  c.restore();
}

// Project contacts onto the ship's horizontal plane. Square-root range gives
// short-range crossings room without losing the distant formation.
export function radar(c, contacts, clock, craft, cruise) {
  c.save();
  c.textAlign = "center";
  c.translate(-30, 0);
  const ring = (r, start = 0, end = Math.PI * 2) => {
    c.beginPath();
    c.arc(0, 0, r, start, end);
    c.stroke();
  };
  c.lineWidth = 0.9;
  c.strokeStyle = "#307183";
  for (const r of [13, 25, 37]) ring(r);
  for (let i = 0; i < 36; i++) {
    c.rotate(Math.PI / 18);
    c.fillStyle = i % 3 ? "#4c899d" : "#b1faff";
    c.fillRect(-0.55, 32 + (i % 3 ? 2 : 0), 1, i % 3 ? 2 : 4);
  }
  c.save();
  c.rotate(clock * 2);
  for (let i = 1; i <= 18; i++) {
    c.fillStyle = "rgba(45,193,243," + (0.09 - i * 0.004) + ")";
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 36, -i * 0.066, 0);
    c.fill();
  }
  c.restore();
  c.fillStyle = "#b9ffff";
  c.fill(new Path2D("M0 -7 L2 0 L7 5 L2 3 L0 5 L-2 3 L-7 5 L-2 0Z"));
  let nearest = Infinity;
  for (const { x, y, z } of contacts)
    nearest = Math.min(nearest, Math.hypot(x, y, z));
  for (const { x, y, z } of contacts) {
    const distance = Math.hypot(x, y, z),
      bearing = Math.atan2(x, -z);
    const radius = Math.max(9, Math.min(34, 34 * Math.sqrt(distance / 800)));
    c.save();
    c.translate(radius * Math.sin(bearing), -radius * Math.cos(bearing));
    c.fillStyle = "#ff6849";
    c.shadowColor = "#ff3a0d";
    c.shadowBlur = 5;
    c.fill(new Path2D(y >= 0 ? "M0 -4L4 3L-4 3Z" : "M0 4L4 -3L-4 -3Z"));
    if (distance === nearest) {
      c.strokeStyle = "#ffcf85";
      ring(5.6);
    }
    c.restore();
  }
  c.translate(72, 0);
  c.fillStyle = "#8fedff";
  c.font = "bold 10px monospace";
  c.fillText(craft.toUpperCase(), -1, -21);
  c.fillStyle = "#ffa561";
  c.font = "bold 16px monospace";
  c.fillText(Number.isFinite(nearest) ? Math.round(nearest) + "m" : "—", 0, 3);
  c.fillStyle = "#aad9e0";
  c.font = "bold 10px monospace";
  c.fillText(
    cruise
      ? "CRUISE"
      : contacts.length + " HOSTILE" + (contacts.length === 1 ? "" : "S"),
    0,
    25,
  );
  c.restore();
}
