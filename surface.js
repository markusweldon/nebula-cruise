import * as T from "three";

// The CPU and GPU sample the same repeating elevation field for flight and rendering.
export function surface() {
  const maps = [],
    heights = [],
    levels = [128, 0, 0, 112, 88];
  const loader = new T.TextureLoader();
  for (const name of ["aster", "sand", "ice", "tide", "rift"]) {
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
    return Math.max(
      levels[i],
      mix(
        mix(at(a, b), at(a + 1, b), x - a),
        mix(at(a, b + 1), at(a + 1, b + 1), x - a),
        z - b,
      ),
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
      zone: { value: 1 },
      sea: { value: 0 },
      time: { value: 0 },
      fade: { value: 1 },
      strata: { value: strata },

      fighter: { value: new T.Vector3() },
    },
    vertexShader: `uniform sampler2D mapData;uniform float sea;

 varying vec3 loc;
 void main(){
 vec2 xz=(modelMatrix*vec4(position,1.)).xz;
 float h=textureLod(mapData,xz/4096.,0.).r*765.;
 loc=vec3(xz.x,max(h,sea)+modelMatrix[3].y+position.y,xz.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
 }`,
    fragmentShader: `uniform sampler2D mapData, strata;
 uniform float zone,sea,time,fade;
 uniform vec3 fighter;
 varying vec3 loc;
 void main(){
 float ice=step(1.5,zone)*(1.-step(2.5,zone));vec2 st=loc.xz/4096.;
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
 if(sea>0.){
 float height=data.r*765.;
 float depth=sea-height;
 float shore=1.-smoothstep(-6.,2.,depth);
 vec3 island=mix(vec3(.84,.73,.5),mix(vec3(.13,.39,.19),vec3(.32,.32,.29),rock),smoothstep(sea+2.,sea+31.,height));
 vec3 basalt=vec3(.14,.106,.16)+vec3(.16,.08,.065)*rock;
 vec3 land=(zone>3.5?basalt:island)*(.71+1.29*data.g)*(1.+grit*.56);
 float wave=texture2D(strata,loc.xz*vec2(.009,.028)+time*vec2(.007,.024)).r;
 wave+=.33*texture2D(strata,loc.zx*.048-time*.014).r;
 vec3 water=mix(vec3(.035,.82,.77),vec3(.008,.11,.26),smoothstep(0.,41.,depth));
 water+=vec3(.8,1.,1.)*(1.-smoothstep(0.,6.,depth))*(.5+wave*.35);
 water+=vec3(.94,.98,1.)*(.085*grain+pow(max(0.,dot(reflect(normalize(ray),normalize(vec3(grit*.13,1.,(wave-.5)*.14))),sun)),90.)*.84);
 mist=vec3(.58,.86,.97);
 if(zone>3.5){
  mist=vec3(.75,.32,.21);
  float molten=smoothstep(.31,.72,coarse+grain*.29+wave*.08);
  water=mix(vec3(.29,.035,.02),vec3(1.55,.38,.01),molten)+vec3(1.,.57,.09)*exp(-abs(depth)*.25);
  land+=vec3(.93,.13,.012)*exp(-abs(depth)*.095);
 }
 col=mix(water,land,shore)*shadow;
 }
 float haze=1.-exp(-d*.000135);
 col+=scatter*vec3(.35,.225,.125)*haze;
 haze=mix(haze,1.,smoothstep(8600.,12200.,d));
 col=mix(col,mist,haze);
 gl_FragColor=vec4(col,fade*(1.-smoothstep(11200.,12300.,d)));
 }`,
    transparent: true,
    side: T.FrontSide,
  });
  const mesh = new T.Group();
  mesh.renderOrder = -96;
  // Coarse patches cover three near tiles per side. Turn the perimeter
  // down into a skirt to close cracks where sampling rates differ.
  const large = size * 3;
  const far = new T.PlaneGeometry(large, large, 34, 34).rotateX(-Math.PI / 2);
  const attr = far.attributes.position;
  for (let j = 0; j < attr.count; j++) {
    const x = j % 35,
      z = Math.floor(j / 35);
    attr.setXYZ(
      j,
      T.MathUtils.clamp(x - 17, -16, 16) * 48,
      x * z === 0 || x === 34 || z === 34 ? -760 : 0,
      T.MathUtils.clamp(z - 17, -16, 16) * 48,
    );
  }
  far.boundingSphere = new T.Sphere(new T.Vector3(), 1360);
  for (let z = -9; z <= 9; z++)
    for (let x = -9; x <= 9; x++) {
      if (Math.hypot(x, z) > 9.6) continue;
      const fine = Math.max(Math.abs(x), Math.abs(z)) <= 1;
      const n = fine ? 1 : 0;
      for (let a = -n; a <= n; a++)
        for (let b = -n; b <= n; b++) {
          const tile = new T.Mesh(fine ? grid : far, mat);
          tile.position.set(x * large + a * size, 0, z * large + b * size);
          tile.matrixAutoUpdate = false;
          tile.updateMatrix();
          mesh.add(tile);
        }
    }
  function update(i, camera, pos, fade = 1, time = 0) {
    mesh.visible = i !== null && fade > 0;
    if (!mesh.visible) return;
    mat.uniforms.mapData.value = maps[i];
    mat.uniforms.zone.value = i;
    mat.uniforms.sea.value = levels[i];
    mat.uniforms.fade.value = fade;
    mat.uniforms.time.value = time;
    mesh.position.set(
      Math.round(camera.position.x / large) * large,
      i === 0 ? -5200 : 0,
      Math.round(camera.position.z / large) * large,
    );
    mat.uniforms.fighter.value.copy(pos);
  }
  return { mesh, update, height, ready: (i) => !!heights[i] };
}
