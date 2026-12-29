import * as T from "three";

// A shared etched surface at two physical scales. Project each triangle onto
// its dominant plane so seams follow the hull instead of stretching over edges.
let plating;
export function hullMaterial(geo, scale) {
  if (!plating) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d");
    let seed = 73;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = "#555";
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512;) {
        const width = Math.min(512 - x, 32 * (1 + Math.floor(rand() * 5)));
        c.fillStyle = "white";
        c.fillRect(x + 1, y + 1, width - 1, 63);
        const v = 200 + Math.floor(rand() * 55);
        c.fillStyle = "rgb(" + v + "," + v + "," + v + ")";
        c.fillRect(x + 2, y + 2, width - 2, 62);
        c.fillStyle = "#828282";
        for (const px of [x + 5, x + width - 6])
          for (const py of [y + 5, y + 58]) c.fillRect(px, py, 2, 2);
        if (rand() < 0.3)
          for (let j = 0; j < 6; j++) c.fillRect(x + 9, y + 16 + 4 * j, 12, 2);
        x += width;
      }
    }
    for (let i = 0; i < 8000; i++) {
      c.fillStyle = i % 2 ? "#00000021" : "#ffffff55";
      c.fillRect(512 * rand(), 512 * rand(), 1, rand() * 5);
    }
    plating = new T.CanvasTexture(canvas);
    plating.wrapS = plating.wrapT = T.RepeatWrapping;
    plating.anisotropy = 4;
  }
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    uv = [];
  for (let i = 0; i < p.count; i += 3) {
    const x = Math.abs(n.getX(i)),
      y = Math.abs(n.getY(i)),
      z = Math.abs(n.getZ(i));
    for (let j = i; j < i + 3; j++)
      uv.push(
        (x > Math.max(y, z) ? p.getZ(j) : p.getX(j)) / scale,
        (y > Math.max(x, z) ? p.getZ(j) : p.getY(j)) / scale,
      );
  }
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map: plating,
    roughnessMap: plating,
    bumpMap: plating,
    bumpScale: scale * 0.004,
    metalness: 0.45,
    roughness: 0.54,
    side: T.DoubleSide,
  });
}
