import * as T from "three";

// A shared etched surface at two physical scales. Project each triangle onto
// its dominant plane so seams follow the hull instead of stretching over edges.
let plating;
export function hullMaterial(geo, scale) {
  if (!plating) {
    plating = new T.TextureLoader().load("/armor.webp");
    plating.wrapS = plating.wrapT = T.MirroredRepeatWrapping;
    plating.colorSpace = T.SRGBColorSpace;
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
    bumpScale: scale * 0.007,
    metalness: 0.29,
    roughness: 0.74,
    side: T.DoubleSide,
  });
}
