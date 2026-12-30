import * as T from "three";

// Each particle is a line segment between two exposure times. Project its
// endpoints in camera space to get a short streak far away and a long one nearby.
export function starTrails() {
  const geometry = new T.BufferGeometry(),
    vertices = [],
    seeds = [];
  let seed = 105;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800; i++) {
    const a = random() * Math.PI * 2,
      r = 1 + random() * 28;
    const x = r * Math.cos(a),
      y = r * Math.sin(a),
      z = random(),
      lum = random();
    for (const [u, v] of [
      [0, -1],
      [0, 1],
      [1, 1],
      [1, 1],
      [1, -1],
      [0, -1],
    ]) {
      vertices.push(u, v, 0);
      seeds.push(x, y, z, lum);
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("seed", new T.Float32BufferAttribute(seeds, 4));
  const material = new T.ShaderMaterial({
    uniforms: {
      burn: { value: 0 },
      travel: { value: 0 },
      phase: { value: 0 },
      height: { value: 720 },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    side: T.DoubleSide,
    vertexShader: `attribute vec4 seed;
   uniform float phase,height,burn,travel;
   varying float energy;
   void main(){
    float accel=smoothstep(0.,.26,phase)*(1.-smoothstep(.74,1.,phase));
    bool boost=burn>0.;
    if(boost)accel=.34*burn;
    float distanceRun=boost?travel:4.*phase*phase*(3.-2.*phase);
    float d=fract(seed.z-distanceRun);
    float z=2.+90.*d+position.x*(.08+accel*(6.+seed.w*24.));
    vec2 p=seed.xy/z;
    vec2 tangent=normalize(vec2(-p.y,p.x));
    p+=tangent*position.y*(.4+seed.w*.75)/height;
    gl_Position=vec4(p.x*projectionMatrix[0][0],p.y*projectionMatrix[1][1],.999,1.);
    energy=pow(seed.w,2.)*(1.-position.x)*smoothstep(.0,.12,d)*(1.-smoothstep(.52,1.,d))
          *smoothstep(.0,.075,phase)*(1.-smoothstep(.86,.98,phase))*(1.-.87*smoothstep(.26,.42,phase));
   if(boost)energy=burn*.57*pow(seed.w,6.)*(1.-position.x)*smoothstep(.23,.54,length(p))*smoothstep(.0,.07,d);
   }`,
    fragmentShader: `varying float energy;
   void main(){gl_FragColor=vec4(.66,.87,1.,energy);}`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = -95;
  mesh.frustumCulled = false;
  return mesh;
}
