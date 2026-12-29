import * as T from "three";

// The CPU and GPU sample the same repeating elevation field for flight and rendering.
export function surface() {
  const maps = [null],
    heights = [null];
  const loader = new T.TextureLoader();
  for (const name of ["sand", "ice"]) {
    const i = maps.length;
    const texture = loader.load("/" + name + ".png", ({ image }) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      const c = canvas.getContext("2d");
      c.drawImage(image, 0, 0);
      heights[i] = c.getImageData(0, 0, 1024, 1024).data;
    });
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.flipY = false;
    texture.anisotropy = 4;
    maps.push(texture);
  }
  function height(i, x, z) {
    if (!heights[i]) return 0;
    x = x / 4 - 0.5;
    z = z / 4 - 0.5;
    const a = Math.floor(x),
      b = Math.floor(z);
    const at = (u, v) => 3 * heights[i][((u & 1023) + 1024 * (v & 1023)) * 4];
    const mix = T.MathUtils.lerp;
    return mix(
      mix(at(a, b), at(a + 1, b), x - a),
      mix(at(a, b + 1), at(a + 1, b + 1), x - a),
      z - b,
    );
  }
  // Tile origins move only by whole tiles. Shared edges and the sample
  // lattice stay fixed in world space, even while the camera crosses a seam.
  const size = 512;
  const grid = new T.PlaneGeometry(size, size, 48, 48);
  grid.rotateX(-Math.PI / 2);
  grid.boundingSphere = new T.Sphere(new T.Vector3(0, 380, 0), 530);
  const strata = loader.load("/strata.webp");
  strata.wrapS = strata.wrapT = T.MirroredRepeatWrapping;
  strata.anisotropy = 4;
  const mat = new T.ShaderMaterial({
    uniforms: {
      mapData: { value: maps[1] },
      ice: { value: 0 },
      strata: { value: strata },

      fighter: { value: new T.Vector3() },
    },
    vertexShader: `uniform sampler2D mapData;

 varying vec3 loc;
 void main(){
 vec2 xz=(modelMatrix*vec4(position,1.)).xz;
 float h=textureLod(mapData,xz/4096.,0.).r*765.;
 loc=vec3(xz.x,h,xz.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
 }`,
    fragmentShader: `uniform sampler2D mapData, strata;
 uniform float ice;
 uniform vec3 fighter;
 varying vec3 loc;
 void main(){
 vec2 st=loc.xz/4096.;
 vec3 data=texture2D(mapData,st).rgb;
 vec3 ray=loc-cameraPosition;
 float d=length(ray);
 // Blend rock layers at independent scales in world coordinates.
 vec2 stone=(loc.xz+vec2(.37,.68)*loc.y);
 float coarse=texture2D(strata,stone/258.).g;
 float grain=texture2D(strata,mat2(.82,.57,-.57,.82)*stone/64.).g;
 float grit=(coarse-.55)*1.3+(grain-.55)*.78;
 float rock=smoothstep(.18,.86,data.b-grit*.42);
 float veins=sin(loc.y*.46+grit*4.+loc.x*.018);
 vec3 sand=mix(vec3(.97,.72,.47),vec3(.55,.30,.195),rock);
 vec3 snow=mix(vec3(.88,.94,.99),vec3(.19,.237,.28),rock);
 vec3 base=mix(sand,snow,ice);
 vec3 shade=mix(vec3(.40,.29,.32),vec3(.36,.53,.71),ice);
 float shadow=1.-.66*exp(-length((loc.xz-fighter.xz)*vec2(.19,.29)))*exp(-abs(fighter.y-loc.y)*.012);
 vec3 col=base*(shade+data.g*mix(vec3(1.24,1.19,.92),vec3(1.08,.92,.78),ice))*(1.+grit*(.54+.53*rock))*shadow;
 col*=1.+(.12*veins*rock+.22*(grain-.55))*exp(-d*.0018);
 vec3 sun=normalize(vec3(.42,.225,-1.));
 float scatter=pow(max(0.,dot(normalize(ray),sun)),9.);
 vec3 mist=mix(vec3(1.,.76,.55),vec3(.79,.9,1.),ice);
 float haze=1.-exp(-d*.00051);
 col+=scatter*vec3(.35,.225,.125)*haze;
 haze=mix(haze,1.,smoothstep(2950.,4030.,d));
 col=mix(col,mist,haze);
 gl_FragColor=vec4(col,1.);
 }`,
    side: T.DoubleSide,
  });
  const mesh = new T.Group();
  const radius = 8;
  for (let z = -radius; z <= radius; z++) {
    for (let x = -radius; x <= radius; x++) {
      if (Math.hypot(x, z) > radius + 1.4) continue;
      const tile = new T.Mesh(grid, mat);
      tile.position.set(x * size, 0, z * size);
      tile.matrixAutoUpdate = false;
      tile.updateMatrix();
      mesh.add(tile);
    }
  }
  function update(i, camera, pos) {
    mesh.visible = !!i;
    if (!i) return;
    mat.uniforms.mapData.value = maps[i];
    mat.uniforms.ice.value = i - 1;
    mesh.position.set(
      Math.round(camera.position.x / size) * size,
      0,
      Math.round(camera.position.z / size) * size,
    );
    mat.uniforms.fighter.value.copy(pos);
  }
  return { mesh, update, height, ready: (i) => !!heights[i] };
}
