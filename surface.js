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
  const grid = new T.PlaneGeometry(2, 2, 256, 256);
  const mat = new T.ShaderMaterial({
    uniforms: {
      mapData: { value: maps[1] },
      ice: { value: 0 },
      eye: { value: new T.Vector2() },
      fighter: { value: new T.Vector3() },
    },
    vertexShader: `uniform sampler2D mapData;
 uniform vec2 eye;
 varying vec3 loc;
 void main(){
 vec2 p=position.xy;
 vec2 xz=eye+p*(310.+5400.*p*p);
 float h=textureLod(mapData,xz/4096.,0.).r*765.;
 loc=vec3(xz.x,h,xz.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
 }`,
    fragmentShader: `uniform sampler2D mapData;
 uniform float ice;
 uniform vec3 fighter;
 varying vec3 loc;
 void main(){
 vec2 st=loc.xz/4096.;
 vec3 data=texture2D(mapData,st).rgb;
 vec3 ray=loc-cameraPosition;
 float d=length(ray);
 float grit=texture2D(mapData,st*17.).b*.35+texture2D(mapData,st*93.).g*.18;
 float rock=smoothstep(.32,.86,data.b+grit*.56);
 vec3 sand=mix(vec3(1.,.69,.38),vec3(.58,.255,.14),rock);
 vec3 snow=mix(vec3(.94,.985,1.),vec3(.18,.28,.38),rock);
 vec3 base=mix(sand,snow,ice);
 vec3 shade=mix(vec3(.40,.29,.32),vec3(.36,.53,.71),ice);
 float shadow=1.-.66*exp(-length((loc.xz-fighter.xz)*vec2(.19,.29)))*exp(-abs(fighter.y-loc.y)*.012);
 vec3 col=base*(shade+data.g*mix(vec3(1.24,1.19,.92),vec3(1.08,.92,.78),ice))*(.94+grit*.46)*shadow;
 vec3 mist=mix(vec3(1.,.76,.55),vec3(.79,.9,1.),ice);
 float haze=1.-exp(-d*.00049);
 col=mix(col,mist,haze);
 gl_FragColor=vec4(col,1.);
 }`,
    side: T.DoubleSide,
  });
  const mesh = new T.Mesh(grid, mat);
  mesh.frustumCulled = false;
  function update(i, camera, pos) {
    mesh.visible = !!i;
    if (!i) return;
    mat.uniforms.mapData.value = maps[i];
    mat.uniforms.ice.value = i - 1;
    mat.uniforms.eye.value.set(
      Math.round(camera.position.x / 4) * 4,
      Math.round(camera.position.z / 4) * 4,
    );
    mat.uniforms.fighter.value.copy(pos);
  }
  return { mesh, update, height, ready: (i) => !!heights[i] };
}
