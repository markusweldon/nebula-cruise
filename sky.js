import * as T from "three";
import galaxy from "./images/galaxy-abyss.png";
export function sky() {
  const texture = (url) => {
    const t = new T.TextureLoader().load(url);
    t.wrapS = t.wrapT =
      url === galaxy ? T.MirroredRepeatWrapping : T.RepeatWrapping;
    return { value: t };
  };
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      world: texture("/world.jpg"),
      cloud: texture("/clouds.png"),
      stars: texture(galaxy),
      sector: { value: 0 },
      offset: { value: 0 },
    },
    vertexShader: `varying vec3 ray;
 void main(){ray=(vec4(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.,0.)*viewMatrix).xyz;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec3 ray;
 uniform sampler2D world,cloud,stars;
 uniform float sector,offset;
 vec2 uv(vec3 n){return vec2(atan(n.x,-n.z)/6.283185,asin(clamp(n.y,-1.,1.))/3.14159)+.5;}
 void main(){
 vec3 r=normalize(ray);
 vec3 center=vec3(.78,-1.79+offset,-1.35);
 float t=dot(r,center);
 float h=length(r*max(t,0.)-center)-1.84;
 vec3 sun=normalize(vec3(1.04,.046+offset,-1.35));
 float d=distance(r,sun);
 vec3 c=texture2D(stars,uv(r)*vec2(6.,3.)+vec2(.5,0.)).rgb*vec3(.41,.52,.67);
 vec2 grid=uv(r)*vec2(2800.,1400.);
 vec2 id=floor(grid);
 float rand=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
 float point=length(fract(grid)-.5);
 c+=smoothstep(.96,1.,rand)*exp(-point*point*33.)*.87;
 vec3 atm=vec3(.12,.5,1.);
 if(h<0.){
 vec3 n=normalize(r*(t-sqrt(-h*(3.68+h)))-center);
 vec2 p=uv(vec3(n.z,n.x,-n.y))+vec2(.07+sector*.27,0.);
 vec3 map=texture2D(world,p).rgb;
 float cl=texture2D(cloud,p).r;
 cl=cl*.60+texture2D(cloud,p*4.).r*.32+texture2D(cloud,p*12.).r*.18;
 float rim=pow(1.-abs(dot(n,r)),3.);
 float light=pow(max(0.,dot(n,normalize(vec3(.72,.44,-.26)))),1.3);
 c=vec3(.008,.024,.049)+(map*vec3(.36,.69,1.)+cl*vec3(.86,.94,1.))*(.14+light*1.48)+atm*rim*(.25+light);
 }
 c+=atm*(.6*exp(-abs(h)*94.)+.21*exp(-abs(h)*18.));
 if(sector==1.)c=c.bgr*vec3(1.3,.86,.68);
 if(sector==2.)c=c.gbr*vec3(.95,1.,1.6);
 c+=vec3(1.,.62,.35)*(.018/(d+.003)+.42*exp(-d*10.)+exp(-d*52.)*3.);
 c+=vec3(1.,.73,.5)*exp(-abs(r.y-sun.y)*750.-d*7.)*.47;
 gl_FragColor=vec4(c,1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
