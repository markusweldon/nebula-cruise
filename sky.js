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
 uniform sampler2D world,cloud,stars,cirrus;
 uniform float sector,offset;
 uniform float transit, descent, clock;
 varying vec2 screen;
 vec3 tunnel(vec2 q){
 float radius=max(.003,length(q));
 float angle=atan(q.y,q.x);
 float depth=.36/radius;
 float tm=clock*1.3;
 vec2 tunnelUV=vec2(angle/6.283185+.5,depth-tm);
 float clouds=texture2D(cloud,tunnelUV*vec2(2.,.24)).r;
 float vapor=texture2D(cloud,tunnelUV*vec2(4.,.17)+.4).r;
 vec3 color=vec3(.015,.046,.145)+vec3(.04,.36,.77)*(vapor*.65+clouds*.48);
 for(int i=1;i<=3;i++){
 float a=(angle+3.142)*float(12*i);
 float id=floor(a);
 float hash=fract(sin(id*93.71)*4784.);
 float streak=pow(max(0.,1.-abs(fract(a)-.5)*2.),6.);
 float tail=pow(fract(depth*.83+hash-tm*(1.+hash)),3.);
 color+=vec3(.46,.75,1.)*streak*tail*1.8;
 }
 return color+vec3(.33,.74,1.)*.025/radius;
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
 if(sector>0. && descent<.87){
 vec3 sky=atmosphere(r);
 gl_FragColor=vec4(transit>0.?mix(sky,tunnel(screen),transit):sky,1.);return;
 }
 vec3 center=vec3(.78,-1.79+offset,-1.35);
 if(descent>0.)center=vec3(.18,-2.28+(1.-descent)*5.,-1.22);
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
 if(transit>0.)c=mix(c,tunnel(screen),transit);gl_FragColor=vec4(c,1.);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  return mesh;
}
