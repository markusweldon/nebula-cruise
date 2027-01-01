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
      alt: { value: 0 },
      orbitTime: { value: 0 },
      transit: { value: 0 },
      descent: { value: 0 },
      clock: { value: 0 },
    },
    vertexShader: `varying vec3 ray;
 varying vec2 screen;void main(){screen=vec2(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1]);ray=(vec4(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.,0.)*viewMatrix).xyz;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec3 ray;
 uniform sampler2D ember,world,cloud,stars,cirrus;
 uniform float sector,alt,orbitTime;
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
 float frost=sector==2.?1.:0.;
 vec3 horizon=mix(vec3(1.,.76,.55),vec3(.79,.9,1.),frost);
 vec3 zenith=mix(vec3(.10,.24,.39),vec3(.025,.13,.32),frost);
 if(sector==0.||sector==3.){horizon=vec3(.58,.86,.97);zenith=vec3(.026,.21,.36);}
 if(sector==4.){horizon=vec3(.75,.32,.21);zenith=vec3(.065,.024,.13);}
 vec3 color=mix(horizon,zenith,1.-exp(-max(0.,r.y)*3.7));
 vec2 st=r.xz/(.08+abs(r.y))*.09+cameraPosition.xz*.000045+vec2(.18,.62);
 vec3 layer=texture2D(cirrus,st+vec2(.17,.13)*frost).rgb;float vapor=layer.r*.77+.25*texture2D(cirrus,st*2.9).r;
 color=mix(color,vec3(1.,.95,.91)*(.76+layer.g*.3),vapor*.63*smoothstep(.0,.3,r.y));
 vec3 star=normalize(vec3(.42,.225,-1.));
 float d=length(r-star);
 color+=vec3(1.,.78,.45)*(.026/(d+.016)+.35*exp(-d*8.)+1.-smoothstep(.033,.036,d));
 if(sector==1.){
 float s=distance(r,normalize(vec3(.31,.165,-1.)));
 color+=vec3(1.,.42,.17)*(.016/(s+.01)+1.-smoothstep(.018,.021,s));
 }
 return color;
 }
 vec2 uv(vec3 n){return vec2(atan(n.x,-n.z)/6.283185,asin(clamp(n.y,-1.,1.))/3.14159)+.5;}
 // Ray intersections keep the near and far arcs of the rings on the
 // correct side of the gas giant. Moons follow inclined circular orbits.
 vec3 systemLight(vec3 r,vec3 bg,float air){
 float tm=orbitTime*.012+sector*1.31;
 vec3 center=normalize(vec3(-.34+.14*sin(tm),.24+.048*cos(tm),-1.))*5.;
 float radius=sector==3.?1.12:sector==4.?.91:sector==0.?.83:.61;
 vec3 pole=normalize(vec3(-.32,.84,.48));
 vec3 key=normalize(vec3(.85,.31,.39));
 float t=dot(center,r);
 if(t<2.5)return bg;
 vec3 diff=t*r-center;
 float d=length(diff)/radius;
 vec3 c=bg;
 float nearest=100.;
 float density=.0;
 if(d<1.){
  nearest=t-radius*sqrt(1.-d*d);
  vec3 n=(nearest*r-center)/radius;
  float lat=dot(n,pole);
  vec2 st=vec2(atan(n.x,n.z)/6.283+.5+tm*.024,lat);
  float wisps=texture2D(cirrus,st*vec2(2.,4.)).r;
  float swirl=texture2D(cirrus,st*vec2(4.,10.)+wisps*.08).r;
  float band=.5+.22*sin(lat*26.+wisps*1.6)+.08*sin(135.*lat+swirl*3.)+.22*wisps+.12*swirl;
  vec3 pale=sector==4.?vec3(1.,.57,.31):vec3(1.,.93,.76);
  vec3 base=sector==3.?vec3(.05,.25,.55):sector==4.?vec3(.44,.07,.025):vec3(.47,.23,.16);
  float power=.095+1.05*pow(max(0.,dot(n,key)),.63);
  c=mix(base,pale,band)*power+vec3(.18,.43,.77)*pow(d,9.);
  density=1.;
 }
 float denom=dot(r,pole);
 if(abs(denom)>.001){
 float hit=dot(center,pole)/denom;
 vec3 q=(hit*r-center)/radius;
 float rr=length(q);
 if(hit>0.&&hit<nearest&&rr>1.22&&rr<2.16){
  float opacity=(.57+.16*sin(rr*196.)+.08*cos(rr*437.)+.13*sin(rr*31.))*smoothstep(1.22,1.31,rr)*(1.-smoothstep(2.,2.16,rr));
  opacity*=smoothstep(.012,.024,abs(rr-1.76))*smoothstep(.002,.006,abs(rr-1.88));
  float shade=dot(q,key)<0.?smoothstep(.95,1.04,length(cross(q,key))):1.;
  c=mix(c,mix(vec3(.16,.11,.18),vec3(1.,.87,.67),shade),opacity);
  density=max(density,opacity);nearest=hit;
 }
 }
 for(int i=0;i<2;i++){
  float k=float(i),a=orbitTime*(.06-.024*k)+k*3.8+.32+sector;
  vec3 moon=center+vec3(cos(a),.3*sin(a)+.19*cos(a),.94*sin(a))*(radius*(2.32+k*.62));
  float z=dot(moon,r);
  float size=.155+.066*k;
  vec3 delta=r*z-moon;
  if(length(delta)<size&&z<nearest){
    vec3 n=normalize(delta-r*sqrt(max(.0,size*size-dot(delta,delta))));
    float relief=texture2D(ember,uv(n)*2.).g;
    c=vec3(.88,.86,.84)*(.45+relief)*(.13+max(0.,dot(n,key)));
    density=1.;nearest=z;
  }
 }
 return mix(c,bg,air*(.31+.46*exp(-max(0.,r.y)*6.))*density);
 }
 void main(){
 vec3 r=normalize(ray);
 if(transit>.999){gl_FragColor=vec4(tunnel(screen),1.);return;}
 float high=smoothstep(1250.,3500.,alt);
 vec3 sky=atmosphere(r);
 if(high<=0.){
 sky=systemLight(r,sky,1.);
 gl_FragColor=vec4(transit>0.?mix(sky,tunnel(screen),transit):sky,1.);return;
 }
 vec3 center=normalize(vec3(.24,-1.,-.49))*(1.855+max(0.,alt-1750.)*.00019);
 float t=dot(r,center);
 float h=length(r*max(t,0.)-center)-1.84;
 vec3 sun=normalize(vec3(.42,.225,-1.));
 float d=distance(r,sun);
 float sunVisibility=1.;
 sunVisibility=smoothstep(-.05,.025,length(center-sun*dot(sun,center))-1.84);
 vec3 c=texture2D(stars,uv(r)*vec2(6.,3.)+vec2(.5,0.)).rgb*vec3(.41,.52,.67);
 vec2 grid=uv(r)*vec2(2800.,1400.);
 vec2 id=floor(grid);
 float rand=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
 float point=length(fract(grid)-.5);
 c+=smoothstep(.96,1.,rand)*exp(-point*point*33.)*.87;
 c=systemLight(r,c,0.);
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
  vec3 soil=sector==2.?frost:sand;
  if(sector==3.)soil=mix(vec3(.016,.23,.44),vec3(.16,.54,.24),smoothstep(.44,.52,sand.r));
  if(sector==4.)soil=mix(vec3(.13,.054,.04),vec3(1.,.23,.015),(1.-smoothstep(.02,.08,abs(sand.r-.3))));
  c=soil*(.24+light*1.12);
  c=mix(c,vec3(1.,.92,.8)*(.48+.55*light),haze.r*haze.g*.52);
  c=mix(c,atm,rim*.68);
 }
 }
 c+=atm*(.6*exp(-abs(h)*94.)+.21*exp(-abs(h)*18.));


 c+=sunVisibility*vec3(1.,.62,.35)*(.018/(d+.003)+.42*exp(-d*10.)+exp(-d*52.)*3.);
 c+=sunVisibility*vec3(1.,.73,.5)*exp(-abs(r.y-sun.y)*750.-d*7.)*.47;
 c=mix(systemLight(r,sky,1.),c,high);
 if(transit>0.)c=mix(c,tunnel(screen),transit);gl_FragColor=vec4(c,1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
