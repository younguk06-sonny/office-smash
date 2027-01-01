import * as T from 'three';
import { DEFS, KIDS, kidGeo, DET } from './models.js';
import CITY from './city.json';
import M1 from './m1.webp'; import M2 from './m2.webp';

const PI = Math.PI, TAU = PI * 2, { min, max, abs, hypot, sin, cos, sqrt, cbrt, floor, random } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const $ = s => document.querySelector(s);
const K = .56, TIME = 180, D0 = .08, MOON_D = 210;
const KEY = 'class11-snowball-1';
let save = { best: 0, seen: {}, kid: 'rian', q: 'auto', lv2: 2, mus: 1, sfx: 1, moon: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fmt = d => d < 1 ? `${(d * 100).toFixed(d < .1 ? 1 : 0)}cm` : d < 10 ? `${d.toFixed(1)}m` : `${Math.round(d)}m`;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };

// ═════ 화면 ═════
const cv = $('#gl');
let R;
try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); }
catch (e) { $('#load').innerHTML = '<p>이 브라우저에서는 3D 화면을 열 수 없어요.<br>크롬이나 삼성 인터넷으로 열어 주세요.</p>'; throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .02, 5000);
const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#cfe4ff', '#b9c4da', 1.5);
scene.add(sun, sun.target, hemi);
const roomL = new T.PointLight('#ffb765', 30, 17, 1.25); roomL.position.set(5.5, 2.7, -4.3); scene.add(roomL);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
const U = { uT: { value: 0 }, uNight: { value: 0 }, uCam: { value: new T.Vector3() }, uBall: { value: new T.Vector3() }, uR: { value: 1 }, uFade: { value: 1 }, uFog: { value: new T.Color('#cfe0f5') }, uFogD: { value: new T.Vector2(500, 2600) }, uSunC: { value: new T.Color('#fff') }, uSun: { value: new T.Vector3(0, 1, 0) } };

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 fogIt(vec3 c,vec3 wp,vec3 cp){float d=distance(wp,cp);float f=smoothstep(uFogD.x,uFogD.y,d);vec3 v=normalize(wp-cp);float s=pow(max(dot(v,uSun),0.),6.);return mix(c,mix(uFog,uSunC,s*.55),f*.94);}
`;
const UH = `uniform float uT,uNight,uR,uFade;uniform vec3 uCam,uBall,uFog,uSunC,uSun;uniform vec2 uFogD;varying vec3 vWp;`;
function itemMat(opt = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aW;varying vec3 vWp;varying float vW;varying vec3 vBp;varying vec3 vOn;varying vec3 vWn;flat varying float vSd;flat varying float vH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 wp4=vec4(transformed,1.);vec3 sc=vec3(1.);vSd=0.;vWn=normal;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSd=fract(dot(instanceMatrix[3].xz,vec2(.137,.071)));vWn=mat3(instanceMatrix)*(normal/(sc*sc));
#endif
wp4=modelMatrix*wp4;vWp=wp4.xyz;vW=aW;vBp=position*sc;vH=sc.y;vOn=normal;vWn=normalize(mat3(modelMatrix)*vWn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${UH}varying float vW;varying vec3 vBp;varying vec3 vOn;varying vec3 vWn;flat varying float vSd;flat varying float vH;
${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${opt.stuck ? '' : `{vec3 a=uCam,bv=uBall-a;float L=length(bv)+1e-5;bv/=L;float t=dot(vWp-a,bv);float off=length(vWp-a-bv*t);
if(uFade>.5&&t<L-uR*.9&&off<uR*1.25*(.35+.65*t/L)+.0){if(h21(gl_FragCoord.xy)<.82)discard;}}`}
vec3 em=vec3(0.);
if(vW>.5&&vW<1.5&&abs(vOn.y)<.5){
 float u=abs(vOn.x)>.5?vBp.z:vBp.x;float sd=floor(vSd*977.);bool low=vH<15.;vec3 wall=diffuseColor.rgb;
 vec2 q=low?vec2(u/2.9+.5,vBp.y/2.9):vec2(u/3.3+.5,vBp.y/2.95);vec2 c=floor(q),f=fract(q);vec2 w=fwidth(q)+.001;float far=smoothstep(.3,.85,max(w.x,w.y));
 float hh=h21(c+sd+vOn.xz*3.),h2=h21(c*1.7+sd+5.);
 if(low){vec2 b=vec2(u/.62,vBp.y/.24);b.x+=step(1.,mod(b.y,2.))*.5;vec2 bf=fract(b),bw=fwidth(b);float bl=step(bf.x,.07)+step(bf.y,.16);float bn=h21(floor(b)+sd);wall*=mix(mix(.8,1.13,bn)*(1.-.28*min(bl,1.)),.95,smoothstep(.25,.7,max(bw.x,bw.y)));wall*=mix(1.,.5,step(vBp.y,.75));}
 else{float bay=mod(c.x+floor(vSd*5.),6.);float core=step(bay,.5);vec3 acc=mix(vec3(.93,.62,.36),vec3(.5,.62,.86),step(.5,fract(vSd*7.)));acc=mix(acc,vec3(.86,.5,.45),step(.75,fract(vSd*13.)));wall=mix(wall,acc*.82,core*.8);wall*=mix(1.,.62,step(vBp.y,3.2));wall=mix(wall,acc,step(vH-3.,vBp.y)*.75);float rl=step(f.y,.12)*(1.-core);wall*=mix(1.-.22*rl,.96,far);hh=mix(hh,1.,core*.8);}
 vec2 lo=low?vec2(.27,.3):vec2(.17,.3),up=low?vec2(.73,.8):vec2(.83,.86);
 vec2 e=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(up-w,up+w,f));float k=e.x*e.y;vec2 l2=lo-vec2(.045,.05),u2=up+vec2(.045,.05);vec2 o=smoothstep(l2-w,l2+w,f)*(1.-smoothstep(u2-w,u2+w,f));float fr=max(o.x*o.y-k,0.);
 float mu=smoothstep(.022+w.x,.0,abs(f.x-.5));fr=max(fr,k*mu*.9);
 float frd=low&&vBp.y<.8?0.:1.;k*=frd;fr*=frd;float on=step(.72,hh);vec3 gl=mix(vec3(.13,.13,.27),vec3(.34,.38,.62),f.y*.7+h2*.3);
 vec3 lamp=mix(vec3(1.,.5,.15),vec3(1.,.74,.4),h2);float curt=.62+.38*smoothstep(.2,.9,f.y)-.25*step(.72,h21(c+9.))*step(f.x,.5);
 vec3 nr=mix(wall,mix(wall*1.25,vec3(.9,.88,.86),.45),fr*.9);nr=mix(nr,gl,k*(1.-fr*.9));vec3 ne=lamp*k*(1.-fr*.8)*on*curt*(2.+1.5*h2)*uNight;
 vec3 av=mix(wall,gl,.36);vec3 ae=vec3(1.,.58,.25)*.3*.8*uNight*(.4+1.3*step(.6,h21(floor(c/2.)+sd)));
 diffuseColor.rgb=mix(nr,av,far);em+=mix(ne,ae,far);}
if(vW>1.5&&vW<2.5)em+=diffuseColor.rgb*(.25+3.4*uNight);
if(vW>2.5&&vW<3.5)em+=diffuseColor.rgb*(.15+2.*uNight);
if(vW>3.5&&vW<4.5){float u=abs(vOn.x)>.5?vBp.z:vBp.x;float s=floor(u/4.+vSd*9.);vec3 k=.55+.45*cos(6.28*(h21(vec2(s,vSd*50.))+vec3(0.,.33,.6)));float fr=smoothstep(.15,.6,fwidth(u/4.));k=mix(k,vec3(.72,.7,.74),fr);diffuseColor.rgb=k;em+=k*uNight*1.9;}
if(vW>4.5&&vW<5.5){vec2 g=fract(vec2(atan(vOn.z,vOn.x)*3.8,vOn.y*7.));float l=step(.93,max(g.x,g.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),l);em+=vec3(.95,.85,.55)*uNight*1.5;}
if(vW>5.5)em+=diffuseColor.rgb*(.9+.7*uNight);
${opt.stuck ? '' : `
bool inRoom=vWp.x>-.2&&vWp.x<11.2&&vWp.z>-9.2&&vWp.z<.2&&vWp.y<3.;
if(vW<5.5&&!inRoom){float n=vn(vWp.xz*(3./max(uR,.15))+7.)*.5+vn(vWp.xz*.9)*.5;float cap=smoothstep(.52,.8,vWn.y+n*.28-.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.94,1.),cap*.96);}
diffuseColor.rgb*=.62+.38*smoothstep(0.,max(.06,min(uR*.9,3.)),vWp.y);`}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=em;`)
      .replace('#include <opaque_fragment>', `
{vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(dot(V,normalize(vWn)),0.),3.);outgoingLight+=uFog*fr*.2;outgoingLight+=diffuseColor.rgb*mix(vec3(.3,.26,.3),vec3(.3,.34,.58),uNight)*(.3+.7*max(dot(V,normalize(vWn)),0.))*.62;}
outgoingLight=fogIt(outgoingLight,vWp,cameraPosition);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'item' + (opt.stuck ? 1 : 0);
  return m;
}
const MAT = itemMat(), MATS = itemMat({ stuck: 1 });

// ═════ 땅 ═════
const tl = new T.TextureLoader();
const tex = u => { const t = tl.load(u); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; return t; };
const gMat = new T.MeshLambertMaterial({ color: '#fff' });
const gU = { m1: { value: tex(M1) }, m2: { value: tex(M2) }, lm: { value: null }, box: { value: new T.Vector4(CITY.x0, CITY.z0, CITY.w, CITY.h) } };
gMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U, gU);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D m1,m2,lm;uniform vec4 box;${UH}${NOISE}
float hgt(vec2 p){float s=1./max(uR*2.,.12);float l=floor(log2(s));float f=exp2(l);return vn(p*f*3.)*.6+vn(p*f*7.)*.3;}`)
    .replace('#include <color_fragment>', `
vec2 p=vWp.xz;if(p.x>0.&&p.x<11.&&p.y>-9.&&p.y<0.)discard;vec2 uv=(p-box.xy)/box.zw;float in_=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
vec3 a=texture2D(m1,uv).rgb*in_,b=texture2D(m2,uv).rgb*in_;float n1=vn(p*.35),n2=vn(p*2.3),n3=vn(p*11.);
float ed=(n1-.5)*.05+(n2-.5)*.035;float aa=.012+fwidth(a.r)*1.;
float road=smoothstep(.5-aa,.5+aa,a.r+ed*.6),wat=smoothstep(.5-aa,.5+aa,a.g+ed*.5),rail=smoothstep(.5-aa,.5+aa,a.b);float mj=smoothstep(.5,.53,b.r),pit=smoothstep(.49,.52,b.g+ed),park=smoothstep(.45,.6,b.b+ed);
bool yard=p.x>-60.&&p.x<74.&&p.y>-60.&&p.y<62.;
vec3 snow=mix(vec3(.8,.86,.97),vec3(.95,.97,1.),n1*.6+n2*.4);
vec3 c=snow;c=mix(c,c*vec3(.9,.97,.92),park*.7);c=mix(c,mix(vec3(.66,.79,.66),snow,n2*.55+.15),pit*.75);
vec3 asp=mix(vec3(.335,.36,.42),vec3(.43,.46,.52),n2*.5+n3*.25);asp=mix(asp,snow,smoothstep(.62,.86,n1*.55+n2*.45)*.75);
float rim=smoothstep(.5,.56,a.r)*(1.-smoothstep(.56,.62,a.r));asp=mix(asp,snow,rim*.5);asp=mix(asp,asp*.86,mj);c=mix(c,asp,road);
c=mix(c,mix(vec3(.45,.42,.42),vec3(.72,.73,.77),n3),rail*.9);
c=mix(c,mix(vec3(.5,.72,.88),vec3(.82,.92,.98),smoothstep(.4,.75,n1*.6+n2*.4)),wat);
if(yard){vec2 q=(p-vec2(36.,26.))/vec2(1.55,1.);float r=length(max(abs(q)-vec2(8.,6.),0.))+min(max(abs(q.x)-8.,abs(q.y)-6.),0.);float ln=1.-smoothstep(.06,.1,abs(abs(r-8.5)-1.2));c=mix(c,vec3(.93,.72,.62),ln*.55*step(-45.,p.y));}
diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_maps>', `
{float e=max(uR*.05,.006);float fad=exp(-distance(vWp,uCam)/max(uR*26.,3.));float h0=hgt(p),hx=hgt(p+vec2(e,0.)),hz=hgt(p+vec2(0.,e));vec3 wn=normalize(vec3((h0-hx)*2.1,1.,(h0-hz)*2.1)*vec3(fad,1.,fad)+vec3(0.,0.,0.)+vec3(vn(p*.16)-.5,0.,vn(p*.16+9.)-.5)*.34*(1.-road)+vec3(vn(p*.55)-.5,0.,vn(p*.55+5.)-.5)*.2*(1.-road));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)
    .replace('#include <opaque_fragment>', `
{vec3 V=normalize(cameraPosition-vWp);float s1=max(uR*.035,.004);vec2 g=floor(p/s1);float sp=step(.9988,h21(g))*exp(-distance(vWp,uCam)/max(uR*12.,1.5));outgoingLight+=sp*uSunC*(.9-.4*uNight);
float ao=clamp(1.-(distance(vWp.xz,uBall.xz)-uR*.15)/(uR*1.05),0.,1.);outgoingLight*=1.-ao*ao*.55;vec3 L=texture2D(lm,uv).rgb*in_;outgoingLight+=L*L*diffuseColor.rgb*uNight*.62;}
outgoingLight=fogIt(outgoingLight,vWp,cameraPosition);
#include <opaque_fragment>`);
};
const ground = new T.Mesh(new T.PlaneGeometry(14000, 14000, 1, 1).rotateX(-PI / 2), gMat); ground.receiveShadow = true; ground.position.set(900, 0, -700); scene.add(ground);

// 교실 바닥
{
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(3);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) { const x = i * 256 + (j % 2) * 128; const k = r(); g.fillStyle = `hsl(${30 + k * 6},${52 + k * 8}%,${66 + k * 9}%)`; g.fillRect(x, j * 64, 255, 63); g.strokeStyle = `hsla(28,45%,45%,.17)`; for (let q = 0; q < 6; q++) { g.beginPath(); const y = j * 64 + 6 + r() * 52; g.moveTo(x, y); g.bezierCurveTo(x + 80, y + r() * 8 - 4, x + 170, y + r() * 8 - 4, x + 255, y); g.stroke(); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 4); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const f = new T.Mesh(new T.PlaneGeometry(11, 9).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: t })); f.position.set(5.5, -.001, -4.5); f.receiveShadow = true; scene.add(f);
  const mat = new T.Mesh(new T.CircleGeometry(1.15, 40).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#8fd0c0', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); mat.position.set(5.5, .0022, -3.6); mat.receiveShadow = true; scene.add(mat);
  const mat2 = new T.Mesh(new T.RingGeometry(.85, .95, 40).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#fff6df', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 })); mat2.position.set(5.5, .0029, -3.6); mat2.receiveShadow = true; scene.add(mat2);
}

// 하늘
const sky = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, top: { value: new T.Color() }, mid: { value: new T.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,mid,uFog,uSunC,uSun;uniform float uNight,uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(uFog,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.12,.75,h));float s=max(dot(v,uSun),0.);c+=uSunC*(pow(s,7.)*.28+pow(s,900.)*3.*(1.-uNight*.6));
vec2 q=v.xz/(h+.12)*1.6+uT*.006;float cl=vn(q*1.3)*.55+vn(q*3.1)*.3+vn(q*7.)*.15;c=mix(c,mix(vec3(1.),uSunC,.35)*(1.-.72*uNight),smoothstep(.52,.85,cl)*.6*smoothstep(.02,.2,h));
vec2 st=floor(v.xz/(h+.35)*130.);float k=h21(st);c+=step(.9945,k)*uNight*smoothstep(.05,.3,h)*(.5+.5*sin(uT*2.+k*900.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const TOD = [ // [t, 위, 가운데, 지평선, 빛, 빛 세기, 하늘빛 세기, 높이, 밤]
  [0, '#0b1550', '#2f3f9c', '#7d6cc0', '#c0caff', 3.0, 1.2, .72, 1],
  [.42, '#0a1148', '#2c3292', '#7257ad', '#b6c0ff', 2.9, 1.15, .6, 1],
  [.66, '#1f2370', '#6a4f9e', '#dd9188', '#ffc0a0', 3.3, 1.2, .42, .85],
  [.84, '#4a4fa8', '#f0907e', '#ffb877', '#ffb35e', 5.2, 1.0, .3, .5],
  [1, '#5b86d8', '#ffc39a', '#ffdcae', '#ffcf8a', 5.6, 1.15, .42, .15]].map(a => a.map((v, i) => i > 0 && i < 5 ? new T.Color(v) : v));
const tc = new T.Color();
function setTOD(t) {
  let i = 0; while (i < TOD.length - 2 && t > TOD[i + 1][0]) i++; const a = TOD[i], b = TOD[i + 1], k = sm(a[0], b[0], t);
  sky.material.uniforms.top.value.copy(a[1]).lerp(b[1], k); sky.material.uniforms.mid.value.copy(a[2]).lerp(b[2], k); U.uFog.value.copy(a[3]).lerp(b[3], k); U.uSunC.value.copy(a[4]).lerp(b[4], k);
  sun.color.copy(U.uSunC.value); sun.intensity = lerp(a[5], b[5], k); hemi.intensity = lerp(a[6], b[6], k); hemi.color.copy(sky.material.uniforms.mid.value).lerp(tc.set('#8fa6ff'), .38); hemi.groundColor.copy(U.uFog.value).lerp(tc.set('#3c4a9c'), .55);
  const e = lerp(a[7], b[7], k) * PI / 2, az = .75 + t * 1.5; U.uSun.value.set(cos(az) * cos(e), sin(e), sin(az) * cos(e)).normalize(); U.uNight.value = lerp(a[8], b[8], k);
}

// ═════ 물건 종류 준비 ═════
const TY = {}, types = [];
for (const d of DEFS) { // 지오메트리는 한 번만
  d.i = types.length; d.geo = d.f(); const bb = d.geo.boundingBox, sz = bb.getSize(new T.Vector3()); d.sz = [sz.x, sz.y, sz.z]; d.cx = (bb.min.x + bb.max.x) / 2; d.cz = (bb.min.z + bb.max.z) / 2; d.y0 = bb.min.y;
  d.sv = d.s || cbrt(sz.x * sz.y * sz.z); if (d.kid) d.sv = .5; if (!d.unit && !d.land) { DET.lo = true; d.lo = d.f(); DET.lo = false; if (d.lo.attributes.position.count > d.geo.attributes.position.count * .75) d.lo = null; } d.tints = d.tint && d.tint.map(c => new T.Color(c)); types.push(d); TY[d.id] = d;
}
TY.mount.sv = 118; TY.moon.sv = 122; TY.supia.sv = 30; TY.pav.sv = 9.5; TY.water.sv = 34;

// ═════ 세상 만들기 ═════
// 실제 위도·경도 → 게임 좌표(미터). 원점 = 솔안초
const MPD = 1.1915459846293355 * (1527 / 1920) * 256 * 2 ** 17 / 360;
const ll = (la, lo) => { const y = a => Math.log(Math.tan(a * PI / 360 + PI / 4)) * 180 / PI; return [(lo - 126.750852) * MPD, -(y(la) - y(37.485586)) * MPD]; };
let N = 0; const CAP = 26000;
const I = { t: new Uint16Array(CAP), x: new Float32Array(CAP), z: new Float32Array(CAP), y: new Float32Array(CAP), a: new Float32Array(CAP), sx: new Float32Array(CAP), sy: new Float32Array(CAP), sz: new Float32Array(CAP), s: new Float32Array(CAP), hx: new Float32Array(CAP), hz: new Float32Array(CAP), h: new Float32Array(CAP), r: new Float32Array(CAP), st: new Uint8Array(CAP), c: new Float32Array(CAP * 3) };
const LV = [2, 14, 90], grids = LV.map(() => new Map()), gk = (a, b) => (a + 4096) * 8192 + b + 4096;
const byType = [];
function put(id, x, z, a = 0, o = {}) {
  const d = TY[id], i = N++; const k = o.k || 1, sx = o.sx || k, sy = o.sy || k, sz = o.sz || k;
  I.t[i] = d.i; I.x[i] = x; I.z[i] = z; I.y[i] = o.y || 0; I.a[i] = a; I.sx[i] = sx; I.sy[i] = sy; I.sz[i] = sz;
  I.hx[i] = d.sz[0] * sx / 2; I.hz[i] = d.sz[2] * sz / 2; I.h[i] = d.sz[1] * sy; I.s[i] = d.unit ? cbrt(sx * sy * sz) : d.sv * cbrt(sx * sy * sz); I.r[i] = hypot(I.hx[i], I.hz[i]); I.st[i] = 0;
  const c = o.c || (d.tints ? d.tints[floor(random() * d.tints.length)] : null); I.c[i * 3] = c ? c.r : 1; I.c[i * 3 + 1] = c ? c.g : 1; I.c[i * 3 + 2] = c ? c.b : 1;
  const l = I.r[i] < 1.5 ? 0 : I.r[i] < 12 ? 1 : 2, g = grids[l], key = gk(floor(x / LV[l]), floor(z / LV[l])); let arr = g.get(key); if (!arr) g.set(key, arr = []); arr.push(i); byType[d.i].push(i); return i;
}
const BC = ['#e9dfd0', '#dfe6ee', '#f0e3cf', '#d9dfe6', '#ead6c6', '#e3e8dc', '#f1ead9'].map(c => new T.Color(c)), VC = ['#c98b6b', '#d8b18a', '#b97a62', '#d9cdbd', '#c7b9a6', '#e0c9a6', '#a9786a'].map(c => new T.Color(c)), SC = ['#d6dde6', '#e6d5c3', '#c6d3de', '#e9e2d6', '#cfc6c0'].map(c => new T.Color(c));
let LANDS = [], landIdx = {}, moonI = -1, moonPos = [0, 0];
function buildWorld(seed) {
  N = 0; grids.forEach(g => g.clear()); byType.length = 0; types.forEach(() => byType.push([])); LANDS = []; landIdx = {};
  const r = rng(seed), rr = (a, b) => a + r() * (b - a), pick = a => a[floor(r() * a.length)], rot = () => r() * TAU;
  // ── 교실 (x 0~11, z -9~0) 남쪽이 운동장으로 열려 있음
  const scat = (ids, n, x0, x1, z0, z1, o = {}) => { for (let i = 0; i < n; i++) { let x, z, t = 0; do { x = rr(x0, x1); z = rr(z0, z1); } while (hypot(x - 5.5, z + 3.6) < .17 && t++ < 9); put(pick(ids), x, z, rot(), o); } };
  const S1 = ['gonggi', 'marble', 'crayon', 'clip', 'eraser', 'pencil', 'candy'];
  for (let i = 0; i < 46; i++) { const a = rot(), d = .2 + r() * 1.5; put(pick(S1), 5.5 + cos(a) * d, -3.6 + sin(a) * d, rot()); }
  scat(S1, 120, .5, 10.5, -7.6, -.4); scat(['glue', 'ddakji', 'tangerine', 'milk', 'scissors', 'ruler', 'origami', 'castanet'], 85, .5, 10.5, -7.6, -.3);
  scat(['book', 'pcase', 'shoe', 'cup', 'bottle', 'recorder', 'tambourine', 'tissue'], 62, .5, 10.5, -7.7, -.3); scat(['teddy', 'globe', 'ballc', 'plant', 'bin', 'broom'], 15, .7, 10.3, -7.7, -.5);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = 1.5 + i * 2, z = -6.1 + j * 4.3, c = hypot(x - 5.5, z + 3.6) < 1.3; if (c) continue; put('desk', x + rr(-.1, .1), z, rr(-.1, .1)); put('chair', x + rr(-.1, .1), z + .52, PI + rr(-.3, .3)); if (r() < .9) put('bag', x + .5, z + rr(-.1, .5), rot()); }
  for (let i = 0; i < 5; i++) put('bag', rr(1, 10), rr(-7, -1), rot());
  put('board', 5.5, -8.75, 0); put('tdesk', 8.6, -7.9, .15); put('tv', 2.3, -8.5, .2); put('locker', .35, -3, PI / 2); put('locker', .35, -4.7, PI / 2); put('locker', 10.65, -4.4, -PI / 2); put('piano', 10.5, -6.6, -PI / 2);
  for (let i = 0; i < 4; i++) { put('wall', 1.45 + i * 2.72, -9.06, 0); } for (let i = 0; i < 3; i++) { put('wall', -.06, -7.6 + i * 2.72, PI / 2); put('wall', 11.06, -7.6 + i * 2.72, PI / 2); }
  put('tongtong', 7.1, -2.5, .4); put('k_teacher', 7.5, -7.1, .2);
  // ── 학교 건물 (실제 모양처럼 ㄴ자)
  const sc = new T.Color('#f3dfc2'); for (let i = 0; i < 5; i++) put('school', -24 + i * 18.2, -26, 0, { sx: 17.6, sy: i == 1 ? 21 : 17, sz: 22, c: sc }); for (let i = 0; i < 2; i++) put('school', -22, 1 + i * 18, 0, { sx: 24, sy: 13, sz: 17, c: sc });
  // ── 친구들 (고른 친구는 눈덩이 위에)
  const spots = [[4, 4.2], [8.8, 5], [14, 2.5], [18, 9], [12, 12], [24, 5], [30, 14]]; KIDS.filter(k => k.id !== save.kid).forEach((k, i) => put('k_' + k.id, spots[i][0], spots[i][1], rr(-.5, .5)));
  put('dungi', 10.5, 7.5, 2);
  // ── 운동장
  scat(['snowb', 'glove', 'soccer', 'snowb', 'book', 'bottle', 'shoe', 'tangerine'], 70, -4, 32, .8, 24); scat(['snowb', 'soccer', 'basket', 'cone', 'sled', 'kick', 'ballc'], 62, -6, 46, 2, 38); scat(['bike', 'snowman', 'kick', 'sled', 'hydrant', 'dog', 'cat', 'bench'], 46, -6, 64, 4, 50); scat(['pigeon'], 24, 4, 50, 6, 44);
  put('slide', 20, 18, .6); put('swing', 30, 8, .2); put('jungle', 11, 20, .3); put('seesaw', 25, 24, 1); put('seesaw', 4, 15, .4); put('goal', 15, 36, PI / 2); put('goal', 57, 26, -PI / 2); put('hoop', 42, 4, 0); put('hoop', 52, 6, .3); put('flag', 38, -9, 0); put('snowman', 7, 9, .2); put('slide', 46, 42, 2);
  for (let i = 0; i < 26; i++) { const t = i / 26; put(pick(['tree', 'pine', 'tree', 'pine2']), t < .5 ? -5 + t * 150 : 69 + rr(-2, 2), t < .5 ? 51 + rr(-2, 2) : 50 - (t - .5) * 112, rot(), { k: rr(.7, 1.15) }); }
  put('xmas', 30, 46, 0); scat(['bench', 'vending', 'mailbox', 'moto', 'person1', 'person2', 'sign', 'snack'], 24, 0, 66, 38, 58); put('sbus', 52, 50, PI / 2 + .1); put('food', 30, 56, PI / 2); put('car1', 60, 36, .1); put('car2', 60, 30, 0); put('car3', 63, 18, .1);
  // ── 부천: 실제 건물·길
  const lm = [['songnae', 37.48835, 126.75275, -.1, 62], ['jungdong', 37.48635, 126.76405, .06, 60], ['bucheonst', 37.4842, 126.7812, .13, 62], ['cityhall', 37.50352, 126.76604, .14, 75], ['dept', 37.5043, 126.76206, .14, 66], ['hospital', 37.49845, 126.76285, .14, 60], ['supia', 37.5046, 126.7471, .3, 44], ['water', 37.49984, 126.74425, .9, 64], ['pav', 37.49945, 126.7668, 0, 14], ['mount', 37.4775, 126.7605, 0, 175]];
  const keep = []; for (const [id, la, lo, a, rad] of lm) { const [x, z] = ll(la, lo); keep.push([x, z, rad]); const i = put(id, x, z, a); LANDS.push(i); landIdx[id] = i; }
  const clear = (x, z, m = 0) => keep.every(k => hypot(x - k[0], z - k[1]) > k[2] + m);
  for (const [x, z, w, d, a, resi] of CITY.b) {
    if (!clear(x, z, min(w, 40) / 2)) continue; const q = -a * PI / 180, el = w / d, ar = w * d;
    if (resi && el > 1.7 && w > 20) put('apt', x, z, q, { sx: w, sz: max(d, 10), sy: rr(38, 66), c: pick(BC) });
    else if (resi && ar > 260) put('apt', x, z, q, { sx: w, sz: d, sy: rr(40, 72), c: pick(BC) });
    else if (ar > 1500) put('mart', x, z, q, { sx: w, sz: d, sy: rr(16, 30), c: pick(SC) });
    else if (ar > 380) put(r() < .5 ? 'tower' : 'mart', x, z, q, { sx: w, sz: d, sy: rr(18, 46), c: pick(SC) });
    else if (ar > 150) put('shop', x, z, q, { sx: w, sz: d, sy: rr(8, 17), c: pick(SC) });
    else put('villa', x, z, q, { sx: w, sz: d, sy: rr(7, 12), c: pick(VC) });
  }
  const yard = (x, z) => x > -45 && x < 70 && z > -48 && z < 60;
  for (const [x, z, a] of CITY.f) { if (!clear(x, z, 4) || yard(x, z)) continue; const q = -a * PI / 180, v = r(); if (v < .12) continue; if (v < .3) put('shop', x, z, q, { sx: rr(8, 11), sz: rr(7, 9), sy: rr(3.6, 7), c: pick(SC) }); else put('villa', x, z, q, { sx: rr(9, 13), sz: rr(8, 11.5), sy: rr(7, 12.5), c: pick(VC) }); }
  const CAR = ['car1', 'car1', 'car2', 'car3', 'car4', 'car1', 'taxi', 'truck', 'bus1', 'bus2', 'police', 'food', 'sbus', 'moto'];
  for (const [x, z, a] of CITY.cars) if (!yard(x, z) && clear(x, z, -12)) put(pick(CAR), x, z, -a * PI / 180 + PI / 2 + (r() < .5 ? PI : 0));
  const near = (x, z) => hypot(x - 30, z - 10) < 420, ED = ['tree', 'pine', 'lamp', 'tree', 'lamp', 'signal', 'stop', 'pine2', 'tree'], EN = ['tree', 'person1', 'person2', 'bench', 'vending', 'mailbox', 'snack', 'grandma', 'moto', 'sign', 'lamp', 'bike', 'pine', 'hydrant', 'snowman', 'cat', 'food'];
  for (const [x, z] of CITY.edge) if (!yard(x, z) && clear(x, z, -12)) { const nr = near(x, z); if (!nr && r() < .35) continue; put(pick(nr ? EN : ED), x, z, rot(), { k: 1 }); if (nr) put(pick(EN), x + rr(-3, 3), z + rr(-3, 3), rot()); }
  for (const [x, z, w] of CITY.park) if (clear(x, z, -25)) put(r() < .03 ? 'xmas' : w ? pick(['pine', 'pine2', 'tree']) : pick(['tree', 'pine', 'tree', 'bench', 'snowman']), x, z, rot(), { k: rr(.9, 1.7) });
  // 전철
  const ta = ll(37.4877, 126.7528), tb = ll(37.48678, 126.76397), tcc = ll(37.48411, 126.78273); const tr = (A, B2, t0, n, off) => { const dx = B2[0] - A[0], dz = B2[1] - A[1], L = hypot(dx, dz); for (let i = 0; i < n; i++) { const t = t0 + i * 20.2 / L; put('train', A[0] + dx * t - dz / L * off, A[1] + dz * t + dx / L * off, Math.atan2(dx, dz)); } };
  tr(ta, tb, .12, 8, 5); tr(ta, tb, .5, 8, -5); tr(tb, tcc, .1, 8, 4); tr(tb, tcc, .5, 8, -5);
  const mp = ll(37.5003, 126.76535); moonPos = mp; moonI = put('moon', mp[0], mp[1], 0); I.st[moonI] = 9;
  grids.forEach(() => { });
}

// ═════ 인스턴스 그리기 ═════
const meshes = [], tm = new T.Matrix4(), tq = new T.Quaternion(), tv = new T.Vector3(), ts = new T.Vector3(), UP = new T.Vector3(0, 1, 0), ccol = new T.Color();
const mkInst = (geo, n, glow) => { const m = new T.InstancedMesh(geo, MAT, n); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.castShadow = !glow; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.ns = 0; m.onBeforeShadow = () => { m._c = m.count; m.count = m.ns; }; m.onAfterShadow = () => { m.count = m._c; }; scene.add(m); return m; };
function makeMeshes() {
  meshes.forEach(p => p && p.forEach(m => m && (scene.remove(m), m.dispose()))); meshes.length = 0;
  types.forEach((d, i) => { const n = byType[i].length; meshes.push(n ? [mkInst(d.geo, n, d.glow), d.lo ? mkInst(d.lo, n, d.glow) : null] : null); });
}
// 가까운 것만 그림자, 먼 것은 간단한 모양으로 → 패드에서도 가볍게
function wr(m, M, i, shd) { let n = m.count++; const a = m.instanceMatrix.array, c = m.instanceColor.array; if (shd) { const k = m.ns++; if (k !== n) { a.copyWithin(n * 16, k * 16, k * 16 + 16); c.copyWithin(n * 3, k * 3, k * 3 + 3); } n = k; } M.toArray(a, n * 16); c[n * 3] = I.c[i * 3]; c[n * 3 + 1] = I.c[i * 3 + 1]; c[n * 3 + 2] = I.c[i * 3 + 2]; }
function fillType(ti, D) {
  const mm = meshes[ti]; if (!mm) return; const d = types[ti], L = byType[ti], bx = ball.x, bz = ball.z, hi = mm[0], lo = mm[1]; hi.count = hi.ns = 0; if (lo) lo.count = lo.ns = 0;
  const vis = quality.vis, lod = quality.lod, sr = quality.sh ? camS.d * 2.5 : -1e9, camx = cam.position.x, camz = cam.position.z, fx = cam.userData.fx, fz = cam.userData.fz, th = Math.tan(cam.fov * PI / 360) * cam.aspect * 1.25 + .12;
  for (let j = 0; j < L.length; j++) {
    const i = L[j]; if (I.st[i]) { if (I.st[i] === 1) { L[j] = L[L.length - 1]; L.pop(); j--; } continue; }
    const s = I.s[i]; if (s < D * .016) { I.st[i] = 1; continue; }
    const dx = I.x[i] - bx, dz = I.z[i] - bz, q2 = dx * dx + dz * dz, rad = max(13, s * vis) + I.r[i] + D; if (q2 > rad * rad) continue;
    const cx = I.x[i] - camx, cz = I.z[i] - camz, f = cx * fx + cz * fz, sd = abs(cx * fz - cz * fx), sh = sr + I.r[i] + I.h[i] * 1.5, shd = sh > 0 && q2 < sh * sh && s > D * .03;
    if (!shd && (f < -I.r[i] || sd > max(0, f) * th + I.r[i] * 1.3 + D)) continue;
    let y = I.y[i], a = I.a[i]; if (d.move && s > D * .05) { const ph = G.T * 5 + i * 1.7; if (d.move === 2) { y += abs(sin(ph * .8)) * .1; a += sin(ph * .4) * .25; } else { a += sin(ph * .13) * .6; y += abs(sin(ph)) * .02 * s; } }
    tq.setFromAxisAngle(UP, a); tm.compose(tv.set(I.x[i], y, I.z[i]), tq, ts.set(I.sx[i], I.sy[i], I.sz[i])); wr(lo && I.s[i] < hypot(cx, cz, cam.position.y) * lod * (d.kid ? .6 : 1) ? lo : hi, tm, i, shd);
  }
  for (const m of mm) if (m) { m.visible = m.count > 0; if (!m.visible) continue; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, m.count * 3); m.instanceColor.needsUpdate = true; }
}
let ftick = 0;
function fillAll(D, force) { ftick++; for (let t = 0; t < types.length; t++) { const d = types[t]; if (force || (t + ftick) % (d.move && d.sv > D * .05 ? 2 : 7) === 0) fillType(t, D); } }

// ═════ 눈덩이 ═════
const ball = { x: 5.5, z: -3.6, vx: 0, vz: 0, R: D0 / 2, V: 0, q: new T.Quaternion() };
const bg = new T.Group(); scene.add(bg);
const bGeo = (() => { const g = new T.IcosahedronGeometry(1, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = sin(x * 5.1 + 1) * sin(y * 4.3 + 2) * sin(z * 4.7) * .045 + sin(x * 13 + y * 7) * sin(z * 11 - y * 9) * .02 + sin(x * 29 + z * 23) * sin(y * 31 - x * 17) * .008; p.setXYZ(i, x * (1 + n), y * (1 + n), z * (1 + n)); } const v = g.attributes.position.array, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2], l = hypot(x, y, z); nn.setXYZ(i, x / l, y / l, z / l); } return g; })();
const bMat = new T.MeshLambertMaterial({ color: '#f3f7ff' });
bMat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${UH}varying vec3 vO;${NOISE}`).replace('#include <color_fragment>', `float bn=vn3(vO*7.)*.5+vn3(vO*17.)*.32+vn3(vO*41.)*.18;diffuseColor.rgb*=mix(vec3(.72,.79,.95),vec3(1.),smoothstep(.2,.7,bn));diffuseColor.rgb*=.74+.26*smoothstep(-.9,.5,(vWp.y-uBall.y)/uR);`).replace('#include <normal_fragment_maps>', `{float e=.03;float a=vn3(vO*8.)+.35*vn3(vO*19.);vec3 g=vec3(vn3((vO+vec3(e,0,0))*8.)+.35*vn3((vO+vec3(e,0,0))*19.)-a,vn3((vO+vec3(0,e,0))*8.)+.35*vn3((vO+vec3(0,e,0))*19.)-a,vn3((vO+vec3(0,0,e))*8.)+.35*vn3((vO+vec3(0,0,e))*19.)-a);normal=normalize(normal-normalMatrixF*g*uR*1.25);}`).replace('#include <opaque_fragment>', `{vec3 V=normalize(cameraPosition-vWp);vec3 wn=normalize(vWp-uBall);float fr=pow(1.-max(dot(V,wn),0.),2.5);outgoingLight+=uFog*fr*.3+diffuseColor.rgb*mix(vec3(.3,.26,.3),vec3(.3,.35,.62),uNight)*max(dot(V,wn),0.)*.5;float sp=step(.985,h31(floor(vO*70.)));outgoingLight+=sp*uSunC*.35*max(dot(wn,uSun),0.);}\n#include <opaque_fragment>`).replace('varying vec3 vO;', 'varying vec3 vO;uniform mat3 normalMatrix;\n#define normalMatrixF normalMatrix\n'); };
const bm = new T.Mesh(bGeo, bMat); bm.castShadow = true; bm.receiveShadow = true; bg.add(bm);
const SCAP = 64; const stuckM = new Map(); let stuck = [];
function stickMesh(ti) { let m = stuckM.get(ti); if (!m) { m = new T.InstancedMesh(types[ti].geo, MATS, SCAP); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(SCAP * 3).fill(1), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; bg.add(m); stuckM.set(ti, m); } return m; }
function clearStuck() { stuckM.forEach(m => { bg.remove(m); m.dispose(); }); stuckM.clear(); stuck = []; }
const q1 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
function stick(i) {
  const d = types[I.t[i]], Rr = ball.R; v1.set(I.x[i] - ball.x, I.y[i] + I.h[i] / 2 - Rr, I.z[i] - ball.z); const L = v1.length() || 1; v1.divideScalar(L);
  const kk = d.id === 'mount' ? .5 : d.id === 'moon' ? .75 : I.s[i] > Rr * .5 ? .84 : 1, half = min(I.hx[i], I.hz[i], I.h[i] / 2) * kk, want = clamp(L, Rr * .78, Rr * .9 + half * .5);
  q1.copy(ball.q).invert(); tq.setFromAxisAngle(UP, I.a[i]);
  const dirL = v1.clone().applyQuaternion(q1), rot = q1.clone().multiply(tq); // 가운데가 dirL*want에 오도록 기준점 보정
  const off = new T.Vector3(d.cx * I.sx[i], I.h[i] / 2 + d.y0 * I.sy[i], d.cz * I.sz[i]).multiplyScalar(kk).applyQuaternion(rot); const p = dirL.clone().multiplyScalar(want).sub(off), from = dirL.clone().multiplyScalar(L).sub(off);
  const c = new T.Color(I.c[i * 3], I.c[i * 3 + 1], I.c[i * 3 + 2]);
  stuck.push({ t: I.t[i], p, from, rot, sc: new T.Vector3(I.sx[i] * kk, I.sy[i] * kk, I.sz[i] * kk), c, s: I.s[i], top: want + max(I.hx[i], I.hz[i], I.h[i] / 2) * .9, age: 0, star: d.star });
}
function updStuck(dt) {
  const Rr = ball.R, cnt = new Map(); let j = 0;
  for (const s of stuck) { s.age += dt; if (s.top < Rr * 1.0 || s.s < Rr * .035) continue; stuck[j++] = s; } stuck.length = j;
  const lim = quality.stuck; if (stuck.length > lim) { stuck.sort((a, b) => b.s - a.s); stuck.length = lim; }
  stuckM.forEach((m, t) => cnt.set(t, 0));
  for (const s of stuck) { const m = stickMesh(s.t), n = cnt.get(s.t) || 0; if (n >= SCAP) continue; cnt.set(s.t, n + 1); const k = min(1, s.age / .16), e = k < 1 ? k * k * (3 - 2 * k) : 1; v2.copy(s.from).lerp(s.p, e); const pop = s.age < .32 ? 1 + .16 * sin(min(1, s.age / .32) * PI) : 1; tm.compose(v2, s.rot, ts.copy(s.sc).multiplyScalar(pop)); m.setMatrixAt(n, tm); m.setColorAt(n, s.c); }
  stuckM.forEach((m, t) => { const n = cnt.get(t) || 0; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } });
}

// 위에서 굴리는 친구
let rider = null; const PM = itemMat({ stuck: 1 });
function makeRider() {
  if (rider) scene.remove(rider); const k = KIDS.find(k => k.id === save.kid) || KIDS[0]; rider = new T.Group(); const body = new T.Mesh(kidGeo(k, { legs: false }), PM); body.castShadow = true; rider.add(body); rider.userData.body = body; rider.userData.legs = [];
  const lg = new T.Group(); rider.add(lg);
  for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * .085, .35, 0); const col = (g, c) => { const n = g.attributes.position.count, cc = new T.Color(c), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A[i * 3] = cc.r; A[i * 3 + 1] = cc.g; A[i * 3 + 2] = cc.b; } g.setAttribute('color', new T.BufferAttribute(A, 3)); g.setAttribute('aW', new T.BufferAttribute(new Float32Array(n), 1)); return g; }; const l = new T.Mesh(col(new T.CylinderGeometry(.065, .06, .28, 10).translate(0, -.13, 0), '#4b5a86'), PM), f = new T.Mesh(col(new T.SphereGeometry(.07, 10, 8).scale(.9, .75, 1.5).translate(0, -.29, .03), '#f3ece2'), PM); l.castShadow = f.castShadow = true; a.add(l, f); lg.add(a); rider.userData.legs.push(a); }
  scene.add(rider);
}

// 지나간 자국
const TN = 260, trail = { p: [], g: new T.BufferGeometry() };
{ const P = new Float32Array(TN * 6), A = new Float32Array(TN * 4); trail.g.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); trail.g.setAttribute('uv', new T.BufferAttribute(A, 2).setUsage(T.DynamicDrawUsage)); const ix = []; for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); trail.g.setIndex(ix); }
const trM = new T.Mesh(trail.g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { ...U }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying vec3 w;uniform float uR,uNight;uniform vec3 uFog;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){if(w.x>0.&&w.x<11.&&w.z>-9.&&w.z<0.)discard;float e=abs(u.x*2.-1.);float a=smoothstep(1.,.72,e)*.5;float lip=smoothstep(.7,.85,e)*smoothstep(1.,.88,e);vec3 c=mix(mix(vec3(.4,.5,.76),vec3(.09,.12,.36),uNight),mix(vec3(1.),vec3(.4,.46,.85),uNight),lip);a=max(a,lip*.5)*u.y*(1.-.5*uNight);gl_FragColor=vec4(c,a);}` })); trM.frustumCulled = false; trM.renderOrder = 1; scene.add(trM);
function updTrail() {
  const P = trail.p, l = P[P.length - 1], Rr = ball.R; if (!l || hypot(ball.x - l[0], ball.z - l[1]) > Rr * .35) { P.push([ball.x, ball.z, Rr]); if (P.length > TN) P.shift(); }
  const a = trail.g.attributes.position.array, u = trail.g.attributes.uv.array, n = P.length; for (let i = 0; i < TN; i++) { const k = min(i, n - 1), c = P[k], A = P[max(0, k - 1)], B = P[min(n - 1, k + 1)]; let dx = B[0] - A[0], dz = B[1] - A[1]; const L = hypot(dx, dz) || 1; dx /= L; dz /= L; const w = c[2] * .62, y = .004 + c[2] * .002; a.set([c[0] - dz * w, y, c[1] + dx * w, c[0] + dz * w, y, c[1] - dx * w], i * 6); const f = min(1, (k) / 60); u.set([0, f, 1, f], i * 4); }
  trail.g.attributes.position.needsUpdate = true; trail.g.attributes.uv.needsUpdate = true; trail.g.setDrawRange(0, max(0, (n - 1) * 6));
}

// 눈 내리기 + 눈가루
const SN = 420, snowG = new T.BufferGeometry(), snowP = new Float32Array(SN * 3); for (let i = 0; i < SN * 3; i++) snowP[i] = random(); snowG.setAttribute('position', new T.BufferAttribute(snowP, 3));
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const snowPts = new T.Points(snowG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, c: { value: new T.Vector3() }, k: { value: 1 }, px: { value: 1 }, map: { value: dotTex } }, vertexShader: 'uniform float uT,k,px;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=p.y-uT*.085*(.6+position.x*.7);p.x+=sin(uT*.7+position.z*20.)*.02;vec3 b=c/k;p=fract(p-b)-.5;vec4 v=viewMatrix*vec4((p+b)*k,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*.0075*k*(.5+position.z)/-v.z,1.,26.);a=smoothstep(.5,.3,length(p))*smoothstep(.02*k,.1*k,-v.z);}', fragmentShader: 'uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(vec3(.9,.94,1.2),texture2D(map,gl_PointCoord).a*a*.7);}' })); snowPts.frustumCulled = false; snowPts.renderOrder = 5; scene.add(snowPts);
const PN = 90, puffs = [], puffG = new T.BufferGeometry(); puffG.setAttribute('position', new T.BufferAttribute(new Float32Array(PN * 3), 3)); puffG.setAttribute('s', new T.BufferAttribute(new Float32Array(PN * 2), 2)); puffG.setAttribute('color', new T.BufferAttribute(new Float32Array(PN * 3).fill(1), 3));
const puffM = new T.Points(puffG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, map: { value: dotTex } }, vertexShader: 'attribute vec2 s;attribute vec3 color;uniform float px;varying float a;varying vec3 c;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(px*s.x/-v.z,180.);a=s.y;c=color;}', fragmentShader: 'uniform sampler2D map;varying float a;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a*a);}' })); puffM.frustumCulled = false; puffM.renderOrder = 6; scene.add(puffM);
let pi = 0; function puff(x, y, z, n, k, col) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = k * (1 + random() * 2); puffs[pi = (pi + 1) % PN] = { x, y, z, vx: cos(a) * v, vy: k * (1.2 + random() * 2.4), vz: sin(a) * v, l: 1, k: k * (.35 + random() * .5), c: col || [1, 1, 1] }; } }
function updPuff(dt) { const p = puffG.attributes.position.array, s = puffG.attributes.s.array, c = puffG.attributes.color.array; for (let i = 0; i < PN; i++) { const f = puffs[i]; if (!f || f.l <= 0) { s[i * 2] = s[i * 2 + 1] = 0; continue; } f.l -= dt * 1.7; f.vy -= f.k * 9 * dt; f.x += f.vx * dt; f.y = max(0, f.y + f.vy * dt); f.z += f.vz * dt; p[i * 3] = f.x; p[i * 3 + 1] = f.y; p[i * 3 + 2] = f.z; s[i * 2] = f.k; s[i * 2 + 1] = clamp(f.l * 1.4, 0, .9); c.set(f.c, i * 3); } puffG.attributes.position.needsUpdate = puffG.attributes.s.needsUpdate = puffG.attributes.color.needsUpdate = true; }

// 이름표
const tags = [], tagS = new T.Scene();
function mkTag(i, txt, kid) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '900 44px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; const w = g.measureText(txt).width + 46; c.width = w; c.height = 74; g.font = '900 44px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; g.fillStyle = kid ? 'rgba(255,93,140,.94)' : 'rgba(24,44,92,.86)'; g.beginPath(); g.roundRect(2, 2, w - 4, 70, 35); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 39); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false })); s.userData = { i, w: w / 74, kid }; s.renderOrder = 8; tagS.add(s); tags.push(s); }
function makeTags() { tags.forEach(s => { tagS.remove(s); s.material.map.dispose(); s.material.dispose(); }); tags.length = 0; for (const t of ['k_teacher', 'tongtong', 'dungi', ...KIDS.map(k => 'k_' + k.id)]) for (const i of byType[TY[t].i]) mkTag(i, TY[t].n, 1); for (const i of LANDS) mkTag(i, types[I.t[i]].n, 0); mkTag(moonI, '달 !', 1); }
function updTags(D) { for (const s of tags) { const u = s.userData, i = u.i; if (I.st[i] || G.ph === 'end') { s.visible = false; continue; } const d = hypot(I.x[i] - ball.x, I.z[i] - ball.z), lim = i === moonI ? 1e5 : u.kid ? min(14 + D * 6, 42) : D < 5 ? 0 : 500 + D * 16; s.visible = d < lim && (u.kid || D > 5); if (!s.visible) continue; const k = .036 * clamp(1.25 - d / lim * .5, .6, 1.2); s.scale.set(k * u.w, k, 1); s.position.set(I.x[i], I.h[i] + I.y[i] + (u.kid && i !== moonI ? .22 : 8), I.z[i]); } }

// ═════ 화질 ═════
const QL = [
  { dpr: 2, ms: 4, ao: 1, sh: 2048, vis: 95, stuck: 230, lod: .035 }, { dpr: 1.75, ms: 4, ao: 1, sh: 2048, vis: 88, stuck: 200, lod: .045 }, { dpr: 1.5, ms: 4, ao: 1, sh: 2048, vis: 80, stuck: 180, lod: .055 },
  { dpr: 1.3, ms: 2, ao: 1, sh: 1024, vis: 68, stuck: 150, lod: .08 }, { dpr: 1.1, ms: 2, ao: 0, sh: 1024, vis: 56, stuck: 110, lod: .12 }, { dpr: .9, ms: 0, ao: 0, sh: 512, vis: 46, stuck: 80, lod: .18 }];
let RTdirty = 1; let ql = clamp(save.lv2 | 0, 0, 5), quality = QL[ql];
function setQ(i) { ql = clamp(i, 0, 5); quality = QL[ql]; if (save.q === 'auto') save.lv2 = ql; sun.castShadow = quality.sh > 0; if (quality.sh && sun.shadow.mapSize.x !== quality.sh) { sun.shadow.mapSize.set(quality.sh, quality.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } fit(); }
function fit() { RTdirty = 1; const w = innerWidth, h = innerHeight; R.setPixelRatio(min(devicePixelRatio || 1, quality.dpr)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h > 1 ? 50 : 62; cam.updateProjectionMatrix(); const px = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360)); snowPts.material.uniforms.px.value = px; puffM.material.uniforms.px.value = px; }
addEventListener('resize', fit);
// 느릴 때도(초당 5장이라도) 반드시 내려가는 자동 화질
let fa = .016, fn = 0, ups = 0; const fps = { v: 60 };
function autoQ(raw) { if (raw > .25 || G.T < (G.qh || 2.5)) return; fa += (raw - fa) * .08; fn++; fps.v = 1 / fa; if (save.q !== 'auto' || G.ph !== 'play' && G.ph !== 'title') return; if (fn < (fa > .045 ? 14 : 45)) return; fn = 0; if (fa > .028 && ql < 5) { setQ(ql + (fa > .06 ? 2 : 1)); fa = .018; G.qh = G.T + 1; ups = 99; } else if (fa < .0178 && ql > 0 && ups < 2 && G.ph === 'title') { ups++; setQ(ql - 1); } }
function setMode(m) { save.q = m; if (m === 'hi') setQ(0); else if (m === 'fast') setQ(4); else { ups = 0; setQ(2); } store(); ui(); }

// ═════ 소리 ═════
const A = { cx: null, m: null };
function audio() { if (A.cx) { A.cx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.cx = new C(); A.fx = c.createGain(); A.fx.gain.value = .5; A.mu = c.createGain(); A.mu.gain.value = save.mus ? .2 : 0; const cp = c.createDynamicsCompressor(); A.fx.connect(cp); A.mu.connect(cp); cp.connect(c.destination); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .86 + (random() * 2 - 1) * .3; d[i] = l; } A.nb = b; const s = c.createBufferSource(); s.buffer = b; s.loop = true; A.rf = c.createBiquadFilter(); A.rf.type = 'lowpass'; A.rf.frequency.value = 600; A.rg = c.createGain(); A.rg.gain.value = 0; s.connect(A.rf).connect(A.rg).connect(A.fx); s.start(); A.next = c.currentTime + .1; A.st = 0; }
const sfxOn = () => A.cx && save.sfx;
function tone(f, t, d, v, ty = 'sine', f2, out) { const c = A.cx, o = c.createOscillator(), g = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(g).connect(out || A.fx); o.start(t); o.stop(t + d + .02); }
function nois(t, d, v, f, ty = 'bandpass') { const c = A.cx, s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = A.nb; q.type = ty; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(q).connect(g).connect(A.fx); s.start(t, random() * .5, d + .05); }
const SCL = [0, 2, 4, 7, 9]; let lastP = 0;
function sPick(s, D, combo) { if (!sfxOn()) return; const t = A.cx.currentTime; if (t - lastP < .035) return; lastP = t; const n = combo % 15, f = 392 * 2 ** ((SCL[n % 5] + 12 * floor(n / 5)) / 12); tone(f, t, .16, .2, 'triangle', f * 1.5); tone(f * 2, t + .02, .1, .06); if (s > D * .25) { tone(150, t, .22, .5, 'sine', 55); nois(t, .18, .5, 900); } }
function sGiggle() { if (!sfxOn()) return; const t = A.cx.currentTime; for (let i = 0; i < 6; i++) { const f = 620 + random() * 260 - i * 22; tone(f, t + i * .085, .075, .2, 'triangle', f * 1.28); } }
function sBump() { if (!sfxOn()) return; const t = A.cx.currentTime; tone(110, t, .18, .5, 'sine', 60); nois(t, .1, .35, 400); }
function sUp() { if (!sfxOn()) return; const t = A.cx.currentTime;[0, 4, 7, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .08, .35, .2, 'triangle')); }
// 배경음악: 직접 만든 오르골 겨울 노래
const MEL = [7, , 12, , 11, 9, 7, , 4, , 7, , 9, , , , 5, , 9, , 12, , 11, 9, 7, , 4, , 2, , , , 4, , 7, , 12, , 14, 12, 11, , 9, , 7, , , , 9, , 11, , 12, , 9, 7, 4, , 2, , 0, , , ,], CH = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2], [0, 4, 7], [-5, -1, 2], [-7, -3, 0], [0, 4, 7]];
function music() { if (!A.cx || !save.mus || A.cx.state !== 'running') return; const c = A.cx; if (A.next < c.currentTime - .5) A.next = c.currentTime + .05; while (A.next < c.currentTime + .25) { const t = A.next, i = A.st % 64, fast = G.ph === 'play' && G.left < 30, sp = fast ? .128 : .155; const h = n => 261.6 * 2 ** (n / 12); const m = MEL[i]; if (m !== undefined) { tone(h(m + 12), t, .7, .42, 'sine', 0, A.mu); tone(h(m + 24), t, .35, .12, 'sine', 0, A.mu); } const ch = CH[i >> 3]; if (i % 8 === 0) tone(h(ch[0] - 12), t, .7, .55, 'triangle', 0, A.mu); if (i % 4 === 2) { tone(h(ch[1]), t, .22, .2, 'triangle', 0, A.mu); tone(h(ch[2]), t, .22, .2, 'triangle', 0, A.mu); } if (G.ph === 'play' && i % 2 === 0) tone(7200, t, .03, .05, 'square', 0, A.mu); A.next += sp; A.st++; } }

// ═════ 게임 ═════
const G = { ph: 'load', T: 0, left: TIME, el: 0, yaw: 0, dash: 1, combo: 0, ct: 0, got: {}, n: 0, kids: [], lands: [], maxR: .6, ev: [], bump: 0, endT: 0, lastBump: -9 };
const inp = { x: 0, y: 0, dash: 0, look: 0 }; const keys = {};
const STAGE = [[.3, '책가방도 붙어요!'], [.95, '친구들도 태우자!'], [2.2, '운동장이 작아졌다!'], [4.5, '자동차도 꿀꺽!'], [9, '버스도 문제없어!'], [18, '빌라가 붙는다!'], [42, '송내동 아파트까지!'], [90, '부천이 내 손안에!'], [MOON_D, '달이 내려왔다! 중앙공원으로!']];
const NEXT = [['책가방', TY.bag.sv / K], ['친구들', .5 / K], ['미끄럼틀', TY.slide.sv / K], ['자동차', TY.car1.sv / K], ['버스', TY.bus1.sv / K], ['빌라', 18], ['아파트', 55], ['송내역', TY.songnae.sv / K], ['부천시청', TY.cityhall.sv / K], ['성주산', TY.mount.sv / K], ['달', MOON_D]];
function reset() {
  save.runs = (save.runs || 0) + 1; buildWorld(save.runs * 77 + 5); lightMap(); makeMeshes(); makeTags(); clearStuck(); makeRider();
  Object.assign(ball, { x: 5.5, z: -3.6, vx: 0, vz: 0, R: D0 / 2 }); ball.q.identity(); Object.assign(G, { left: TIME, el: 0, yaw: 0, dash: 1, combo: 0, ct: 0, got: {}, n: 0, kids: [], lands: [], stg: 0, moon: 0, trainN: 0, endT: 0, kDone: 0 }); trail.p.length = 0; inp.look = 0; camS.d = 0; $('#feed').innerHTML = '';
}
const volOf = s => .42 * s * s * s;
function grow(v) { const Rr = ball.R, V = 4.18879 * Rr ** 3 + v; ball.R = cbrt(V / 4.18879); }
function pickup(i) {
  const d = types[I.t[i]], s = I.s[i], D = ball.R * 2; I.st[i] = 1; stick(i); grow(volOf(min(s, D * .8)) * G_GAIN * (D < .6 ? 1.25 : D > 3 ? .8 : 1)); G.n++; G.combo++; G.ct = 1.1; const fresh = !save.seen[d.id]; G.got[d.id] = (G.got[d.id] || 0) + 1; save.seen[d.id] = (save.seen[d.id] || 0) + 1;
  const Rr = ball.R; if (s > D * .14) puff(I.x[i], min(I.h[i] * .4, Rr), I.z[i], s > D * .35 ? 9 : 4, max(s * .35, Rr * .12)); sPick(s, D, G.combo); if (d.kid) { sGiggle(); G.kids.push(d.n); banner(`<b>${d.n}</b> 합류! 꺄르르~`); } else if (d.land) { G.lands.push(d.n); banner(`<em>${josa(d.n, '을', '를')}</em> 통째로!`); sUp(); }
  else if (d.star && !d.kid) { banner(`<b>${josa(d.n, '이', '가')}</b> 함께해요!`); sGiggle(); }
  if (s > D * .16 || fresh) feed(d, fresh); if (s > D * .3 && navigator.vibrate && save.sfx) try { navigator.vibrate(12); } catch { }
  if (i === moonI) { G.moon = 1; save.moon = 1; G.left = min(G.left, 2.2); banner('<b>달까지 붙였다!!</b>'); }
}
let G_GAIN = 1.65;
const qx = new T.Quaternion(), ax = new T.Vector3();
function step(dt) {
  G.el += dt; G.left -= dt; G.ct -= dt; if (G.ct < 0) G.combo = 0;
  let ix = inp.x, iy = inp.y; const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); if (kx || ky) { const l = hypot(kx, ky); ix = kx / l; iy = ky / l; }
  const D = ball.R * 2, m = min(1, hypot(ix, iy)), dashOn = (inp.dash || keys.Space) && G.dash > .02 && m > .1 && !G.dlock; if (dashOn) G.dash = max(0, G.dash - dt * .42); else G.dash = min(1, G.dash + dt * .3); if (G.dash <= .02) G.dlock = 1; if (G.dash > .3) G.dlock = 0; G.dashing = dashOn;
  G.yaw -= ix * dt * 1.5 * (iy < -.3 ? .6 : 1); // 화면 기준 조종
  const fx = -sin(G.yaw), fz = -cos(G.yaw), wx = fx * iy - fz * ix, wz = fz * iy + fx * ix; const vmax = 4.7 * D ** .8 * (dashOn ? 1.75 : 1), acc = 1 - Math.exp(-dt * 5.5);
  ball.vx += (wx * vmax - ball.vx) * acc; ball.vz += (wz * vmax - ball.vz) * acc;
  const mx = ball.vx * dt, mz = ball.vz * dt, mv = hypot(mx, mz); ball.x += mx; ball.z += mz;
  ball.x = clamp(ball.x, CITY.x0 + 20, CITY.x0 + CITY.w - 20); ball.z = clamp(ball.z, CITY.z0 + 20, CITY.z0 + CITY.h - 20);
  if (mv > 1e-7) { ax.set(mz / mv, 0, -mx / mv); qx.setFromAxisAngle(ax, mv / ball.R); ball.q.premultiply(qx).normalize(); ball.R += min(mv * .0029, ball.R * .03 * dt) + 0; }
  collide(D, dashOn); G.sp = hypot(ball.vx, ball.vz) / (vmax || 1);
  const D2 = ball.R * 2; while (G.stg < STAGE.length && D2 >= STAGE[G.stg][0]) { if (G.stg === STAGE.length - 1) { I.st[moonI] = 0; I.y[moonI] = 0; G.moonT = G.T; } banner(STAGE[G.stg][1], 1); sUp(); G.stg++; }
  if (G.left <= 0) finish();
}
const near = [];
function collide(D, dash) {
  const Rr = ball.R, x = ball.x, z = ball.z; near.length = 0;
  for (let l = 0; l < 3; l++) { if (l === 0 && D > 22 || l === 1 && D > 420) continue; const c = LV[l], m = Rr * 1.1 + [1.6, 12.5, 190][l], ml = l === 2 ? max(m, 0) : m; const a0 = floor((x - ml) / c), a1 = floor((x + ml) / c), b0 = floor((z - ml) / c), b1 = floor((z + ml) / c); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const g = grids[l].get(gk(a, b)); if (!g) continue; for (let j = 0; j < g.length; j++) { const i = g[j]; if (I.st[i] === 1) { g[j] = g[g.length - 1]; g.pop(); j--; continue; } if (!I.st[i]) near.push(i); } } }
  const lim = D * (dash ? .72 : K);
  for (const i of near) {
    const dx = x - I.x[i], dz = z - I.z[i], rr = Rr + I.r[i]; if (dx * dx + dz * dz > rr * rr) continue; const s = I.s[i], d = types[I.t[i]], ca = cos(I.a[i]), sa = sin(I.a[i]); const can = s <= lim; if (s < D * .016) { I.st[i] = 1; grow(volOf(s)); continue; }
    let hx = I.hx[i], hz = I.hz[i]; if (!can && d.col) { hx = hz = d.col * I.sx[i]; } if (!can && (d.id === 'tree' || d.id.startsWith('pine') || d.id === 'xmas')) hx = hz = .35 * I.sx[i]; const ocx = d.cx * I.sx[i], ocz = d.cz * I.sz[i];
    const lx = dx * ca - dz * sa - (can ? ocx : d.col ? 0 : ocx), lz = dx * sa + dz * ca - (can ? ocz : d.col ? 0 : ocz); let px = clamp(lx, -hx, hx), pz = clamp(lz, -hz, hz); let ex = lx - px, ez = lz - pz; const h = I.h[i], yy = h < Rr ? Rr - h : 0, dd = ex * ex + ez * ez + yy * yy, reach = can ? Rr * 1.06 : Rr * .97;
    if (d.id === 'mount' || d.id === 'moon') { const q = hypot(lx, lz), rM = d.id === 'moon' ? 80 : 130; if (q > Rr * .8 + rM) continue; if (!can) { const nx = dx / (q || 1), nz = dz / (q || 1); ball.x += nx * (Rr * .8 + rM - q); ball.z += nz * (Rr * .8 + rM - q); bump(nx, nz, i); continue; } } else if (dd > reach * reach) continue;
    if (can) { pickup(i); continue; }
    if (h < Rr * .3) continue;
    let L = hypot(ex, ez), pen; if (L < 1e-6) { const ox = hx - abs(lx), oz = hz - abs(lz); if (ox < oz) { ex = Math.sign(lx) || 1; ez = 0; pen = ox + Rr; } else { ex = 0; ez = Math.sign(lz) || 1; pen = oz + Rr; } } else { ex /= L; ez /= L; pen = sqrt(max(0, reach * reach - yy * yy)) - L; }
    const nx = ex * ca + ez * sa, nz = -ex * sa + ez * ca; ball.x += nx * pen; ball.z += nz * pen; bump(nx, nz, i);
  }
}
function bump(nx, nz, i) { const vn = ball.vx * nx + ball.vz * nz; if (vn < 0) { const v = hypot(ball.vx, ball.vz); ball.vx -= nx * vn * 1.35; ball.vz -= nz * vn * 1.35; if (-vn > v * .5 && -vn > ball.R * 2 && G.T - G.lastBump > .7) { G.lastBump = G.T; sBump(); G.shake = 1; puff(ball.x - nx * ball.R, ball.R, ball.z - nz * ball.R, 6, ball.R * .25); const d = types[I.t[i]]; say(`${josa(d.n, '은', '는')} ${fmt(I.s[i] / K)}부터 붙어요`); } } }
function play() { audio(); reset(); G.ph = 'play'; store(); ui(); fillAll(D0, 1); say('눈덩이를 굴려서 작은 것부터 붙여요!', 3.5); }
function finish() {
  if (G.ph === 'end') return; G.ph = 'end'; G.endT = 0; G.D = ball.R * 2; G.newBest = G.D > save.best; save.best = max(save.best, G.D); store(); ui(); sUp(); inp.x = inp.y = inp.dash = 0;
  const D = G.D, t = G.moon ? '달까지 붙인 우주 눈덩이!' : D < .5 ? '교실 눈뭉치' : D < 1.5 ? '책상만 한 눈덩이' : D < 5 ? '운동장 대장 눈덩이' : D < 12 ? '자동차 꿀꺽 눈덩이' : D < 30 ? '송내동 명물 눈덩이' : D < 70 ? '아파트만 한 눈덩이' : D < 150 ? '부천 대표 눈덩이' : '부천을 삼킨 눈덩이';
  const top = Object.entries(G.got).map(([k, n]) => [TY[k], n]).sort((a, b) => b[0].sv - a[0].sv).slice(0, 8);
  $('#endT').textContent = t; $('#endD').innerHTML = `${fmt(D)}${G.newBest ? '<i>새 기록!</i>' : ''}`; $('#endN').innerHTML = `물건 <b>${G.n}</b>개${G.kids.length ? ` · 친구 ${G.kids.length}명` : ''}${G.lands.length ? ` · 명소 ${G.lands.length}곳` : ''}`; $('#endL').innerHTML = ''; top.forEach(([d, n]) => { const e = document.createElement('div'); e.append(thumb(d)); e.insertAdjacentHTML('beforeend', `<span>${d.n}</span><small>×${n}</small>`); $('#endL').append(e); });
  $('#end').classList.remove('on'); setTimeout(() => G.ph === 'end' && $('#end').classList.add('on'), 2600); makeSnowman();
}
let man = null;
function makeSnowman() { // 마지막 눈사람
  if (man) scene.remove(man); man = new T.Group(); const k = KIDS.find(k => k.id === save.kid) || KIDS[0]; const col = (g, c) => { const n = g.attributes.position.count, cc = new T.Color(c), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) A.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new T.BufferAttribute(A, 3)); g.setAttribute('aW', new T.BufferAttribute(new Float32Array(n), 1)); const m = new T.Mesh(g, PM); m.castShadow = true; man.add(m); return m; };
  const head = new T.Mesh(new T.IcosahedronGeometry(.64, 16), new T.MeshLambertMaterial({ color: '#f5f9ff' })); head.castShadow = true; man.add(head); man.userData.head = head;
  for (const s of [-1, 1]) { const e = col(new T.SphereGeometry(.07, 12, 10), '#23252b'); e.position.set(s * .22, .14, .58); const c = col(new T.SphereGeometry(.09, 12, 8).scale(1, .6, .4), '#ffb0b0'); c.position.set(s * .36, -.06, .51); }
  const nz = col(new T.ConeGeometry(.08, .46, 12).rotateX(PI / 2), '#ff8a2b'); nz.position.set(0, .02, .82); for (let i = -2; i <= 2; i++) { const m = col(new T.SphereGeometry(.035, 8, 6), '#23252b'); m.position.set(i * .1, -.24 + i * i * .022, .58 - i * i * .008); }
  const sc = col(new T.TorusGeometry(.56, .12, 12, 36).rotateX(PI / 2), k.suit); sc.position.y = -.52; const s2 = col(new T.BoxGeometry(.2, .6, .09), k.suit); s2.position.set(.26, -.82, .6); s2.rotation.x = -.25;
  const h1 = col(new T.CylinderGeometry(.4, .46, .42, 22), k.acc === '#ffffff' ? '#3b6bd9' : k.acc); h1.position.y = .72; const h2 = col(new T.CylinderGeometry(.68, .68, .06, 26), k.acc === '#ffffff' ? '#3b6bd9' : k.acc); h2.position.y = .52; const pp = col(new T.SphereGeometry(.14, 12, 10), '#ffffff'); pp.position.y = 1;
  man.visible = false; scene.add(man);
}

// ═════ 카메라 ═════
const camS = { d: 0, x: 0, y: 0, z: 0 };
function camera(dt) {
  const D = ball.R * 2; let yaw = G.yaw + inp.look, dist = D * 3.35 + .19, hgt = D * 1.95 + .13, tx = ball.x, ty = D * .78, tz = ball.z; const port = cam.aspect < 1 ? 1.18 : 1; dist *= port; hgt *= port;
  if (G.ph === 'title') { yaw = G.T * .13; dist = 2.1; hgt = .95; ty = .42; tz = ball.z; }
  if (G.ph === 'end') { const t = G.endT; yaw = G.yaw + PI + sin(t * .25) * .55; const k = sm(0, 2.4, t); dist = lerp(D * 3, D * 3.6 * (cam.aspect < 1 ? 1.45 : 1.05), k); hgt = lerp(D * 1.5, D * .95, k); ty = lerp(D * .7, D * .78, k); if (cam.aspect >= 1) { const o = D * .95 * k; tx -= cos(yaw) * -o; tz += sin(yaw) * -o; } else ty -= D * .55 * k; }
  camS.d = camS.d ? lerp(camS.d, dist, 1 - Math.exp(-dt * 4)) : dist; const kk = camS.d / dist; const dx = sin(yaw) * camS.d, dz = cos(yaw) * camS.d; G.shake = max(0, (G.shake || 0) - dt * 4); const sh = G.shake * D * .03;
  cam.position.set(tx + dx + sin(G.T * 70) * sh, hgt * kk + cos(G.T * 83) * sh, tz + dz); if (G.ph === 'end') cam.lookAt(tx, ty, tz); else cam.lookAt(tx - dx * .25, ty, tz - dz * .25);
  cam.near = max(.01, camS.d * .05); cam.far = max(3600, camS.d * 14); cam.updateProjectionMatrix(); const l = hypot(dx, dz); cam.userData.fx = -dx / l; cam.userData.fz = -dz / l;
  U.uCam.value.copy(cam.position); U.uBall.value.set(ball.x, ball.R, ball.z); U.uR.value = ball.R; U.uFade.value = G.ph === 'play' || G.ph === 'pause' ? 1 : 0; sky.position.copy(cam.position); sky.scale.setScalar(cam.far * .9); U.uFogD.value.set(380 + D * 13, 2900 + D * 16);
  const e = G.ph === 'title' ? 3.2 : max(camS.d * 1.9, .7) * (G.ph === 'end' ? 1.2 : 1), sc = sun.shadow.camera; const cxx = ball.x - dx * .35, czz = ball.z - dz * .35; const tex = e * 2 / (quality.sh || 1024); sun.target.position.set(Math.round(cxx / tex) * tex, 0, Math.round(czz / tex) * tex); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, e * 4 + 120 * min(1, D / 3)); sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = .01; sc.far = e * 8 + 260 * min(1, D / 3); sc.updateProjectionMatrix(); sun.shadow.normalBias = tex * 1.3; sun.shadow.bias = -.0006;
  snowPts.material.uniforms.c.value.copy(cam.position); snowPts.material.uniforms.k.value = camS.d * 3.2; snowPts.visible = !(G.ph !== 'end' && ball.x > 0 && ball.x < 11 && ball.z < -.2 && ball.z > -9 && D < 2);
}

// ═════ 글자·버튼 ═════
let bT = 0, sT = 0; function banner(h, big) { const b = $('#ban'); b.innerHTML = h; b.className = ''; void b.offsetWidth; b.className = 'go' + (big ? ' bg' : ''); bT = G.T; }
function say(t, d = 1.8) { const s = $('#say'); s.textContent = t; s.classList.add('on'); sT = G.T + d; }
function feed(d, nw) { const f = $('#feed'), l = f.lastElementChild; if (l && l.dataset.id === d.id) { l.dataset.n = +l.dataset.n + 1; l.querySelector('u').textContent = '×' + l.dataset.n; l.dataset.t = G.T; return; } const e = document.createElement('div'); e.dataset.id = d.id; e.dataset.n = 1; e.dataset.t = G.T; e.append(thumb(d)); e.insertAdjacentHTML('beforeend', `<span>${d.n}</span><u></u>${nw ? '<i>처음!</i>' : ''}`); f.append(e); while (f.children.length > 4) f.firstElementChild.remove(); }
// 작은 그림: 실제 3D 모델을 찍어서 사용
const thC = {}, thS = new T.Scene(), thCam = new T.PerspectiveCamera(28, 1, .01, 5000), thRT = new T.WebGLRenderTarget(144, 144, { samples: 4 }), thM = new T.MeshLambertMaterial({ vertexColors: true }); thS.add(new T.HemisphereLight('#fff', '#9fb0d0', 2.3)); { const l = new T.DirectionalLight('#fff4dd', 2.6); l.position.set(1, 1.6, 1.4); thS.add(l); }
function shoot(geo, ang = .6, el = .35, col) { const m = new T.Mesh(geo, thM); thM.color.set(col || '#fff'); const s = geo.boundingSphere, r = s.radius; thS.add(m); const d = r / sin(14 * PI / 180) * 1.0; thCam.position.set(s.center.x + sin(ang) * cos(el) * d, s.center.y + sin(el) * d, s.center.z + cos(ang) * cos(el) * d); thCam.near = d * .2; thCam.far = d * 3; thCam.updateProjectionMatrix(); thCam.lookAt(s.center); const cc = new T.Color(); R.getClearColor(cc); const ca = R.getClearAlpha(); R.setRenderTarget(thRT); R.setClearColor(0, 0); R.clear(); R.render(thS, thCam); const px = new Uint8Array(144 * 144 * 4); R.readRenderTargetPixels(thRT, 0, 0, 144, 144, px); R.setRenderTarget(null); R.setClearColor(cc, ca); thS.remove(m); const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'), im = g.createImageData(144, 144); for (let y = 0; y < 144; y++) for (let x = 0; x < 144; x++) { const a = ((143 - y) * 144 + x) * 4, b = (y * 144 + x) * 4; for (let k = 0; k < 3; k++) { const v = px[a + k] / 255; im.data[b + k] = 255 * min(1, v <= .0031 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } im.data[b + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return c; }
function thumb(d) { if (!thC[d.id]) { let g = d.geo; if (d.unit) { g = g.clone(); g.scale(...({ villa: [11, 10, 10], shop: [14, 9, 11], apt: [42, 50, 12], tower: [22, 40, 20], mart: [40, 20, 30], school: [40, 16, 16] }[d.id])); g.computeBoundingSphere(); } thC[d.id] = shoot(g, d.kid ? .25 : .7, d.kid ? .05 : .38, d.tint ? d.tint[0] : d.unit ? '#e3cdb0' : 0).toDataURL(); } const i = new Image(); i.src = thC[d.id]; i.alt = ''; return i; }
function ui() {
  const p = G.ph; $('#title').classList.toggle('on', p === 'title'); $('#hud').classList.toggle('on', p === 'play' || p === 'pause'); $('#pause').classList.toggle('on', p === 'pause'); if (p !== 'end') $('#end').classList.remove('on'); $('#best').innerHTML = save.best ? `최고 기록 <b>${fmt(save.best)}</b>${save.moon ? ' · 달 성공' : ''}` : '';
  document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('sel', b.dataset.q === save.q)); document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('off', !save[b.dataset.t])); document.querySelectorAll('#kids button').forEach(b => b.classList.toggle('sel', b.dataset.k === save.kid)); const c = Object.keys(save.seen).filter(k => TY[k]).length; $('#bookB').textContent = `도감 ${c}/${types.length}`;
}
function hud() {
  const D = ball.R * 2; $('#size').textContent = fmt(D); const L = max(0, Math.ceil(G.left)); $('#time').textContent = `${floor(L / 60)}:${String(L % 60).padStart(2, '0')}`; $('#time').classList.toggle('hot', L <= 20); const nx = NEXT.find(n => n[1] > D); const pv = [...NEXT].reverse().find(n => n[1] <= D); $('#nxt').textContent = nx ? `다음 ${nx[0]} ${fmt(nx[1])}` : '달을 향해!'; const a = pv ? pv[1] : D0; $('#bar i').style.width = (nx ? clamp(Math.log(D / a) / Math.log(nx[1] / a), 0, 1) * 100 : 100) + '%'; $('#dash').style.setProperty('--d', G.dash * 360 + 'deg'); $('#dash').classList.toggle('on', !!G.dashing); $('#dash').classList.toggle('lock', !!G.dlock);
  if (G.T > sT) $('#say').classList.remove('on'); for (const e of [...$('#feed').children]) if (G.T - e.dataset.t > 3) e.remove();
  // 달·명소 방향 화살표
  const ar = $('#arrow'); if (D >= MOON_D && !G.moon) { const dx = moonPos[0] - ball.x, dz = moonPos[1] - ball.z, a = Math.atan2(-dx, -dz) - (G.yaw + inp.look); ar.style.transform = `translate(-50%,-50%) rotate(${-a}rad) translateY(-${min(innerWidth, innerHeight) * .3}px)`; ar.classList.add('on'); } else ar.classList.remove('on');
}
$('#kids').append(...KIDS.map(k => { const b = document.createElement('button'); b.dataset.k = k.id; const i = new Image(); i.src = shoot(TY['k_' + k.id].geo, .22, .03).toDataURL(); i.alt = ''; b.append(i); b.insertAdjacentHTML('beforeend', `<span>${k.n}</span>`); b.onclick = () => { save.kid = k.id; store(); audio(); makeRider(); ui(); sPick(.01, 1, KIDS.indexOf(k)); }; return b; }));
$('#go').onclick = play; $('#again').onclick = play; $('#home').onclick = () => toTitle(); $('#pz').onclick = () => pause(); $('#rs').onclick = () => { G.ph = 'play'; ui(); }; $('#fin').onclick = () => { G.ph = 'play'; finish(); }; $('#qt').onclick = () => toTitle(); document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => setMode(b.dataset.q)); document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; save[t] = save[t] ? 0 : 1; audio(); if (t === 'mus' && A.mu) A.mu.gain.value = save.mus ? .2 : 0; store(); ui(); });
$('#bookB').onclick = () => { const b = $('#bookL'); b.innerHTML = ''; types.forEach(d => { const e = document.createElement('div'); const s = save.seen[d.id]; if (s) { e.append(thumb(d)); e.insertAdjacentHTML('beforeend', `<span>${d.n}</span>`); } else { e.className = 'no'; e.innerHTML = '<b>?</b><span>아직</span>'; } b.append(e); }); $('#book').classList.add('on'); }; $('#bookX').onclick = () => $('#book').classList.remove('on');
function pause() { if (G.ph === 'play') { G.ph = 'pause'; inp.x = inp.y = inp.dash = 0; if (A.rg) A.rg.gain.value = 0; ui(); } }
try { history.pushState(1, ''); addEventListener('popstate', () => { if (G.ph === 'play' || G.ph === 'pause') { pause(); history.pushState(1, ''); } }); } catch { }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.cx?.suspend(); } else A.cx?.resume(); });
function toTitle() { reset(); save.runs--; if (man) man.visible = false; G.ph = 'title'; ball.R = .22; rider.visible = true; ui(); fillAll(.44, 1); }
// 손가락 조종: 왼쪽 = 굴리기, 오른쪽 = 둘러보기
const st = { id: null, x: 0, y: 0 }, lk = { id: null, x: 0 }, pad = $('#pad');
const mv = e => { const Rm = 62; let dx = e.clientX - st.x, dy = e.clientY - st.y, l = hypot(dx, dy); if (l > Rm) { st.x += dx * (1 - Rm / l); st.y += dy * (1 - Rm / l); dx *= Rm / l; dy *= Rm / l; l = Rm; pad.style.left = st.x + 'px'; pad.style.top = st.y + 'px'; } const k = l < 7 ? 0 : 1; inp.x = k * dx / Rm; inp.y = k * -dy / Rm; if (k) { const n = hypot(inp.x, inp.y), g = min(1, n * 1.35) / n; inp.x *= g; inp.y *= g; } pad.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; };
cv.addEventListener('pointerdown', e => { if (G.ph !== 'play') return; cv.setPointerCapture(e.pointerId); if (st.id === null && e.clientX < innerWidth * .62) { st.id = e.pointerId; st.x = e.clientX; st.y = e.clientY; pad.style.left = st.x + 'px'; pad.style.top = st.y + 'px'; pad.classList.add('on'); mv(e); } else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; } });
cv.addEventListener('pointermove', e => { if (e.pointerId === st.id) mv(e); else if (e.pointerId === lk.id) { G.yaw -= (e.clientX - lk.x) * .006; lk.x = e.clientX; } });
const up = e => { if (e.pointerId === st.id) { st.id = null; inp.x = inp.y = 0; pad.classList.remove('on'); } if (e.pointerId === lk.id) lk.id = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const db = $('#dash'); db.addEventListener('pointerdown', e => { e.preventDefault(); db.setPointerCapture(e.pointerId); inp.dash = 1; if (sfxOn()) nois(A.cx.currentTime, .35, .4, 1400); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) db.addEventListener(t, () => inp.dash = 0);
addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'Escape') G.ph === 'pause' ? (G.ph = 'play', ui()) : pause(); }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('contextmenu', e => e.preventDefault());

// ═════ 마무리: 빛 번짐 · 먼 곳 흐림 · 구석 그늘 · 색감 ═════
const PP = { cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T.Scene(), q: null, rt: null, mip: [], up: [], ao: null };
PP.q = new T.Mesh(new T.PlaneGeometry(2, 2)); PP.q.frustumCulled = false; PP.sc.add(PP.q);
const pv = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pm = (f, un) => new T.ShaderMaterial({ vertexShader: pv, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false }), v_ = v => ({ value: v });
const mDown = pm('uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.5;gl_FragColor=vec4(c/10.,1.);}', { t: v_(null), px: v_(new T.Vector2()), first: v_(0) });
const mUp = pm('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,u+vec2(float(i),float(j))*px).rgb*w;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.);}', { t: v_(null), b: v_(null), px: v_(new T.Vector2()), k: v_(1) });
const dz = 'uniform sampler2D d;uniform vec2 nf;float Z(vec2 q){return nf.x*nf.y/(nf.y-texture2D(d,q).x*(nf.y-nf.x));}';
const mAO = pm(dz + 'uniform vec2 pj;uniform float rad;vec3 P(vec2 q){float z=Z(q);return vec3((q*2.-1.)*pj*z,z);}void main(){vec3 p=P(u);if(p.z>rad*70.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdy(p),dFdx(p)));if(dot(n,p)>0.)n=-n;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;float r=min(rad/(p.z*pj.y*2.),.22);for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float g=a+float(i)*2.4;vec2 q=u+vec2(cos(g)*pj.y/pj.x,sin(g))*r*sqrt(k);vec3 v=P(q)-p;float vv=dot(v,v);o+=max(0.,dot(v,n)-p.z*.006)*rad/(vv+rad*rad*.05)*step(vv,rad*rad*2.2);}gl_FragColor=vec4(clamp(1.-o*.2,0.,1.));}', { d: v_(null), nf: v_(new T.Vector2()), pj: v_(new T.Vector2()), rad: v_(1) });
const mFin = pm(dz + `uniform sampler2D t,b,s1,s2,ao;uniform vec2 ap;uniform float ua,dof,foc,night,asp;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
void main(){vec3 c=texture2D(t,u).rgb;float z=Z(u);
if(ua>.5){float a=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture2D(ao,u+(vec2(float(i),float(j))-1.5)*ap).r;a/=16.;float l=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(.16,.14,.34),vec3(1.),a),vec3(1.),smoothstep(1.2,2.6,l));}
float f=smoothstep(foc*1.5,foc*7.,z)*dof+smoothstep(foc*.62,foc*.3,z)*.75;vec3 s1c=texture2D(s1,u).rgb,s2c=texture2D(s2,u).rgb;c=mix(c,s1c/(1.-min(max(s1c.r,max(s1c.g,s1c.b))*.2,.7)),smoothstep(0.,.45,f));c=mix(c,s2c*1.12,smoothstep(.5,1.,f)*.8);
vec3 bl=texture2D(b,u).rgb;c=c*.97+bl*(.006+.011*night);
vec2 q=(u-.5)*vec2(min(asp,1.5),1.);c*=1.-.42*smoothstep(.35,1.05,length(q));
c=aces(c*.74);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.42);c+=vec3(.006,.004,.022)*(1.-l);
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031,c));gl_FragColor=vec4(c+(h(u*991.)-.5)/255.,1.);}`, { t: v_(null), b: v_(null), s1: v_(null), s2: v_(null), ao: v_(null), d: v_(null), nf: v_(new T.Vector2()), ap: v_(new T.Vector2()), ua: v_(0), dof: v_(0), foc: v_(1), night: v_(0), asp: v_(1) });
function mkRT() {
  RTdirty = 0; PP.rt?.depthTexture?.dispose(); PP.rt?.dispose(); PP.mip.forEach(m => m.dispose()); PP.up.forEach(m => m.dispose()); PP.ao?.dispose(); PP.mip = []; PP.up = [];
  const w = cv.width, h = cv.height, o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }; PP.rt = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: quality.ms, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
  let a = w, b = h; for (let i = 0; i < 6; i++) { a = max(2, a >> 1); b = max(2, b >> 1); PP.mip.push(new T.WebGLRenderTarget(a, b, o)); if (i < 5) PP.up.push(new T.WebGLRenderTarget(a, b, o)); } PP.ao = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false, minFilter: T.LinearFilter });
}
const pass = (m, rt) => { PP.q.material = m; R.setRenderTarget(rt); R.render(PP.sc, PP.cam); };
function present() {
  if (RTdirty) mkRT(); const D = ball.R * 2; R.setRenderTarget(PP.rt); R.render(scene, cam); PP.tri = R.info.render.triangles; const as = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  let src = PP.rt; PP.mip.forEach((m, i) => { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); mDown.uniforms.first.value = i ? 0 : 1; pass(mDown, m); src = m; });
  for (let i = 4; i >= 0; i--) { const t = i === 4 ? PP.mip[5] : PP.up[i + 1]; mUp.uniforms.t.value = t.texture; mUp.uniforms.b.value = PP.mip[i].texture; mUp.uniforms.px.value.set(1 / t.width, 1 / t.height); mUp.uniforms.k.value = 1.1; pass(mUp, PP.up[i]); }
  const ty = Math.tan(cam.fov * PI / 360); if (quality.ao) { const q = mAO.uniforms; q.d.value = PP.rt.depthTexture; q.nf.value.set(cam.near, cam.far); q.pj.value.set(ty * cam.aspect, ty); q.rad.value = max(ball.R * .8, .03) * (G.ph === 'title' ? .6 : 1); pass(mAO, PP.ao); }
  const q = mFin.uniforms; q.t.value = PP.rt.texture; q.b.value = PP.up[0].texture; q.s1.value = PP.mip[0].texture; q.s2.value = PP.mip[1].texture; q.ao.value = PP.ao.texture; q.d.value = PP.rt.depthTexture; q.nf.value.set(cam.near, cam.far); q.ap.value.set(1 / PP.ao.width, 1 / PP.ao.height); q.ua.value = quality.ao; q.foc.value = camS.d; q.dof.value = lerp(1, .22, sm(1, 30, D)); q.night.value = U.uNight.value; q.asp.value = cam.aspect; pass(mFin, null); if (G.ph !== 'end') { R.autoClear = false; R.render(tagS, cam); R.autoClear = true; } R.shadowMap.autoUpdate = as;
}
// 길과 집 앞에 번지는 불빛 지도
const lc = document.createElement('canvas'); lc.width = lc.height = 1024; const lT = new T.CanvasTexture(lc); lT.flipY = false; lT.colorSpace = T.NoColorSpace; gU.lm.value = lT;
const lS = ['#ffae4d', '#ffc46b', '#ff8d5a', '#ffd79a'].map(c => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c); q.addColorStop(.35, c + '88'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return k; });
function lightMap() { const g = lc.getContext('2d'), kx = 1024 / CITY.w, kz = 1024 / CITY.h; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; const dot = (x, z, r, a, i) => { g.globalAlpha = a; g.drawImage(lS[i % 4], (x - r - CITY.x0) * kx, (z - r - CITY.z0) * kz, r * 2 * kx, r * 2 * kz); }; for (let i = 0; i < N; i++) { const t = types[I.t[i]].id; if (t === 'lamp') dot(I.x[i], I.z[i], 19, .8, 1); else if (t === 'shop' || t === 'mart') dot(I.x[i], I.z[i], I.r[i] + 13, .5, i); else if (t === 'villa') { if (i % 3) dot(I.x[i], I.z[i], I.r[i] + 9, .34, i); } else if (t === 'apt' || t === 'tower') dot(I.x[i], I.z[i], I.r[i] + 14, .28, i); else if (t === 'xmas' || t === 'food' || t === 'snack' || t === 'stop' || t === 'vending') dot(I.x[i], I.z[i], 12, .65, i); } dot(6, 3, 17, .9, 1); dot(30, 46, 20, .8, 1); dot(20, 18, 30, .25, 3); dot(50, 20, 30, .25, 3); lT.needsUpdate = true; }

// ═════ 매 장면 ═════
function frame(dt) {
  G.T += dt; U.uT.value = G.T; if (G.ph === 'play') { let t = min(dt, .25); while (t > 1e-4 && G.ph === 'play') { const s = min(t, .0334); step(s); t -= s; } } if (G.ph === 'pause') return;
  const D = ball.R * 2; if (G.ph === 'title') { qx.setFromAxisAngle(ax.set(1, 0, 0), dt * 1.2); ball.q.premultiply(qx); } if (G.ph === 'end') G.endT += dt; setTOD(G.ph === 'title' ? .05 : clamp(G.el / TIME, 0, 1)); camera(dt);
  bg.position.set(ball.x, ball.R, ball.z); bg.quaternion.copy(ball.q); bm.scale.setScalar(ball.R); updStuck(dt); fillAll(D); if (G.ph !== 'title') updTrail(); trM.visible = G.ph !== 'title'; updPuff(dt); updTags(D);
  if (rider) { const k = ball.R * .6, mvv = G.ph === 'title' ? .6 : G.sp || 0, ph = (G.rp = (G.rp || 0) + dt * (4 + mvv * 9)); rider.scale.setScalar(k); rider.position.set(ball.x, D * .985 + abs(sin(ph)) * k * .05 * mvv, ball.z); const ta = G.ph === 'end' || G.ph === 'title' ? (G.ph === 'title' ? G.T * .13 : G.yaw + PI) : mvv > .1 ? Math.atan2(ball.vx, ball.vz) : rider.rotation.y; let da = (ta - rider.rotation.y) % TAU; if (da > PI) da -= TAU; if (da < -PI) da += TAU; rider.rotation.y += da * min(1, dt * 9); rider.userData.legs.forEach((l, i) => l.rotation.x = sin(ph + i * PI) * .85 * mvv); rider.userData.body.rotation.z = sin(ph) * .05 * mvv; rider.userData.body.rotation.x = -.1 * mvv; rider.rotation.z = 0;
    if (G.ph === 'end' && man) { man.visible = true; const a = sm(.4, 1.3, G.endT), R2 = ball.R; man.scale.setScalar(R2 * max(.001, a)); man.position.set(ball.x, D + R2 * .42 + (1 - a) * R2 * 2.5, ball.z); man.rotation.y = Math.atan2(cam.position.x - ball.x, cam.position.z - ball.z); const side = G.yaw + PI + .95; rider.position.set(ball.x + sin(side) * R2 * 1.75, abs(sin(G.T * 4)) * R2 * .12, ball.z + cos(side) * R2 * 1.75); rider.scale.setScalar(R2 * .8); } }
  if (G.moonT && I.st[moonI] === 0) { const a = sm(0, 3, G.T - G.moonT); I.y[moonI] = (1 - a) * 900; fillType(TY.moon.i, D); }
  if (A.rg) { A.rg.gain.value = save.sfx && G.ph === 'play' ? min(.55, (G.sp || 0) * .4) : 0; A.rf.frequency.value = 900 / (1 + D * .05) + 140; } if (G.ph === 'play') hud(); music(); roomL.intensity = (D < 9 ? 26 : 0) * (.25 + .75 * U.uNight.value); present();
}
let last = 0; function loop(t) { requestAnimationFrame(loop); if (window.__hold) return; const raw = (t - last) / 1000; last = t; if (raw <= 0) return; autoQ(raw); frame(min(raw, .25)); }
window.__g = { G, ball, I, types, TY, step, frame, play, finish, inp, toTitle, setQ, setMode, fillAll, near, byType, save, landIdx, get N() { return N; }, get R() { return R; }, fps, get ql() { return ql; }, setGain: v => G_GAIN = v, CITY, moonPos, scene, cam, ll };
setQ(save.q === 'hi' ? 0 : save.q === 'fast' ? 4 : ql); toTitle(); gU.m1.value.source; ui();
frame(.016); $('#load').classList.add('off'); requestAnimationFrame(t => { last = t; loop(t); });
