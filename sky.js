import * as T from "three";
import galaxy from "./images/galaxy-abyss.png";
export function sky() {
  const texture = (url) => {
    const t = new T.TextureLoader().load(url);
    t.wrapS = t.wrapT =
      url === galaxy || url.endsWith("webp")
        ? T.MirroredRepeatWrapping
        : T.RepeatWrapping;
    return { value: t };
  };
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      ember: texture("/ember.webp"),
      world: texture("/world.jpg"),
      cloud: texture("/clouds.png"),
      cirrus: texture("/cirrus.png"),
      stars: texture(galaxy),
      sector: { value: 0 },
      offset: { value: 0 },
      transit: { value: 0 },
      descent: { value: 0 },
      clock: { value: 0 },
    },
    vertexShader: `varying vec3 ray;
 varying vec2 screen;void main(){screen=vec2(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1]);ray=(vec4(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.,0.)*viewMatrix).xyz;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec3 ray;
 uniform sampler2D ember,world,cloud,stars,cirrus;
 uniform float sector,offset;
 uniform float transit, descent, clock;
 varying vec2 screen;
 // Integrate translucent, uneven shells along the ray through the jump corridor.
 vec3 tunnel(vec2 q){
 float time=clock;
 float flow=.56*time+.32*sin(time*2.1-2.);
 vec2 dir=q+vec2(.038*sin(time*2.),.027*cos(time*2.4));
 float radius=max(.001,length(dir));
 float angle=atan(dir.y,dir.x)/6.283185+.5;
 float depth=.47/(radius+.035);
 vec3 light=vec3(.003,.009,.027);
 float transmission=1.;
 for(int i=0;i<8;i++){
   float layer=float(i)/8.;
   float z=depth*(.63+layer*.63);
   float bend=.072*sin(3.*angle*6.283+z*1.4+time)+z*.065;
   vec2 st=vec2(angle*3.+bend-time*.085+layer*.46,z*.135-flow+layer*.12);
   float lod=clamp(log2(.8/radius),.0,6.);vec3 gas=textureLod(cirrus,st,lod).rgb;
   float whorl=textureLod(cirrus,st*vec2(3.,1.75)+gas.b*.052,lod+1.).r;
   float density=smoothstep(.17,.93,gas.r*.76+whorl*.48);
   float alpha=(density+.08)*(.17+.37*layer);
   vec3 energy=mix(vec3(.013,.071,.25),vec3(.25,.76,1.55),pow(density,2.));
   energy+=vec3(.65,.88,1.)*pow(whorl*gas.g,5.);
   light+=transmission*alpha*energy;
   transmission*=1.-alpha;
 }
 float exitGlow=smoothstep(1.92,2.67,time);
 light+=vec3(.16,.48,.95)*exp(-radius*6.)*.67;
 light+=vec3(.79,.92,1.)*exp(-radius*radius/(.00052+.14*pow(exitGlow,5.)))*(.66+exitGlow*2.);
 light+=vec3(.19,.42,.72)*exp(-abs(dir.y)*225.-radius*4.);
 return light*1.32;
 }
 vec3 atmosphere(vec3 r){
 float frost=sector-1.;
 vec3 horizon=mix(vec3(1.,.76,.55),vec3(.79,.9,1.),frost);
 vec3 zenith=mix(vec3(.10,.24,.39),vec3(.025,.13,.32),frost);
 vec3 color=mix(horizon,zenith,1.-exp(-max(0.,r.y)*3.7));
 vec2 st=r.xz/(.08+abs(r.y))*.09+cameraPosition.xz*.000045+vec2(.18,.62);
 vec3 layer=texture2D(cirrus,st+vec2(.17,.13)*frost).rgb;float vapor=layer.r*.77+.25*texture2D(cirrus,st*2.9).r;
 color=mix(color,vec3(1.,.95,.91)*(.76+layer.g*.3),vapor*.63*smoothstep(.0,.3,r.y));
 vec3 star=normalize(vec3(.42,.225,-1.));
 float d=length(r-star);
 color+=vec3(1.,.78,.45)*(.026/(d+.016)+.35*exp(-d*8.)+1.-smoothstep(.033,.036,d));
 if(frost<.5){
 float s=distance(r,normalize(vec3(.31,.165,-1.)));
 color+=vec3(1.,.42,.17)*(.016/(s+.01)+1.-smoothstep(.018,.021,s));
 }else{
 vec2 moon=(r.xy-vec2(-.34,.25))/.126;
 float l=length(moon);
 if(l<1.&&r.z<0.)color+=vec3(.36,.41,.45)*(.55+texture2D(world,moon*.14+.23).g)*smoothstep(-.65,.8,moon.x+.3*moon.y+.25*sqrt(1.-l*l));
 }
 return color;
 }
 vec2 uv(vec3 n){return vec2(atan(n.x,-n.z)/6.283185,asin(clamp(n.y,-1.,1.))/3.14159)+.5;}
 void main(){
 vec3 r=normalize(ray);
 if(transit>.999){gl_FragColor=vec4(tunnel(screen),1.);return;}
 if(sector>0. && descent<.71){
 vec3 sky=atmosphere(r);
 gl_FragColor=vec4(transit>0.?mix(sky,tunnel(screen),transit):sky,1.);return;
 }
 vec3 center=vec3(.78,-1.79+offset,-1.35);
 if(descent>0.)center=vec3(.14,-2.02+(1.-descent)*1.35,-1.06);
 float t=dot(r,center);
 float h=length(r*max(t,0.)-center)-1.84;
 vec3 sun=normalize(vec3(1.04,.046+offset,-1.35));
 float d=distance(r,sun);
 float sunVisibility=1.;
 if(descent>0.)sunVisibility=smoothstep(-.05,.025,length(center-sun*dot(sun,center))-1.84);
 vec3 c=texture2D(stars,uv(r)*vec2(6.,3.)+vec2(.5,0.)).rgb*vec3(.41,.52,.67);
 vec2 grid=uv(r)*vec2(2800.,1400.);
 vec2 id=floor(grid);
 float rand=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
 float point=length(fract(grid)-.5);
 c+=smoothstep(.96,1.,rand)*exp(-point*point*33.)*.87;
 vec3 atm=sector==1.?vec3(1.,.54,.24):vec3(.12,.5,1.);
 if(h<0.){
 vec3 n=normalize(r*(t-sqrt(-h*(3.68+h)))-center);
 vec2 p=uv(vec3(n.z,n.x,-n.y))+vec2(.07+sector*.27,0.);
 vec3 map=texture2D(world,p).rgb;
 float cl=texture2D(cloud,p).r;
 cl=cl*.60+texture2D(cloud,p*4.).r*.32+texture2D(cloud,p*12.).r*.18;
 float rim=pow(1.-abs(dot(n,r)),3.);
 float light=pow(max(0.,dot(n,normalize(vec3(.72,.44,-.26)))),1.3);
 c=vec3(.008,.024,.049)+(map*vec3(.36,.69,1.)+cl*vec3(.86,.94,1.))*(.14+light*1.48)+atm*rim*(.25+light);
 if(sector>0.){
  vec2 ground=n.xz*1.26+vec2(.6,.39);
  vec3 rock=texture2D(ember,ground).rgb;
  vec3 detail=texture2D(ember,ground*5.23).rgb;
  vec3 sand=rock*(.70+.74*detail.g);
  vec3 frost=mix(vec3(.06,.15,.23),vec3(.95,.99,1.),smoothstep(.05,.62,sand.r));
  vec3 haze=texture2D(cirrus,ground*2.).rgb;
  vec3 soil=mix(sand,frost,sector-1.);
  c=soil*(.24+light*1.12);
  c=mix(c,vec3(1.,.92,.8)*(.48+.55*light),haze.r*haze.g*.52);
  c=mix(c,atm,rim*.68);
 }
 }
 c+=atm*(.6*exp(-abs(h)*94.)+.21*exp(-abs(h)*18.));


 c+=sunVisibility*vec3(1.,.62,.35)*(.018/(d+.003)+.42*exp(-d*10.)+exp(-d*52.)*3.);
 c+=sunVisibility*vec3(1.,.73,.5)*exp(-abs(r.y-sun.y)*750.-d*7.)*.47;
 if(transit>0.)c=mix(c,tunnel(screen),transit);gl_FragColor=vec4(c,1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
