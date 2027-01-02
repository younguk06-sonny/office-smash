import * as T from 'three';
import { DEFS, KIDS, kidGeo, DET, POWER } from './models.js';
import CITY from './city.json';
import WIDE from './wide.json'; import W1 from './w1.webp'; import M1 from './m1.webp'; import M2 from './m2.webp';

const PI = Math.PI, TAU = PI * 2, { min, max, abs, hypot, sin, cos, sqrt, cbrt, floor, random } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const $ = s => document.querySelector(s);
const K = .56, D0 = .08, MOON_D = 210;
const KEY = 'class11-snowball-1';
let save = { best: 0, seen: {}, kid: 'rian', q: 'auto', lv2: 2, mus: 1, sfx: 1, moon: 0, min: 3, bt: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TM = () => (save.min || 3) * 60, gk_ = () => (180 / TM()) ** .42;
const fmt = d => d < 1 ? `${(d * 100).toFixed(d < .1 ? 1 : 0)}cm` : d < 10 ? `${d.toFixed(1)}m` : `${Math.round(d)}m`;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };

// ═════ 화면 ═════
const cv = $('#gl');
let R;
// 오래된 기기(갤럭시탭 S4 = Adreno 540 등)는 처음부터 가벼운 그리기로
const GPU = (() => { try { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } })();
const WEAK = window.__weak || /Adreno[^0-9]*([2-5]\d\d|6[01]\d)\b|Mali-(T|4|G3|G5|G7[126]\b)|PowerVR|Intel.*HD/i.test(GPU);
try { R = new T.WebGLRenderer({ canvas: cv, antialias: WEAK, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep }); }
catch (e) { $('#load').innerHTML = '<p>이 브라우저에서는 3D 화면을 열 수 없어요.<br>크롬이나 삼성 인터넷으로 열어 주세요.</p>'; throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.CustomToneMapping; R.toneMappingExposure = 1;
// 가벼운 그리기에서는 물건을 그리면서 바로 색을 마무리한다 (화면 전체 덧칠 없음)
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping(vec3 x){x*=.9;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=mix(x,x*x*(3.-2.*x),.45);return x*vec3(1.03,1.,.96)+vec3(.004,.008,.018);}`);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .02, 5000);
const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#cfe4ff', '#b9c4da', 1.5);
scene.add(sun, sun.target, hemi);
const roomL = new T.PointLight('#ffb765', 30, 17, 1.25); roomL.position.set(5.5, 2.7, -4.3); scene.add(roomL);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 3.2;
const U = { uT: { value: 0 }, uNight: { value: 0 }, uCam: { value: new T.Vector3() }, uBall: { value: new T.Vector3() }, uR: { value: 1 }, uFade: { value: 1 }, uTop: { value: new T.Color() }, uMid: { value: new T.Color() }, uRefl: { value: null }, uRM: { value: new T.Matrix4() }, uWet: { value: 0 }, uAcc: { value: .1 }, tNz: { value: null }, tToy: { value: null }, tSign: { value: null }, tBark: { value: null }, tNeed: { value: null }, uFog: { value: new T.Color('#cfe0f5') }, uFogD: { value: new T.Vector2(500, 2600) }, uSunC: { value: new T.Color('#fff') }, uSun: { value: new T.Vector3(0, 1, 0) } };

{ const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 256; const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapNearestFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tNz.value = t; }
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
#ifdef LITE
uniform sampler2D tNz;
float vn(vec2 p){return texture2D(tNz,p/64.).r;}
#else
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
#endif
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
#ifdef LITE
float vn3(vec3 p){float z=floor(p.z);return mix(vn(p.xy+z*vec2(17.3,9.1)),vn(p.xy+(z+1.)*vec2(17.3,9.1)),p.z-z);}
#else
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
#endif
#ifdef LITE
vec3 fogIt(vec3 c,vec3 wp,vec3 cp){return mix(c,uFog,smoothstep(uFogD.x,uFogD.y,distance(wp,cp))*.94);}
#else
vec3 fogIt(vec3 c,vec3 wp,vec3 cp){float d=distance(wp,cp);float f=smoothstep(uFogD.x,uFogD.y,d);vec3 v=normalize(wp-cp);float s=pow(max(dot(v,uSun),0.),6.);return mix(c,mix(uFog,uSunC,s*.55),f*.94);}
#endif
`;
const UH = `uniform float uAcc,uT,uNight,uR,uFade;uniform vec3 uCam,uBall,uFog,uSunC,uSun;uniform vec3 uTop,uMid;uniform vec2 uFogD;varying vec3 vWp;vec3 skyC(vec3 v){float h=max(v.y,0.);vec3 c=mix(uFog,uMid,smoothstep(0.,.22,h));c=mix(c,uTop,smoothstep(.12,.75,h));float s=max(dot(v,uSun),0.);return c+uSunC*(pow(s,7.)*.3+pow(s,70.)*.8);}`;
function itemMat(opt = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aW,aT;varying vec3 vTp;varying vec3 vPs;varying vec3 vWp;varying float vW;varying vec3 vBp;varying vec3 vOn;varying vec3 vWn;flat varying float vSd;flat varying float vH;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 wp4=vec4(transformed,1.);vec3 sc=vec3(1.);vSd=0.;vWn=normal;
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSd=fract(dot(instanceMatrix[3].xz,vec2(.137,.071)));vWn=mat3(instanceMatrix)*(normal/(sc*sc));
#endif
wp4=modelMatrix*wp4;vWp=wp4.xyz;vW=aW;vBp=position*sc;vTp=position*aT;vPs=position;vH=sc.y;vOn=normal;vWn=normalize(mat3(modelMatrix)*vWn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tBark,tNeed;uniform mediump sampler2DArray tToy;uniform sampler2D tSign;varying vec3 vTp;varying vec3 vPs;float tH=0.,gGl=0.;${UH}varying float vW;varying vec3 vBp;varying vec3 vOn;varying vec3 vWn;flat varying float vSd;flat varying float vH;
${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${opt.stuck ? '' : `
#ifndef LITE
{vec3 a=uCam,bv=uBall-a;float L=length(bv)+1e-5;bv/=L;float t=dot(vWp-a,bv);float off=length(vWp-a-bv*t);
if(uFade>.5&&t<L-uR*.9&&off<uR*1.25*(.35+.65*t/L)+.0){if(h21(gl_FragCoord.xy)<.82)discard;}}
#endif
`}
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
 float frd=low&&vBp.y<.8?0.:1.;k*=frd;fr*=frd;float on=step(.52,hh);vec3 gl=mix(vec3(.13,.13,.27),vec3(.34,.38,.62),f.y*.7+h2*.3);
 vec3 lamp=mix(vec3(1.,.5,.15),vec3(1.,.74,.4),h2);float curt=.62+.38*smoothstep(.2,.9,f.y)-.25*step(.72,h21(c+9.))*step(f.x,.5);
 vec3 nr=mix(wall,mix(wall*1.25,vec3(.9,.88,.86),.45),fr*.9);nr=mix(nr,gl,k*(1.-fr*.9));vec3 ne=lamp*k*(1.-fr*.8)*on*curt*(.18+(2.4+1.9*h2)*uNight);
 vec3 av=mix(wall,gl,.36);vec3 ae=vec3(1.,.58,.25)*.3*.8*uNight*(.4+1.3*step(.45,h21(floor(c/2.)+sd)));
 diffuseColor.rgb=mix(nr,av,far);em+=mix(ne,ae,far);}
if(vW>1.5&&vW<2.5)em+=diffuseColor.rgb*(.25+3.4*uNight);
if(vW>2.5&&vW<3.5)em+=diffuseColor.rgb*(.15+2.*uNight);
if(vW>3.5&&vW<4.5){float u=abs(vOn.x)>.5?vBp.z:vBp.x;float s=floor(u/4.+vSd*9.);vec3 k=.55+.45*cos(6.28*(h21(vec2(s,vSd*50.))+vec3(0.,.33,.6)));float fr=smoothstep(.15,.6,fwidth(u/4.));k=mix(k,vec3(.72,.7,.74),fr);diffuseColor.rgb=k;em+=k*uNight*1.9;}
if(vW>4.5&&vW<5.5){vec2 g=fract(vec2(atan(vOn.z,vOn.x)*3.8,vOn.y*7.));float l=step(.93,max(g.x,g.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),l);em+=vec3(.95,.85,.55)*uNight*1.5;}
if(vW>6.5&&vW<7.5){vec2 q=vec2(atan(vBp.x,vBp.z)*1.1,vBp.y*.55);vec3 t=texture2D(tBark,q).rgb;diffuseColor.rgb=t*1.9;}
if(vW>7.5&&vW<8.5){float R=length(vBp.xz);vec2 q=vec2(atan(vBp.x,vBp.z)*2.4,R*.62);vec3 t=texture2D(tNeed,q).rgb;diffuseColor.rgb*=.35+1.5*t;float sn=smoothstep(.34,.62,vn(vBp.xz*3.1+vBp.y*2.)*.6+t.g*.45+max(vWn.y,0.)*.28);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.94,1.),sn*.85*step(-.2,vWn.y));}
if(vW>17.5&&vW<18.5){float sh=.105*vH,cw=sh*4.;float u=vBp.x*sign(vOn.z);float w_=abs(vBp.x/vPs.x)*1.03;float nS=max(1.,floor(w_/cw));float q=(u/w_+.5)*nS;float ci=clamp(floor(q),0.,nS-1.);float id=floor(h21(vec2(ci+.5,floor(vSd*997.)))*31.99);vec2 f=vec2(clamp((q-ci-.5)*1.02+.5,0.,1.),1.-clamp((vPs.y-.25)/.105,0.,1.));if(abs(vOn.z)>.5){vec3 t=texture2D(tSign,vec2((mod(id,4.)+.01+f.x*.98)/4.,(floor(id/4.)+.03+f.y*.94)/16.)).rgb;diffuseColor.rgb=t;em+=t*(.12+1.15*uNight);}else{vec3 t=texture2D(tSign,vec2((mod(id,4.)+.02)/4.,(floor(id/4.)+.7)/16.)).rgb;diffuseColor.rgb=t;em+=t*(.05+.5*uNight);}}
else if(vW>18.5&&vW<19.5){float id=floor(h21(vec2(vPs.x>0.?3.:7.,floor(vSd*991.)+(vPs.z>0.?2.:5.)))*15.99);if(abs(vOn.x)>.5){float fx=(abs(vPs.z)-.5)/.13;fx=vOn.x*vPs.z>0.?1.-fx:fx;vec3 t=texture2D(tSign,vec2((id+.04+clamp(fx,0.,1.)*.92)/16.,.5+.5*(1.-clamp((vPs.y-.44)/.42,0.,1.)))).rgb;diffuseColor.rgb=t;em+=t*(.1+1.3*uNight);}else diffuseColor.rgb=vec3(.3);}
else if(vW>19.5&&vW<20.5){if(abs(vOn.y)<.5){float u=abs(vOn.x)>.5?vBp.z:vBp.x;float y=vPs.y/.245;float H=vH*.245;float nd=fract(u/1.9),pn=floor(u/1.9);float far=smoothstep(.08,.4,fwidth(u));float fr=step(nd,.045)+step(.93,y)+step(y,.09);vec3 cool=mix(vec3(1.,.95,.84),vec3(1.,.82,.55),step(.5,h21(vec2(floor(vSd*313.),2.))));
float row=y*5.5,rw=floor(row),sf=fract(row);float gx=u/.17;float gd=h21(vec2(floor(gx),rw+pn*3.));vec3 good=.5+.5*cos(6.283*(gd*1.7+vec3(0.,.33,.67)));good=mix(good,vec3(.95),.25);float inS=step(.16,sf)*step(sf,.16+.62*(.55+.45*gd))*step(.12,fract(gx))*step(.13,y)*step(y,.8);float door=step(.72,h21(vec2(pn,floor(vSd*77.))));inS*=1.-door;vec3 col=mix(cool*.55,good*.8,inS);col=mix(col,cool*.3,door*step(.1,abs(nd-.5))*.0+door*.35);col=mix(col,cool*.5,far*.7);col=mix(col,vec3(.16,.18,.24),min(fr,1.)*(1.-far*.5));float op=step(.18,h21(vec2(floor(vSd*571.),9.)));diffuseColor.rgb=mix(vec3(.42,.45,.52),col,op);em+=col*cool*(1.-min(fr,1.))*op*(.25+2.3*uNight)*(.55+.6*smoothstep(.1,.9,y));gGl=.25;}else diffuseColor.rgb=vec3(.4);}
else if(vW>23.5){float cols=floor(vW-24.),hw=fract(vW);bool zf=abs(vOn.z)>.5;float u=(zf?vPs.x:vPs.z);float q=(u/(hw*2.)+.5)*cols;if(cols<2.5&&hw<.3)q=u*9.;float ci=floor(q),f=fract(q);float fy=floor(vPs.y*64.);float sd=floor(vSd*977.);float hh=h21(vec2(ci*1.3+vOn.x*5.+vOn.z*3.,fy)+sd),h2=h21(vec2(ci+7.,fy*1.7)+sd);float wx=fwidth(q)+.001,far=smoothstep(.4,1.1,wx);
float k=smoothstep(.1-wx,.1+wx,f)*(1.-smoothstep(.9-wx,.9+wx,f));float mu=max(smoothstep(.02+wx,0.,abs(f-.5)),0.)*.8;vec3 wall=diffuseColor.rgb*.9;bool gf=vPs.y*vH<4.2;float on=gf?1.:step(.5,hh);vec3 lamp=mix(vec3(1.,.52,.16),vec3(1.,.8,.48),h2);lamp=mix(lamp,vec3(.66,.84,1.),step(.86,h2));float curt=.7+.3*sin(f*25.)*step(.6,h2);vec3 gl=mix(vec3(.1,.12,.24),vec3(.34,.4,.62),h2*.6+.2);gl=mix(gl,lamp*.75,on*.6);
vec3 nr=mix(wall,gl,k*(1.-mu));vec3 ne=lamp*k*(1.-mu)*on*curt*(.2+(2.3+1.9*h2)*uNight);diffuseColor.rgb=mix(nr,mix(wall,gl,.7),far);em+=mix(ne,ne*.0+lamp*on*.75*(.2+2.4*uNight),far);gGl=.35*k;}
else if(vW>20.5){float k=h21(vec2(floor(vSd*733.),4.));diffuseColor.rgb=k<.52?vec3(.05,.46,.24):k<.75?vec3(.42,.44,.5):k<.9?vec3(.5,.24,.19):vec3(.16,.34,.6);diffuseColor.rgb*=.85+.25*vn(vWp.xz*1.3);}
else if(vW>11.5){float ly=floor(vW-11.5);vec3 an=abs(normalize(vOn));an=pow(an,vec3(5.));an/=an.x+an.y+an.z;float ts=ly<.5?1.15:ly<1.5?3.2:ly<2.5?2.1:ly<3.5?1.3:ly<4.5?1.:1.2;vec3 q=vTp*ts;
float t=texture(tToy,vec3(q.zy,ly)).r*an.x+texture(tToy,vec3(q.xz,ly)).r*an.y+texture(tToy,vec3(q.xy,ly)).r*an.z;tH=t;
if(ly<.5){diffuseColor.rgb*=mix(vec3(.5,.4,.34),vec3(1.2,1.16,1.08),smoothstep(.35,.95,t));gGl=.12;}
else if(ly<1.5)diffuseColor.rgb*=.34+1.0*t;
else if(ly<2.5)diffuseColor.rgb*=.3+1.15*t;
else if(ly<3.5){diffuseColor.rgb*=.5+.6*t;gGl=.03;}
else if(ly<4.5){diffuseColor.rgb*=.72+.32*t;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*diffuseColor.rgb*1.15,.25);gGl=.6;}
else{diffuseColor.rgb*=.6+.5*t;gGl=.75;}}
if(vW>5.5&&vW<6.5)em+=diffuseColor.rgb*(.9+.7*uNight);
${opt.stuck ? '' : `
bool inRoom=vWp.x>-.2&&vWp.x<11.2&&vWp.z>-9.2&&vWp.z<.2&&vWp.y<3.;
if((vW<5.5||vW>8.5&&vW<9.5||vW>11.5&&vW<17.5||vW>20.5&&vW<21.5)&&!inRoom){
#ifdef LITE
float n=vn(vWp.xz*.9);if(vW>20.5)n-=.75-.45*uAcc;float cap=smoothstep(mix(.94,.18,uAcc),mix(1.1,.58,uAcc),vWn.y+n*.34-.1);
#else
float n=vn(vWp.xz*(3./max(uR,.15))+7.)*.5+vn(vWp.xz*.9)*.5;if(vW>20.5)n-=.75-.45*uAcc;float cap=smoothstep(mix(.94,.18,uAcc),mix(1.1,.58,uAcc),vWn.y+n*.34-.1);float drip=uAcc*uAcc*smoothstep(.62,.8,vn(vec2(dot(vWp.xz,vec2(1.))*2.2/max(uR,.3),vWp.y*.6/max(uR,.3))))*step(-.2,vWn.y)*.55;cap=max(cap,drip);
#endif
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.93),cap*.96);}
diffuseColor.rgb*=.62+.38*smoothstep(0.,max(.06,min(uR*.9,3.)),vWp.y);`}`)
      .replace('#include <normal_fragment_maps>', `
#ifndef LITE
if(vW>11.5&&vW<17.5){float hs=vW<12.5?.25:vW<13.5?1.3:vW<14.5?1.1:vW<15.5?.35:.16;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1);float fd=1.-smoothstep(.1,.5,length(fwidth(vTp))*6.);vec2 dh=vec2(dFdx(tH),dFdy(tH))*hs*fd*.05/max(length(fwidth(vTp)),1e-5)*length(vec2(length(sx),length(sy)));vec3 gg=sign(dt)*(dh.x*R1+dh.y*R2);normal=normalize(abs(dt)*normal-gg);}
#endif
`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=em;`)
      .replace('#include <opaque_fragment>', `
#ifdef LITE
{vec3 V=normalize(cameraPosition-vWp),N=normalize(vWn);float nv=max(dot(V,N),0.),fr=1.-nv;fr*=fr;outgoingLight+=uFog*fr*fr*.22+diffuseColor.rgb*(uMid*.1+mix(vec3(.3,.26,.3),vec3(.3,.34,.58),uNight)*(.3+.7*nv)*.34);
if(vW>8.5&&vW<11.5){vec3 r=reflect(-V,N);vec3 e=mix(uFog*.5,mix(uFog,uMid,clamp(r.y*3.,0.,1.)),step(0.,r.y));float sp=max(dot(r,uSun),0.);sp*=sp;sp*=sp;sp*=sp;sp*=sp;outgoingLight=outgoingLight*.8+e*(.1+.6*fr*fr)+sp*uSunC*.7;}
else if(gGl>.2){vec3 r=reflect(-V,N);float sp=max(dot(r,uSun),0.);sp*=sp;sp*=sp;sp*=sp;sp*=sp;outgoingLight+=(uFog*fr*fr*.6+sp*uSunC)*gGl;}}
#else
{vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(dot(V,normalize(vWn)),0.),3.);outgoingLight+=uFog*fr*.2;
{vec3 N=normalize(vWn),Rr=reflect(-V,N);float nv=max(dot(N,V),0.),F=pow(1.-nv,5.);vec3 env=Rr.y>0.?skyC(Rr):mix(uFog,vec3(.5,.55,.75)*(.35+.65*(1.-uNight)),.6);env=mix(env,uFog*.7,smoothstep(.25,-.05,Rr.y)*.5);float sp=pow(max(dot(N,normalize(V+uSun)),0.),240.)*7.;
if(vW>8.5&&vW<9.5){float sg=smoothstep(.75,.95,diffuseColor.r*diffuseColor.b);float fl=step(.965,h31(floor(vBp*120.)))*exp(-distance(vWp,uCam)/14.);float sn_=smoothstep(.72,.9,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)))*step(.3,N.y);vec3 rc=Rr;float band=exp(-pow(rc.y*7.-.6,2.));float ct=h21(floor(vec2(atan(rc.z,rc.x)*22.,rc.y*26.)));vec3 city=vec3(1.,.62,.28)*step(.74,ct)*band*uNight*2.6;vec3 paint=diffuseColor.rgb;outgoingLight=outgoingLight*.78+paint*env*.38+(env*(.1+.9*F)+city*(.3+.7*F)+sp*uSunC*1.6)*(1.-sn_*.9)+fl*paint*uSunC*.9*(1.-sn_);}
if(gGl>0.){vec3 N2=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 r2=reflect(-V,N2);vec3 e2=r2.y>0.?skyC(r2):uFog*.45;outgoingLight+=(e2*(.05+.85*F)+pow(max(dot(N2,normalize(V+uSun)),0.),gGl>.5?160.:50.)*uSunC*2.6+pow(max(dot(N2,normalize(V+vec3(.3,.9,.2))),0.),90.)*.5)*gGl;}
if(vW>9.5&&vW<10.5){float band=exp(-pow(Rr.y*7.-.6,2.));float ct=h21(floor(vec2(atan(Rr.z,Rr.x)*22.,Rr.y*26.)));outgoingLight=outgoingLight*.3+env*(.3+.7*F)+vec3(1.,.62,.28)*step(.72,ct)*band*uNight*.7+sp*uSunC*1.6;}
if(vW>10.5&&vW<11.5)outgoingLight=outgoingLight*.3+env*.85+sp*uSunC;
if(vW>.5&&vW<1.5&&abs(N.y)<.5){float gk=1.-smoothstep(.0,.16,abs(diffuseColor.b-diffuseColor.r*1.5-.02));outgoingLight+=env*gk*(.1+.6*F);}
outgoingLight+=diffuseColor.rgb*skyC(normalize(N+vec3(0.,.35,0.)))*.08;}outgoingLight+=diffuseColor.rgb*mix(vec3(.3,.26,.3),vec3(.3,.34,.58),uNight)*(.3+.7*max(dot(V,normalize(vWn)),0.))*.34;}
#endif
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
const gU = { m1: { value: tex(M1) }, m2: { value: tex(M2) }, m3: { value: tex(W1) }, box3: { value: new T.Vector4(WIDE.x0, WIDE.z0, WIDE.w, WIDE.h) }, lm: { value: null }, box: { value: new T.Vector4(CITY.x0, CITY.z0, CITY.w, CITY.h) } };
gMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U, gU);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D m1,m2,m3,lm,uRefl;uniform vec4 box3;uniform mat4 uRM;uniform float uWet;float gW=0.;vec2 gT=vec2(0.);float gS=1.;uniform vec4 box;${UH}${NOISE}
vec3 wd(vec2 p){vec2 u=(p-box3.xy)/box3.zw;float k=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);vec3 t=texture2D(m3,u).rgb;t=mix(vec3(0.,u.x<.55?1.:0.,0.),t,k);return clamp((t-.5)*5.+.5,0.,1.);}
float rdm(vec2 p){vec2 u=(p-box.xy)/box.zw;return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.?texture2D(m1,u).r:wd(p).r;}

float hgt(vec2 p){float s=1./max(uR*2.,.12);float l=floor(log2(s));float f=exp2(l);vec2 q=mat2(.8,.6,-.6,.8)*p,w=mat2(.28,.96,-.96,.28)*p;return vn(q*f*1.3)*.75+vn(w*f*2.9+7.)*.2;}`)
    .replace('#include <color_fragment>', `
vec2 p=vWp.xz;if(p.x>0.&&p.x<11.&&p.y>-9.&&p.y<0.)discard;vec2 uv=(p-box.xy)/box.zw;float in_=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
vec3 a=texture2D(m1,uv).rgb*in_,b=texture2D(m2,uv).rgb*in_;if(in_<.5){vec3 w=wd(p);a=vec3(w.r,w.g,0.);b=vec3(w.b,0.,0.);}float n1=vn(p*.35),n2=vn(p*2.3),n3=vn(p*11.);
float ed=(n1-.5)*.05+(n2-.5)*.035;float aa=.012+fwidth(a.r)*1.;
float road=smoothstep(.5-aa,.5+aa,a.r+ed*.6),wat=smoothstep(.5-aa,.5+aa,a.g+ed*.5),rail=smoothstep(.5-aa,.5+aa,a.b);float mj=smoothstep(.5,.53,b.b),pit=smoothstep(.49,.52,b.g+ed),park=smoothstep(.45,.6,b.r+ed);
bool yard=p.x>-60.&&p.x<74.&&p.y>-60.&&p.y<62.;
vec3 snow=mix(vec3(.62,.67,.82),vec3(.82,.85,.93),n1*.6+n2*.4);
vec3 c=snow;c=mix(c,c*vec3(.9,.97,.92),park*.7);c=mix(c,mix(vec3(.66,.79,.66),snow,n2*.55+.15),pit*.75);
vec3 asp=mix(vec3(.335,.36,.42),vec3(.43,.46,.52),n2*.5+n3*.25);asp=mix(asp,snow,smoothstep(.62,.86,n1*.55+n2*.45)*.75);
float dd=(a.r-.5)*24.;float trF=exp(-distance(vWp,uCam)/130.);
#ifdef LITE
if(road>.01)
#endif
{vec2 tx=vec2(2.2/box.z,0.),tz=vec2(0.,2.2/box.w);vec2 gr=vec2(rdm(p+vec2(2.2,0.))-rdm(p-vec2(2.2,0.)),rdm(p+vec2(0.,2.2))-rdm(p-vec2(0.,2.2)));float gln=length(gr);gr/=gln+1e-5;
float lay=smoothstep(mix(.6,.05,uAcc),mix(.86,.62,uAcc),vn(p*.21+3.)*.6+vn(p*.9)*.4);asp=mix(asp,snow,(.06+.3*uAcc+.64*lay)*mix(.75,1.,trF));
float dw=dd+(vn(p*.13)-.5)*.9;float x=mod(dw,3.5)-1.75,y=abs(x)-.74;float gv=exp(-y*y/.035)*smoothstep(.9,1.6,dd)*smoothstep(.004,.02,gln);float al=dot(p,vec2(-gr.y,gr.x));float tread=.5+.5*sin(al*21.+abs(y)*26.*sign(x));
float wo=smoothstep(.3,.6,vn(p*.17+20.));gv*=.45+.55*wo;gT=gr*sign(x)*(y*gv*-5.5)*trF+vec2(-gr.y,gr.x)*(tread-.5)*gv*.5*trF;
float rx=gln*12.;float wide=smoothstep(3.4,4.2,dd);float lc=(1.-smoothstep(.09,.17,abs(rx-.16)))*wide*step(gln,.12);float dl=mod(dd,3.2);float ldash=(1.-smoothstep(.07,.13,abs(dl-1.6)*1.))*step(.45,fract(al/7.))*smoothstep(4.2,5.,dd)*step(1.6,rx);float wear=.45+.55*smoothstep(.25,.6,vn(p*1.7+30.));vec3 dark=mix(vec3(.15,.155,.2),vec3(.23,.235,.29),n2*.6+n3*.4);asp=mix(dark,asp,smoothstep(.0,1.,(.06+.3*uAcc+.64*lay)*1.1));asp=mix(asp,vec3(.95,.62,.12),lc*wear*(1.-lay*.75));asp=mix(asp,vec3(.86,.88,.93),ldash*wear*(1.-lay*.75));
asp=mix(asp,mix(mix(vec3(.13,.15,.2),vec3(.3,.34,.43),tread*.5),snow*vec3(.6,.68,.86),uAcc*.75),gv*.85);float pud=smoothstep(.56,.68,vn(p*.11+40.)*.65+vn(p*.5+2.)*.35)*smoothstep(.4,1.4,dd);asp=mix(asp,vec3(.1,.12,.18),pud*(.85-.5*uAcc));pud*=1.-uAcc*.7;gW=max(gv*.6*(1.-uAcc*.6),pud)*road;gS=1.-max(road*(1.-lay*.6),wat);}
float rim=smoothstep(.5,.56,a.r)*(1.-smoothstep(.56,.62,a.r));asp=mix(asp,snow,rim*.5);asp=mix(asp,asp*.86,mj);c=mix(c,asp,road);
c=mix(c,mix(vec3(.45,.42,.42),vec3(.72,.73,.77),n3),rail*.9);
c=mix(c,mix(vec3(.5,.72,.88),vec3(.82,.92,.98),smoothstep(.4,.75,n1*.6+n2*.4)),wat);
if(in_<.5&&wat>.01){float ks=1./max(1.,uR/110.);float q1=vn(p*.0045*ks)*.6+vn(p*.017*ks+5.)*.4,q2=vn(p*.06*ks+9.);vec3 sea=mix(vec3(.05,.17,.34),vec3(.1,.29,.47),q1);sea=mix(sea,vec3(.74,.84,.93),smoothstep(.62-.14*uAcc,.68-.14*uAcc,q1*.7+q2*.3)*.85);c=mix(c,sea,wat);}
if(yard){vec2 q=(p-vec2(36.,26.))/vec2(1.55,1.);float r=length(max(abs(q)-vec2(8.,6.),0.))+min(max(abs(q.x)-8.,abs(q.y)-6.),0.);float ln=1.-smoothstep(.06,.1,abs(abs(r-8.5)-1.2));c=mix(c,vec3(.93,.72,.62),ln*.55*step(-45.,p.y));}
diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_maps>', `
#ifdef LITE
{vec3 wn=normalize(vec3((n1-.5)*.34+(n2-.5)*.12,1.,(vn(p*.35+9.)-.5)*.34)*vec3(1.-road,1.,1.-road)+vec3(-gT.x,0.,-gT.y)*road*.5);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}
#else
{float e=max(uR*.05,.006);float fad=exp(-distance(vWp,uCam)/max(uR*26.,3.));float h0=hgt(p),hx=hgt(p+vec2(e,0.)),hz=hgt(p+vec2(0.,e));vec3 wn=normalize(vec3((h0-hx)*.8*(1.-road*.6),1.,(h0-hz)*.8*(1.-road*.6))*vec3(fad,1.,fad)+vec3(0.,0.,0.)+vec3(vn(p*.16)-.5,0.,vn(p*.16+9.)-.5)*.34*(1.-road)+vec3(vn(p*.55)-.5,0.,vn(p*.55+5.)-.5)*.2*(1.-road)+vec3(-gT.x,0.,-gT.y)*road*(1.-gW*.6));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}
#endif
`)
    .replace('#include <opaque_fragment>', `
#ifdef LITE
{vec3 V=normalize(cameraPosition-vWp);float ao=clamp(1.-(distance(vWp.xz,uBall.xz)-uR*.15)/(uR*1.05),0.,1.);outgoingLight*=1.-ao*ao*.6;vec3 L=texture2D(lm,uv).rgb*in_;outgoingLight+=L*L*diffuseColor.rgb*uNight*1.25+diffuseColor.rgb*uSunC*vec3(.3,.36,.55)*.16*gS;
float wt=max(gW,wat*.75);if(wt>.02)outgoingLight=mix(outgoingLight,mix(uFog,uMid,V.y),wt*(.12+.55*(1.-V.y)));}
#else
{vec3 V=normalize(cameraPosition-vWp);float s1=max(uR*.035,.004);vec2 g=floor(p/s1);float sp=step(.9988,h21(g))*exp(-distance(vWp,uCam)/max(uR*12.,1.5));outgoingLight+=sp*uSunC*(.9-.4*uNight);
float ao=clamp(1.-(distance(vWp.xz,uBall.xz)-uR*.15)/(uR*1.05),0.,1.);outgoingLight*=1.-ao*ao*.55;vec3 L=texture2D(lm,uv).rgb*in_;outgoingLight+=L*L*diffuseColor.rgb*uNight*1.25;
vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz);float sl=dot(wN,uSun);outgoingLight+=diffuseColor.rgb*uSunC*vec3(.3,.36,.55)*(clamp((sl+.6)/1.6,0.,1.)-max(sl,0.))*.65*gS;outgoingLight+=uSunC*vec3(.8,.75,1.)*pow(max(dot(-V,uSun),0.),5.)*.22*gS;
float wt=max(gW,wat*.75);if(uWet>.5&&wt>.02){vec4 rc=uRM*vec4(vWp.x+(vn(p*3.4)-.5)*.16,0.,vWp.z+(vn(p*3.4+7.)-.5)*.16,1.);vec2 ru=rc.xy/rc.w;ru+=(wN.xz)*.008;float F=.16+.84*pow(1.-max(V.y,0.),3.);vec3 rf=(texture2D(uRefl,ru).rgb*.5+texture2D(uRefl,ru+vec2(0.,.008)).rgb*.25+texture2D(uRefl,ru-vec2(0.,.012)).rgb*.25);outgoingLight=mix(outgoingLight,rf,clamp(F*wt*.95,0.,.9));}
else if(wt>.02){vec3 rr=reflect(-V,vec3(0.,1.,0.));outgoingLight=mix(outgoingLight,skyC(rr),wt*(.1+.6*pow(1.-max(V.y,0.),3.)));}}
#endif
outgoingLight=fogIt(outgoingLight,vWp,cameraPosition);
#include <opaque_fragment>`);
};
const ground = new T.Mesh(new T.PlaneGeometry(150000, 150000, 1, 1).rotateX(-PI / 2), gMat); ground.receiveShadow = true; ground.position.set(-13000, 0, 0); scene.add(ground);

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
const sky = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 uTop,uMid,uFog,uSunC,uSun;uniform float uNight,uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;
#ifdef LITE
a=.55;for(int i=0;i<2;i++)
#else
for(int i=0;i<5;i++)
#endif
{s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(uFog,uMid,smoothstep(0.,.22,h));c=mix(c,uTop,smoothstep(.12,.75,h));float s=max(dot(v,uSun),0.);c+=uSunC*(pow(s,7.)*.34+pow(s,70.)*(.9-.3*uNight)+smoothstep(.9986,.9992,s)*mix(9.,3.,uNight)+pow(s,18.)*.3*(1.-uNight));
vec2 q=v.xz/(h+.14)*.95+uT*.005;vec2 sd=normalize(uSun.xz+.001)*.16;float n=fb(q*vec2(1.,1.5)),
#ifdef LITE
n2=n-.04;
#else
n2=fb((q+sd)*vec2(1.,1.5));
#endif
float cl=smoothstep(.46,.78,n);float lit=clamp(.55+(n-n2)*3.4,0.,1.);
vec3 cd=mix(uMid*.55+uTop*.2,uFog*.55+uSunC*.95,lit*(.45+.55*pow(s,2.)))*(1.-.35*uNight);c=mix(c,cd,cl*.8*smoothstep(.015,.16,h));c+=uSunC*cl*(1.-cl)*pow(s,10.)*1.6;
vec2 st=floor(v.xz/(h+.35)*130.);float k=h21(st);c+=step(.9945,k)*uNight*smoothstep(.05,.3,h)*(.5+.5*sin(uT*2.+k*900.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
const TOD = [ // [t, 위, 가운데, 지평선, 빛, 빛 세기, 하늘빛 세기, 높이, 밤, 방향]
  [0, '#4a6fc4', '#f2a07c', '#ffc678', '#ffc183', 5.6, 1.25, .34, .22, 2.45],
  [.16, '#3d4fae', '#ee7f72', '#ffa25e', '#ffa873', 5.4, 1.2, .24, .42, 2.6],
  [.3, '#33387c', '#ad5c86', '#ff8068', '#ff9a88', 3.9, 1.25, .26, .75, 2.7],
  [.42, '#161d55', '#534788', '#b2709f', '#dccdea', 2.3, 1.2, .5, 1, 2.2],
  [.56, '#0b1440', '#303c7c', '#7d6ca6', '#ccd3ee', 2.5, 1.2, .72, 1, 1.6],
  [.74, '#1f2860', '#6b5590', '#d58a90', '#ffc0a8', 3.1, 1.15, .42, .9, 1.2],
  [.88, '#4452ac', '#f2937c', '#ffbd78', '#ffbd80', 5.6, 1.2, .3, .5, .9],
  [1, '#5b88da', '#ffc59c', '#ffdfb2', '#ffd9a2', 5.6, 1.35, .42, .15, .75]].map(a => a.map((v, i) => i > 0 && i < 5 ? new T.Color(v) : v));
const tc = new T.Color();
function setTOD(t) {
  let i = 0; while (i < TOD.length - 2 && t > TOD[i + 1][0]) i++; const a = TOD[i], b = TOD[i + 1], k = sm(a[0], b[0], t);
  U.uTop.value.copy(a[1]).lerp(b[1], k); U.uMid.value.copy(a[2]).lerp(b[2], k); U.uFog.value.copy(a[3]).lerp(b[3], k); U.uSunC.value.copy(a[4]).lerp(b[4], k);
  sun.color.copy(U.uSunC.value); sun.intensity = lerp(a[5], b[5], k); hemi.intensity = lerp(a[6], b[6], k); hemi.color.copy(U.uMid.value).lerp(tc.set('#a9b0dc'), .72); hemi.groundColor.copy(U.uFog.value).lerp(tc.set('#77708c'), .6);
  const e = lerp(a[7], b[7], k) * PI / 2, az = lerp(a[9], b[9], k); U.uSun.value.set(cos(az) * cos(e), sin(e), sin(az) * cos(e)).normalize(); U.uNight.value = lerp(a[8], b[8], k);
}

// ═════ 나무껍질·솔잎 질감 그림 ═════
{ const mk = (f) => { const c = document.createElement('canvas'); c.width = c.height = 256; f(c.getContext('2d'), rng(11)); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; };
  U.tBark.value = mk((g, r) => { g.fillStyle = '#5d4433'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, l = 14 + r() * 46, v = r(); g.strokeStyle = v < .5 ? `rgba(30,18,12,${.25 + r() * .4})` : `rgba(160,126,98,${.15 + r() * .35})`; g.lineWidth = 1 + r() * 3.4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r() * 8 - 4, y + l * .3, x + r() * 10 - 5, y + l * .7, x + r() * 6 - 3, y + l); g.stroke(); } });
  U.tNeed.value = mk((g, r) => { g.fillStyle = '#31442f'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const x = r() * 256, y = r() * 256, a = PI / 2 + (r() - .5) * 1.5, l = 8 + r() * 15, v = r(); g.strokeStyle = v < .4 ? '#1a2a1e' : v < .8 ? '#6d8a5d' : '#a7bf8c'; g.lineWidth = .8 + r() * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke(); } }); }

// 나무·천·털·종이·플라스틱·금속 질감 (한 장의 겹 텍스처)
{ const S = 256, LN = 6, data = new Uint8Array(S * S * 4 * LN), paint = [
  (g, r) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 1) { const v = 168 + 40 * sin(y * .21 + 3 * sin(y * .045)) + r() * 26; g.fillStyle = `rgba(${v},${v},${v},.75)`; g.fillRect(0, y, S, 1); } for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(70,70,70,${.1 + r() * .3})`; g.lineWidth = .6 + r(); const y = r() * S, x = r() * S; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y + r() * 4, x + 60, y - r() * 4, x + 60 + r() * 60, y); g.stroke(); } for (let k = 0; k < 2; k++) { const x = 60 + k * 120, y = 70 + k * 100; for (let q = 9; q > 0; q--) { g.strokeStyle = `rgba(60,60,60,${.12 + .03 * q})`; g.beginPath(); g.ellipse(x, y, q * 3, q * 1.4, 0, 0, TAU); g.stroke(); } } },
  (g, r) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, S, S); const c = 16; for (let y = 0; y < S / c; y++) for (let x = 0; x < S / c; x++) for (const s of [-1, 1]) { g.save(); g.translate(x * c + c / 2 + s * 3.6, y * c + c / 2); g.rotate(s * .5); const q = g.createRadialGradient(0, 0, 0, 0, 0, 8); q.addColorStop(0, '#f4f4f4'); q.addColorStop(.7, '#bdbdbd'); q.addColorStop(1, '#6a6a6a'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 3.9, 8.4, 0, 0, TAU); g.fill(); g.restore(); } },
  (g, r) => { g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5200; i++) { const v = 95 + r() * 155, x = r() * S, y = r() * S, a = r() * TAU, l = 4 + r() * 8; g.strokeStyle = `rgba(${v},${v},${v},.6)`; g.lineWidth = .9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l, y + sin(a) * l, x + cos(a + .7) * l * 1.5, y + sin(a + .7) * l * 1.5); g.stroke(); } },
  (g, r) => { g.fillStyle = '#d6d6d6'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { const v = 150 + r() * 100; g.strokeStyle = `rgba(${v},${v},${v},.4)`; g.lineWidth = .7; const x = r() * S, y = r() * S, a = r() * TAU, l = 3 + r() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.stroke(); } for (let y = 0; y < S; y += 16) { g.fillStyle = 'rgba(110,110,110,.13)'; g.fillRect(0, y, S, 2); } },
  (g, r) => { g.fillStyle = '#dedede'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2400; i++) { const v = 195 + r() * 50; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.arc(r() * S, r() * S, .7 + r() * 1.4, 0, TAU); g.fill(); } for (let i = 0; i < 34; i++) { g.strokeStyle = `rgba(150,150,150,${.15 + r() * .3})`; g.lineWidth = .7; const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 60 - 30, y + r() * 60 - 30); g.stroke(); } g.fillStyle = 'rgba(120,120,120,.5)'; g.fillRect(0, 126, S, 2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, 128, S, 1.5); },
  (g, r) => { for (let y = 0; y < S; y++) { const v = 150 + r() * 90; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, S, 1); } }];
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); paint.forEach((f, i) => { f(g, rng(31 + i)); data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); });
  const t = new T.DataArrayTexture(data, S, S, LN); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.tToy.value = t; }
// 물건마다 재질 정하기: 12 나무 13 뜨개천 14 털 15 종이 16 플라스틱 17 금속
const MATK = { 12: 'pencil brush desk chair tdesk piano board recorder bench seesaw bat crate broom snack', 13: 'bag hat scarf glove pcase umb xbox', 14: 'teddy tongtong dino dog dungi cat', 15: 'book notebook sketch parcel ddakji tissue milk pcup origami sticker gift wall lunch', 16: 'block blockl dice domino robot ttrain mcar top yoyo button glue glue2 eraser crayon castanet ballc cone sled kick shuttle hula rope bottle cup recycle milkbox bin locker soccer basket mitt vending mailbox slide swing jungle hydrant cap marble gonggi paint ruler scissors tv', 17: 'can clip goal hoop lamp signal sign tambourine' };
const matOf = {}; for (const k in MATK) for (const i of MATK[k].split(' ')) matOf[i] = +k;
function dress(g, d) { const w = g.attributes.aW, n = w.count, code = matOf[d.id] || 0, sc = new Float32Array(n).fill(1 / max(.01, d.s && !d.kid ? max(d.s, .6 * cbrt(d.sz[0] * d.sz[1] * d.sz[2])) : cbrt(d.sz[0] * d.sz[1] * d.sz[2]))); if (code) for (let i = 0; i < n; i++) if (!w.array[i]) w.array[i] = code; if (!g.attributes.aT || !d.kid) g.setAttribute('aT', new T.BufferAttribute(sc, 1)); return g; }

// 간판 글씨 (가로 32개, 세로 16개)
{ const c = document.createElement('canvas'); c.width = c.height = 1024; const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; U.tSign.value = t;
  const H = ['편의점', '떡볶이·김밥', '행복약국', '송내빵집', '우리문구', '치킨호프', '미소치과', '꿈나무서점', '한솥밥집', '머리방', '안경나라', '태권도', '피아노학원', '부동산', '세탁소', '꽃집', '왕만두', '국수마을', '커피', '정육점', '과일가게', '철물점', '동네슈퍼', '칼국수', '분식천국', '반찬가게', '사진관', '핸드폰', '수학교실', '돈까스', '붕어빵', '노래방'], V = ['노래방', '당구장', '미용실', '치과', '태권도', '약국', '만화방', '독서실', '김밥', '피시방', '영어학원', '호프', '국밥', '찜질방', '미술학원', '족발'], BGc = ['#1d8f55', '#d9382e', '#f4f6fa', '#1f4fb0', '#ffcf2e', '#6a2fa0', '#1b1e2a', '#ef7a1c'], FG = ['#ffffff', '#fff3b0', '#c9282d', '#ffffff', '#b3201d', '#ffe14d', '#ff6bb0', '#ffffff'];
  const draw = () => { const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; H.forEach((n, i) => { const x = (i % 4) * 256, y = (i >> 2) * 64, k = (i * 5 + (i >> 3)) % 8; g.fillStyle = BGc[k]; g.fillRect(x, y, 256, 64); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, 256, 6); g.fillStyle = FG[k]; let f = 48; do g.font = `${f}px "Black Han Sans",Jua,"Noto Sans KR","Apple SD Gothic Neo",sans-serif`; while (g.measureText(n).width > 226 && f-- > 20); g.fillText(n, x + 128, y + 34); }); V.forEach((n, i) => { const x = i * 64, y = 512, k = (i * 3 + 1) % 8; g.fillStyle = BGc[k]; g.fillRect(x, y, 64, 512); g.fillStyle = FG[k]; const q = [...n], f = min(54, 440 / q.length); g.font = `${f}px "Black Han Sans",Jua,"Noto Sans KR",sans-serif`; q.forEach((ch, j) => g.fillText(ch, x + 32, y + 256 + (j - (q.length - 1) / 2) * f * 1.5)); g.strokeStyle = FG[k]; g.lineWidth = 3; g.strokeRect(x + 4, y + 6, 56, 500); }); t.needsUpdate = true; };
  draw(); document.fonts?.load('40px "Black Han Sans"', '편의점').then(draw).catch(() => { }); }

// ═════ 물건 종류 준비 ═════
const TY = {}, types = [];
for (const d of DEFS) { // 지오메트리는 한 번만
  d.i = types.length; d.geo = d.f(); const bb = d.geo.boundingBox, sz = bb.getSize(new T.Vector3()); d.sz = [sz.x, sz.y, sz.z]; dress(d.geo, d); d.cx = (bb.min.x + bb.max.x) / 2; d.cz = (bb.min.z + bb.max.z) / 2; d.y0 = bb.min.y;
  d.sv = d.s || cbrt(sz.x * sz.y * sz.z); if (d.kid) d.sv = .5; if ((!d.unit || d.proc) && !d.land) { DET.lo = true; d.lo = dress(d.f(), d); DET.lo = false; if (d.lo.attributes.position.count > d.geo.attributes.position.count * .75) d.lo = null; } d.tints = d.tint && d.tint.map(c => new T.Color(c)); types.push(d); TY[d.id] = d;
}
TY.mount.sv = 118; TY.moon.sv = 122; TY.supia.sv = 30; TY.pav.sv = 9.5; TY.water.sv = 34; TY.airport1.sv = 150; TY.airport2.sv = 150; TY.gimpo.sv = 145; TY.inbridge.sv = 190; TY.yjbridge.sv = 125; TY.stadium.sv = 92; TY.wheel.sv = 58;

// ═════ 세상 만들기 ═════
// 실제 위도·경도 → 게임 좌표(미터). 원점 = 솔안초
const MPD = 1.1915459846293355 * (1527 / 1920) * 256 * 2 ** 17 / 360;
const ll = (la, lo) => { const y = a => Math.log(Math.tan(a * PI / 360 + PI / 4)) * 180 / PI; return [(lo - 126.750852) * MPD, -(y(la) - y(37.485586)) * MPD]; };
let N = 0; const CAP = 96000;
const I = { t: new Uint16Array(CAP), x: new Float32Array(CAP), z: new Float32Array(CAP), y: new Float32Array(CAP), a: new Float32Array(CAP), sx: new Float32Array(CAP), sy: new Float32Array(CAP), sz: new Float32Array(CAP), s: new Float32Array(CAP), hx: new Float32Array(CAP), hz: new Float32Array(CAP), h: new Float32Array(CAP), r: new Float32Array(CAP), st: new Uint8Array(CAP), c: new Float32Array(CAP * 3) };
const LV = [2, 14, 90], grids = LV.map(() => new Map()), gk = (a, b) => (a + 40000) * 90000 + b + 40000;
const byType = [], bigs = [];
function put(id, x, z, a = 0, o = {}) {
  const d = TY[id], i = N++; const k = o.k || 1, sx = o.sx || k, sy = o.sy || k, sz = o.sz || k;
  I.t[i] = d.i; I.x[i] = x; I.z[i] = z; I.y[i] = o.y || 0; I.a[i] = a; I.sx[i] = sx; I.sy[i] = sy; I.sz[i] = sz;
  I.hx[i] = d.sz[0] * sx / 2; I.hz[i] = d.sz[2] * sz / 2; I.h[i] = d.sz[1] * sy; I.s[i] = d.unit ? cbrt(sx * sy * sz) : d.sv * cbrt(sx * sy * sz); I.r[i] = hypot(I.hx[i], I.hz[i]); I.st[i] = 0;
  const c = o.c || (d.tints ? d.tints[floor(random() * d.tints.length)] : null); I.c[i * 3] = c ? c.r : 1; I.c[i * 3 + 1] = c ? c.g : 1; I.c[i * 3 + 2] = c ? c.b : 1;
  const l = I.r[i] < 1.5 ? 0 : I.r[i] < 12 ? 1 : 2, g = grids[l], key = gk(floor(x / LV[l]), floor(z / LV[l])); if (I.r[i] > 180) bigs.push(i); else { let arr = g.get(key); if (!arr) g.set(key, arr = []); arr.push(i); } byType[d.i].push(i); return i;
}
const BC = ['#e9dfd0', '#dfe6ee', '#f0e3cf', '#d9dfe6', '#ead6c6', '#e3e8dc', '#f1ead9'].map(c => new T.Color(c)), VC = ['#c98b6b', '#d8b18a', '#b97a62', '#d9cdbd', '#c7b9a6', '#e0c9a6', '#a9786a'].map(c => new T.Color(c)), SC = ['#d6dde6', '#e6d5c3', '#c6d3de', '#e9e2d6', '#cfc6c0'].map(c => new T.Color(c));
let LANDS = [], landIdx = {}, moonI = -1, moonPos = [0, 0];
function buildWorld(seed) {
  N = 0; bigs.length = 0; grids.forEach(g => g.clear()); byType.length = 0; types.forEach(() => byType.push([])); LANDS = []; landIdx = {};
  const r = rng(seed), rr = (a, b) => a + r() * (b - a), pick = a => a[floor(r() * a.length)], rot = () => r() * TAU;
  // ── 교실 (x 0~11, z -9~0) 남쪽이 운동장으로 열려 있음
  const scat = (ids, n, x0, x1, z0, z1, o = {}) => { for (let i = 0; i < n; i++) { let x, z, t = 0; do { x = rr(x0, x1); z = rr(z0, z1); } while (hypot(x - 5.5, z + 3.6) < .17 && t++ < 9); put(pick(ids), x, z, rot(), o); } };
  const S1 = ['gonggi', 'marble', 'crayon', 'clip', 'eraser', 'pencil', 'candy'];
  for (let i = 0; i < 46; i++) { const a = rot(), d = .2 + r() * 1.5; put(pick(S1), 5.5 + cos(a) * d, -3.6 + sin(a) * d, rot()); }
  scat(S1, 120, .5, 10.5, -7.6, -.4); scat(['glue', 'ddakji', 'tangerine', 'milk', 'scissors', 'ruler', 'origami', 'castanet'], 85, .5, 10.5, -7.6, -.3);
  scat(['book', 'pcase', 'shoe', 'cup', 'bottle', 'recorder', 'tambourine', 'tissue'], 62, .5, 10.5, -7.7, -.3); scat(['teddy', 'globe', 'ballc', 'plant', 'bin', 'broom'], 15, .7, 10.3, -7.7, -.5);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = 1.5 + i * 2, z = -6.1 + j * 4.3, c = hypot(x - 5.5, z + 3.6) < 1.3; if (c) continue; put('desk', x + rr(-.1, .1), z, rr(-.1, .1)); put('chair', x + rr(-.1, .1), z + .52, PI + rr(-.3, .3)); if (r() < .9) put('bag', x + .5, z + rr(-.1, .5), rot()); }
  for (let i = 0; i < 5; i++) put('bag', rr(1, 10), rr(-7, -1), rot());
  const S2 = ['button', 'block', 'block', 'blockl', 'dice', 'top', 'domino', 'jelly', 'sticker', 'lolli', 'choco', 'cookie', 'brush', 'paint', 'cap', 'acorn', 'yoyo', 'mcar'], S3 = ['onigiri', 'apple', 'banana', 'can', 'pcup', 'notebook', 'sketch', 'glue2', 'robot', 'dino', 'ttrain', 'shuttle', 'rope', 'lunch', 'hat', 'hoppang', 'blockl', 'mcar'];
  for (let i = 0; i < 70; i++) { const a = rot(), d = .16 + r() * 1.7; put(pick(S2), 5.5 + cos(a) * d, -3.6 + sin(a) * d, rot()); }
  scat(S2, 420, .5, 10.5, -7.8, -.3); scat(S3, 190, .5, 10.5, -7.8, -.3); scat(['hula', 'xbox', 'gift', 'robot', 'teddy', 'dino', 'scarf', 'umb', 'racket', 'bat', 'mitt'], 34, .8, 10.2, -7.6, -.5);
  for (const [cx, cz, t] of [[2.4, -3.4, 'block'], [8.7, -3, 'blockl'], [5.6, -6.9, 'domino'], [3.9, -1.3, 'mcar']]) for (let i = 0; i < 26; i++) { const a = rot(), d = r() * .42; put(t, cx + cos(a) * d, cz + sin(a) * d, rot()); }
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
  const Y1 = ['duck', 'duck', 'snowb', 'leaf', 'hat', 'scarf', 'glove', 'bung', 'hoppang', 'potato', 'can', 'pcup', 'shuttle', 'rope', 'apple', 'robot', 'mcar', 'acorn', 'dino'], Y2 = ['hula', 'racket', 'bat', 'mitt', 'umb', 'gift', 'parcel', 'crate', 'shovel', 'milkbox', 'soccer', 'basket', 'cone', 'sled', 'ballc', 'bag', 'duck', 'trash'];
  scat(Y1, 330, -6, 40, .6, 30); scat(Y2, 230, -8, 66, 1.5, 52); scat(['jar', 'pot', 'recycle', 'snowman', 'bench', 'vending', 'bike', 'kick', 'gift', 'parcel', 'xbox', 'sled'], 90, -8, 68, 4, 56);
  for (let i = 0; i < 9; i++) put('duck', 3 + i * .32, 1.6 + sin(i) * .1, 0, { k: 1 + i * .12 });
  put('slide', 20, 18, .6); put('swing', 30, 8, .2); put('jungle', 11, 20, .3); put('seesaw', 25, 24, 1); put('seesaw', 4, 15, .4); put('goal', 15, 36, PI / 2); put('goal', 57, 26, -PI / 2); put('hoop', 42, 4, 0); put('hoop', 52, 6, .3); put('flag', 38, -9, 0); put('snowman', 7, 9, .2); put('slide', 46, 42, 2);
  for (let i = 0; i < 26; i++) { const t = i / 26; put(pick(['tree', 'pine', 'tree', 'pine2']), t < .5 ? -5 + t * 150 : 69 + rr(-2, 2), t < .5 ? 51 + rr(-2, 2) : 50 - (t - .5) * 112, rot(), { k: rr(.7, 1.15) }); }
  put('xmas', 30, 46, 0); scat(['bench', 'vending', 'mailbox', 'moto', 'person1', 'person2', 'sign', 'snack'], 24, 0, 66, 38, 58); put('sbus', 52, 50, PI / 2 + .1); put('food', 30, 56, PI / 2); put('car1', 60, 36, .1); put('car2', 60, 30, 0); put('car3', 63, 18, .1);
  // ── 부천: 실제 건물·길
  const lm = [['songnae', 37.48835, 126.75275, -.1, 62], ['jungdong', 37.48635, 126.76405, .06, 60], ['bucheonst', 37.4842, 126.7812, .13, 62], ['cityhall', 37.50352, 126.76604, .14, 75], ['dept', 37.5043, 126.76206, .14, 66], ['hospital', 37.49845, 126.76285, .14, 60], ['supia', 37.5046, 126.7471, .3, 44], ['water', 37.49984, 126.74425, .9, 64], ['pav', 37.49945, 126.7668, 0, 14], ['mount', 37.4775, 126.7605, 0, 175]];
  const keep = []; for (const [id, la, lo, a, rad] of lm) { const [x, z] = ll(la, lo); keep.push([x, z, rad]); const i = put(id, x, z, a); LANDS.push(i); landIdx[id] = i; }
  const clear = (x, z, m = 0) => keep.every(k => hypot(x - k[0], z - k[1]) > k[2] + m);
  const rg = new Map(), rk = (x, z) => floor(x / 16) * 4096 + floor(z / 16); for (const L of [CITY.edge, CITY.cars]) for (const e of L) { const k = rk(e[0], e[1]); rg.has(k) ? rg.get(k).push(e) : rg.set(k, [e]); }
  const roadD = (x, z) => { let m = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of rg.get(rk(x + i * 16, z + j * 16)) || []) m = min(m, hypot(x - e[0], z - e[1])); return m; };
  for (const [x, z, w, d, a, resi] of CITY.b) {
    if (!clear(x, z, min(w, 40) / 2)) continue; const q = -a * PI / 180, el = w / d, ar = w * d;
    if (resi && el > 1.7 && w > 20) { const h = rr(38, 66); put(h > 50 ? 'apt2' : 'apt', x, z, q, { sx: w, sz: max(d, 10), sy: h, c: pick(BC) }); }
    else if (resi && ar > 260) { const h = rr(40, 72), sw = d > w; put(h > 52 ? 'apt2' : 'apt', x, z, sw ? q + PI / 2 : q, { sx: sw ? d : w, sz: sw ? w : d, sy: h, c: pick(BC) }); }
    else if (ar > 1500) put('mart', x, z, q, { sx: w, sz: d, sy: rr(16, 30), c: pick(SC) });
    else if (ar > 380) { const h = rr(18, 52); put(r() < .25 ? 'mart' : h > 36 ? 'tower3' : h > 26 ? 'tower2' : 'tower', x, z, q, { sx: w, sz: d, sy: h, c: pick(r() < .5 ? SC : VC) }); }
    else if (ar > 150 || roadD(x, z) < 12 && r() < .6) put('shop', x, z, q, { sx: w, sz: d, sy: rr(8, 17), c: pick(SC) });
    else put('villa', x, z, q, { sx: w, sz: d, sy: rr(7, 12), c: pick(VC) });
  }
  const yard = (x, z) => x > -45 && x < 70 && z > -48 && z < 60;
  for (const [x, z, a] of CITY.f) { if (!clear(x, z, 4) || yard(x, z)) continue; const q = -a * PI / 180, v = r(); if (v < .08) continue; if (v < .2 || roadD(x, z) < 13 && v < .72) put('shop', x, z, q, { sx: rr(8, 11), sz: rr(7, 9), sy: rr(3.6, 7), c: pick(SC) }); else put('villa', x, z, q, { sx: rr(9, 13), sz: rr(8, 11.5), sy: rr(7, 12.5), c: pick(VC) }); }
  const CAR = ['car1', 'car1', 'car2', 'car3', 'car4', 'car1', 'taxi', 'truck', 'bus1', 'bus2', 'police', 'food', 'sbus', 'moto'];
  for (const [x, z, a] of CITY.cars) if (!yard(x, z) && clear(x, z, -12)) put(pick(CAR), x, z, -a * PI / 180 + PI / 2 + (r() < .5 ? PI : 0));
  const near = (x, z) => hypot(x - 30, z - 10) < 420, ED = ['pole', 'tree', 'pine', 'lamp', 'tree', 'lamp', 'signal', 'stop', 'pine2', 'tree'], EN = ['pole', 'santa', 'student', 'lady', 'office', 'tree', 'person1', 'person2', 'bench', 'vending', 'mailbox', 'snack', 'grandma', 'moto', 'sign', 'lamp', 'bike', 'pine', 'hydrant', 'snowman', 'cat', 'food'];
  for (const [x, z] of CITY.edge) if (!yard(x, z) && clear(x, z, -12)) { const nr = near(x, z); if (!nr && r() < .35) continue; put(pick(nr ? EN : ED), x, z, rot(), { k: 1 }); if (nr) put(pick(EN), x + rr(-3, 3), z + rr(-3, 3), rot()); }
  // 동네 골목마다 잡동사니
  const M1_ = ['santa', 'student', 'lady', 'office', 'cop', 'worker', 'pole', 'parcel', 'crate', 'trash', 'jar', 'pot', 'recycle', 'milkbox', 'gift', 'bike', 'moto', 'kick', 'sled', 'snowman', 'cone', 'hydrant', 'mailbox', 'vending', 'bench', 'snack', 'cat', 'dog', 'pigeon', 'umb', 'shovel', 'person1', 'person2', 'grandma'], M2_ = ['recycle', 'vending', 'snack', 'food', 'car1', 'car4', 'tree', 'pine', 'stop', 'bench', 'bike', 'moto', 'snowman', 'jungle', 'slide', 'swing', 'truck', 'xmas'];
  for (let i = 0; i < 2600; i++) { const a = rot(), d = 62 + 330 * sqrt(r()), x = 30 + cos(a) * d, z = 5 + sin(a) * d; if (!yard(x, z) && clear(x, z, -12)) put(pick(M1_), x, z, rot()); }
  for (let i = 0; i < 1100; i++) { const x = rr(CITY.x0 + 30, CITY.x0 + CITY.w - 30), z = rr(CITY.z0 + 30, CITY.z0 + CITY.h - 30); if (!yard(x, z) && clear(x, z, -12)) put(pick(M2_), x, z, rot()); }
  const PE = ['person1', 'person2', 'santa', 'cop', 'worker', 'student', 'lady', 'office', 'grandma', 'student', 'office', 'lady']; let gi = 0;
  for (const [x, z] of CITY.edge) if (gi++ % 3 === 0 && !yard(x, z) && clear(x, z, -12)) { const n = 3 + floor(r() * 6), a = rot(); for (let i = 0; i < n; i++) put(pick(PE), x + cos(a) * (i - n / 2) * .85 + rr(-.3, .3), z + sin(a) * (i - n / 2) * .85 + rr(-.5, .5), rot()); }
  for (const [x, z, w] of CITY.park) if (clear(x, z, -25)) put(r() < .03 ? 'xmas' : w ? pick(['pine', 'pine2', 'tree']) : pick(['tree', 'pine', 'tree', 'bench', 'snowman']), x, z, rot(), { k: rr(.9, 1.7) });
  // 전철
  const ta = ll(37.4877, 126.7528), tb = ll(37.48678, 126.76397), tcc = ll(37.48411, 126.78273); const tr = (A, B2, t0, n, off) => { const dx = B2[0] - A[0], dz = B2[1] - A[1], L = hypot(dx, dz); for (let i = 0; i < n; i++) { const t = t0 + i * 20.2 / L; put('train', A[0] + dx * t - dz / L * off, A[1] + dz * t + dx / L * off, Math.atan2(dx, dz)); } };
  tr(ta, tb, .12, 8, 5); tr(ta, tb, .5, 8, -5); tr(tb, tcc, .1, 8, 4); tr(tb, tcc, .5, 8, -5);
  // ── 넓은 인천·부천: 영종도부터 부천까지 (지도에서 뽑은 점)
  const land = (id, la, lo, a, o) => { const [x, z] = ll(la, lo), i = put(id, x, z, a, o); LANDS.push(i); landIdx[id] = i; return [x, z, I.r[i]]; }, hl = (k, h) => ({ sx: k, sy: h, sz: k * .92 });
  const wk = [land('airport1', 37.4484, 126.4515, .5), land('airport2', 37.4672, 126.4335, .5 + PI), land('gimpo', 37.5583, 126.8005, -.6), land('inbridge', 37.4138, 126.5668, .957), land('yjbridge', 37.5446, 126.5812, 1.947), land('stadium', 37.4352, 126.6912, .2), land('wheel', 37.4722, 126.5965, .6),
    land('gyeyang', 37.553, 126.7146, 0, hl(620, 395)), land('munhak', 37.4304, 126.6776, .7, hl(360, 213)), land('sorae', 37.4517, 126.779, 0, hl(460, 300)), land('manwol', 37.47, 126.7153, .3, hl(330, 187)), land('wonmi', 37.4943, 126.7999, 1, hl(300, 167)), land('horyong', 37.3771, 126.4217, 0, hl(480, 244))];
  const wc = (x, z, m) => { for (const k of wk) if (abs(x - k[0]) < k[2] * .8 + m && hypot(x - k[0], z - k[1]) < k[2] * .72 + m) return false; return true; };
  for (const [x, z, R_] of WIDE.hills) if (wc(x, z, R_ * .8)) { const k = R_ * 1.15; put('hill', x, z, rot(), hl(k, k * rr(.42, .6))); }
  const b64 = atob(WIDE.p), n = WIDE.n, u8 = new Uint8Array(b64.length); for (let i = 0; i < u8.length; i++) u8[i] = b64.charCodeAt(i); const PX = new Int16Array(u8.buffer, 0, n), PZ = new Int16Array(u8.buffer, n * 2, n), PT = u8.subarray(n * 4, n * 5), PA = new Int8Array(u8.buffer, n * 5, n);
  const seaY = ll(37.47, 126.62)[0], a1_ = ll(37.492, 126.405), a2_ = ll(37.437, 126.478), AP = [a1_[0], a2_[0], a1_[1], a2_[1]];
  for (let i = 0; i < n; i++) { const x = PX[i] * 1.5, z = PZ[i] * 1.5, t = PT[i], a = PA[i] / 127 * PI; if ((t === 1 || t === 2) && x > AP[0] && x < AP[1] && z > AP[2] && z < AP[3]) continue; if (!wc(x, z, t === 9 ? -40 : t === 0 || t === 5 ? 8 : 45)) continue;
    if (t === 0) { const v = r(); if (v < .4) put('shop', x, z, -a, { sx: rr(9, 14), sz: rr(8, 11), sy: rr(4, 10), c: pick(SC) }); else if (v < .93) put('villa', x, z, -a, { sx: rr(10, 15), sz: rr(9, 13), sy: rr(8, 14), c: pick(VC) }); else put('tower', x, z, -a, { sx: rr(17, 22), sz: rr(15, 19), sy: rr(18, 27), c: pick(VC) }); }
    else if (t === 1) { if (r() < .1) put(pick(['tower2', 'tower3', 'mart']), x, z, -a, { sx: rr(34, 50), sz: rr(28, 40), sy: rr(30, 62), c: pick(SC) }); else put('town', x, z, -a, { sx: rr(84, 104), sz: rr(78, 96), sy: rr(11, 19), c: pick(VC) }); }
    else if (t === 2) { const so = x < seaY + 3000 && z > 5500 && r() < .12; if (so) put('sky3', x, z, -a, { sx: rr(42, 58), sz: rr(42, 58), sy: rr(130, 260), c: pick(BC) }); else put('danji', x, z, -a, { sx: rr(112, 130), sz: rr(104, 122), sy: rr(44, 82), c: pick(BC) }); }
    else if (t === 3) put('factory', x, z, -a, { sx: rr(90, 118), sz: rr(74, 96), sy: rr(13, 21), c: pick(SC) });
    else if (t === 4) put('forest', x, z, rot(), { k: rr(.9, 1.35) });
    else if (t === 5) { const k = PA[i] % 7 === 0; put(k ? pick(['tree', 'pole', 'stop']) : pick(CAR), x, z, k ? rot() : a + (r() < .5 ? PI : 0)); }
    else if (t === 6) put('ship', x, z, rot(), { k: rr(.7, 1.5) });
    else if (t === 7) { if (r() < .8) put('plane', x, z, .5 + floor(r() * 4) * PI / 2, { k: rr(.9, 1.3) }); }
    else if (t === 8) put('vinyl', x, z, floor(r() * 4) * PI / 2 + .2, { k: rr(.9, 1.2) });
    else if (t === 9) put('brseg', x, z, a); }
  for (const [la, lo, k, a] of [[37.461, 126.617, 5, .9], [37.4665, 126.6225, 4, .9], [37.345, 126.6255, 7, 1.57], [37.5615, 126.606, 4, .3]]) { const [x, z] = ll(la, lo); for (let i = 0; i < k; i++) put('crane', x + sin(a) * i * 62, z + cos(a) * i * 62, a + PI / 2); }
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
  const bcx = bx - cam.position.x, bcz = bz - cam.position.z, bcl = bcx * bcx + bcz * bcz + 1e-6, vis = quality.vis, lod = quality.lod, sr = quality.sh ? camS.d * 2.5 : -1e9, camx = cam.position.x, camz = cam.position.z, fx = cam.userData.fx, fz = cam.userData.fz, th = Math.tan(cam.fov * PI / 360) * cam.aspect * 1.25 + .12;
  for (let j = 0; j < L.length; j++) {
    const i = L[j]; if (I.st[i]) { if (I.st[i] === 1) { L[j] = L[L.length - 1]; L.pop(); j--; } continue; }
    const s = I.s[i]; if (s < D * .016) { I.st[i] = 1; continue; } if (D > 120 && s < D * (quality.lite ? .045 : .034)) continue;
    const dx = I.x[i] - bx, dz = I.z[i] - bz, q2 = dx * dx + dz * dz, rad = max(13, s * vis) + I.r[i] + D * (d.land || d.hill ? 30 : 3); if (q2 > rad * rad) continue;
    const cx = I.x[i] - camx, cz = I.z[i] - camz, f = cx * fx + cz * fz, sd = abs(cx * fz - cz * fx), sh = sr + I.r[i] + I.h[i] * 1.5, shd = sh > 0 && q2 < sh * sh && s > D * (D > 60 ? quality.lite ? .14 : .06 : .03);
    if (!shd && (f < -I.r[i] || sd > max(0, f) * th + I.r[i] * 1.3 + D)) continue;
    if (quality.lite && s > D * .5 && f > 0 && G.ph !== 'title') { const t = clamp((cx * bcx + cz * bcz) / bcl, 0, 1); if (t > 0 && t < .97) { const ex = abs(cx - bcx * t), ez = abs(cz - bcz * t); if (hypot(ex, ez) < I.r[i] * .8 + ball.R * .5 && I.h[i] + I.y[i] > lerp(cam.position.y, ball.R, t)) continue; } }
    let y = I.y[i], a = I.a[i]; if (d.move && s > D * .05) { const ph = G.T * 5 + i * 1.7; if (d.move === 2) { y += abs(sin(ph * .8)) * .1; a += sin(ph * .4) * .25; } else { a += sin(ph * .13) * .6; y += abs(sin(ph)) * .02 * s; } }
    tq.setFromAxisAngle(UP, a); tm.compose(tv.set(I.x[i], y, I.z[i]), tq, ts.set(I.sx[i], I.sy[i], I.sz[i])); wr(lo && I.s[i] < hypot(cx, cz, cam.position.y) * lod * (d.kid ? .6 : d.move ? .5 : d.proc ? 2 : 1) ? lo : hi, tm, i, shd);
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
bMat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp,vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vWp=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${UH}varying vec3 vO;${NOISE}`).replace('#include <color_fragment>', `float bn=vn3(vO*7.)*.5+vn3(vO*17.)*.32+vn3(vO*41.)*.18;diffuseColor.rgb*=mix(vec3(.72,.79,.95),vec3(1.),smoothstep(.2,.7,bn));diffuseColor.rgb*=.74+.26*smoothstep(-.9,.5,(vWp.y-uBall.y)/uR);`).replace('#include <normal_fragment_maps>', `
#ifdef LITE
normal=normalize(normal+normalMatrixF*(vec3(vn3(vO*9.),vn3(vO*9.+31.),.5)-.5)*uR*.5);
#else
{float e=.03;float a=vn3(vO*8.)+.35*vn3(vO*19.);vec3 g=vec3(vn3((vO+vec3(e,0,0))*8.)+.35*vn3((vO+vec3(e,0,0))*19.)-a,vn3((vO+vec3(0,e,0))*8.)+.35*vn3((vO+vec3(0,e,0))*19.)-a,vn3((vO+vec3(0,0,e))*8.)+.35*vn3((vO+vec3(0,0,e))*19.)-a);normal=normalize(normal-normalMatrixF*g*uR*1.25);}
#endif
`).replace('#include <opaque_fragment>', `{vec3 V=normalize(cameraPosition-vWp);vec3 wn=normalize(vWp-uBall);float fr=pow(1.-max(dot(V,wn),0.),2.5);outgoingLight+=uFog*fr*.3+diffuseColor.rgb*mix(vec3(.3,.26,.3),vec3(.3,.35,.62),uNight)*max(dot(V,wn),0.)*.5;float sl=dot(wn,uSun);outgoingLight+=diffuseColor.rgb*uSunC*mix(vec3(.5,.34,.3),vec3(.16,.32,.8),uNight)*(clamp((sl+.65)/1.65,0.,1.)-max(sl,0.))*1.1;outgoingLight+=uSunC*pow(max(dot(-V,uSun),0.),3.)*pow(1.-max(dot(V,wn),0.),2.)*.9;float sp=step(.985,h31(floor(vO*70.)));outgoingLight+=sp*uSunC*.35*max(dot(wn,uSun),0.);}\n#include <opaque_fragment>`).replace('varying vec3 vO;', 'varying vec3 vO;uniform mat3 normalMatrix;\n#define normalMatrixF normalMatrix\n'); };
const bm = new T.Mesh(bGeo, bMat); bm.castShadow = true; bm.receiveShadow = true; bg.add(bm);
const SCAP = 64; const stuckM = new Map(); let stuck = [];
function stickMesh(ti) { let m = stuckM.get(ti); if (!m) { m = new T.InstancedMesh(types[ti].geo, MATS, SCAP); m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(SCAP * 3).fill(1), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; bg.add(m); stuckM.set(ti, m); } return m; }
function clearStuck() { stuckM.forEach(m => { bg.remove(m); m.dispose(); }); stuckM.clear(); stuck = []; }
const q1 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3();
function stick(i) {
  const d = types[I.t[i]], Rr = ball.R; v1.set(I.x[i] - ball.x, I.y[i] + I.h[i] / 2 - Rr, I.z[i] - ball.z); const L = v1.length() || 1; v1.divideScalar(L);
  const kk = d.id === 'mount' ? .5 : d.id === 'moon' ? .75 : min(1, Rr * .78 / I.s[i]), half = min(I.hx[i], I.hz[i], I.h[i] / 2) * kk, want = clamp(L, Rr * .78, Rr * .9 + half * .5);
  q1.copy(ball.q).invert(); tq.setFromAxisAngle(UP, I.a[i]);
  const dirL = v1.clone().applyQuaternion(q1), rot = q1.clone().multiply(tq); // 가운데가 dirL*want에 오도록 기준점 보정
  const off = new T.Vector3(d.cx * I.sx[i], I.h[i] / 2 + d.y0 * I.sy[i], d.cz * I.sz[i]).multiplyScalar(kk).applyQuaternion(rot); const p = dirL.clone().multiplyScalar(want).sub(off), from = dirL.clone().multiplyScalar(L).sub(off);
  const c = new T.Color(I.c[i * 3], I.c[i * 3 + 1], I.c[i * 3 + 2]);
  stuck.push({ t: I.t[i], p, from, rot, sc: new T.Vector3(I.sx[i] * kk, I.sy[i] * kk, I.sz[i] * kk), c, s: I.s[i], top: want + max(I.hx[i], I.hz[i], I.h[i] / 2) * .9, age: 0, star: d.star });
}
function updStuck(dt) {
  const Rr = ball.R, cnt = new Map(); let j = 0;
  for (const s of stuck) { s.age += dt; if (s.top < Rr * 1.0 || s.s < Rr * .035) continue; stuck[j++] = s; } stuck.length = j;
  stuckM.forEach((m, ti) => { const d = types[ti]; if (d.lo) { const g = Rr > d.sv * 1.5 || ql > 3 ? d.lo : d.geo; if (m.geometry !== g) m.geometry = g; } });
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
const TN = 900, trail = { p: [], g: new T.BufferGeometry(), al: 0 };
{ trail.g.setAttribute('position', new T.BufferAttribute(new Float32Array(TN * 9), 3).setUsage(T.DynamicDrawUsage)); trail.g.setAttribute('aq', new T.BufferAttribute(new Float32Array(TN * 12), 4).setUsage(T.DynamicDrawUsage)); const ix = []; for (let i = 0; i < TN - 1; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } trail.g.setIndex(ix); }
const trM = new T.Mesh(trail.g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { ...U }, vertexShader: 'attribute vec4 aq;varying vec4 u;varying vec3 w;void main(){u=aq;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec4 u;varying vec3 w;uniform float uNight;uniform vec3 uFog,uSun,uSunC;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float h2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){if(w.x>0.&&w.x<11.&&w.z>-9.&&w.z<0.)discard;float R=u.w,e=abs(u.x);vec2 q=w.xz/R;float n=h2(q*2.6)*.55+h2(q*6.5)*.45;e+=(n-.5)*.14;
float fill=u.y;float in_=smoothstep(.8,.52,e);float tr=smoothstep(.25,.75,.5+.5*sin(u.z*7.5+abs(u.x)*6.))*in_;
float h=(-in_*.34-tr*.1+smoothstep(.56,.78,e)*smoothstep(1.,.8,e)*.3+(n-.5)*.2*smoothstep(1.,.8,e))*R*fill;
vec3 dx=dFdx(w),dy=dFdy(w),up=vec3(0.,1.,0.);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,up),r2=cross(up,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2)/max(abs(dt),1e-9);float gl=length(g);g*=min(1.,1.1/max(gl,1e-4));vec3 nn=normalize(up-g*1.5);float sh=max(dot(nn,uSun),0.)/max(uSun.y,.22);
float dk=clamp(1.-sh,0.,1.)*.62+in_*.24+tr*.1;float br=clamp(sh-1.,0.,1.)*.55;vec3 dc=mix(vec3(.36,.34,.62),vec3(.1,.15,.42),uNight);vec3 bc=mix(vec3(1.),uSunC,.45)*mix(1.1,.72,uNight);float k=smoothstep(-.3,.3,br-dk);vec3 c=mix(dc,bc,k);float a=clamp(mix(dk,br,k)+in_*.08,0.,.8)*fill*smoothstep(1.02,.86,e);gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); trM.frustumCulled = false; trM.renderOrder = 1; scene.add(trM);
function updTrail() {
  const P = trail.p, l = P[P.length - 1], Rr = ball.R, d = l ? hypot(ball.x - l[0], ball.z - l[1]) : 1e9; if (d > Rr * .3) { trail.al += l ? d / Rr : 0; P.push([ball.x, ball.z, Rr, trail.al, G.T]); if (P.length > TN) P.shift(); }
  if (trail.k = (trail.k || 0) + 1, trail.k % (quality.lite ? 4 : 2) && P.length > 40) return; const a = trail.g.attributes.position.array, u = trail.g.attributes.aq.array, n = P.length, life = 75;
  for (let i = 0; i < n; i++) { const c = P[i], A = P[max(0, i - 1)], B = P[min(n - 1, i + 1)]; let dx = B[0] - A[0], dz = B[1] - A[1]; const L = hypot(dx, dz) || 1; dx /= L; dz /= L; const w = c[2] * .86, y = .004 + c[2] * .0025, f = min(1, i / 25) * clamp(1.15 - (G.T - c[4]) / life, .0, 1), j = i * 9, k = i * 12; a[j] = c[0] - dz * w; a[j + 1] = y; a[j + 2] = c[1] + dx * w; a[j + 3] = c[0]; a[j + 4] = y; a[j + 5] = c[1]; a[j + 6] = c[0] + dz * w; a[j + 7] = y; a[j + 8] = c[1] - dx * w; for (let q = 0; q < 3; q++) { u[k + q * 4] = q - 1; u[k + q * 4 + 1] = f; u[k + q * 4 + 2] = c[3]; u[k + q * 4 + 3] = c[2]; } }
  trail.g.attributes.position.clearUpdateRanges(); trail.g.attributes.position.addUpdateRange(0, n * 9); trail.g.attributes.aq.clearUpdateRanges(); trail.g.attributes.aq.addUpdateRange(0, n * 12); trail.g.attributes.position.needsUpdate = true; trail.g.attributes.aq.needsUpdate = true; trail.g.setDrawRange(0, max(0, (n - 1) * 12));
}

// 눈 내리기 + 눈가루
const SN = 1500, snowG = new T.BufferGeometry(), snowP = new Float32Array(SN * 3); for (let i = 0; i < SN * 3; i++) snowP[i] = random(); snowG.setAttribute('position', new T.BufferAttribute(snowP, 3));
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
const snowPts = new T.Points(snowG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, c: { value: new T.Vector3() }, k: { value: 1 }, px: { value: 1 }, map: { value: dotTex } }, vertexShader: 'uniform float uT,k,px;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=p.y-uT*.085*(.6+position.x*.7);p.x+=sin(uT*.7+position.z*20.)*.02;vec3 b=c/k;p=fract(p-b)-.5;vec4 v=viewMatrix*vec4((p+b)*k,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*.0068*k*(.45+position.z)/-v.z,1.,24.);a=smoothstep(.5,.3,length(p))*smoothstep(.02*k,.1*k,-v.z);}', fragmentShader: 'uniform sampler2D map;varying float a;void main(){gl_FragColor=vec4(vec3(.9,.94,1.2),texture2D(map,gl_PointCoord).a*a*.7);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); snowPts.frustumCulled = false; snowPts.renderOrder = 5; scene.add(snowPts);
const PN = 240, puffs = [], puffG = new T.BufferGeometry(); puffG.setAttribute('position', new T.BufferAttribute(new Float32Array(PN * 3), 3)); puffG.setAttribute('s', new T.BufferAttribute(new Float32Array(PN * 2), 2)); puffG.setAttribute('color', new T.BufferAttribute(new Float32Array(PN * 3).fill(1), 3));
const puffM = new T.Points(puffG, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, map: { value: dotTex } }, vertexShader: 'attribute vec2 s;attribute vec3 color;uniform float px;varying float a;varying vec3 c;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(px*s.x/-v.z,180.);a=s.y;c=color;}', fragmentShader: 'uniform sampler2D map;varying float a;varying vec3 c;void main(){gl_FragColor=vec4(c,texture2D(map,gl_PointCoord).a*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); puffM.frustumCulled = false; puffM.renderOrder = 6; scene.add(puffM);
let pi = 0, spA = 0; function spray(dt) { const Rr = ball.R, v = hypot(ball.vx, ball.vz); if (v < Rr * 1.2 || ball.x > 0 && ball.x < 11 && ball.z > -9 && ball.z < 0) return; const dx = ball.vx / v, dz = ball.vz / v, dsh = G.dashing || pw.fast > 0 ? 1 : 0; spA += dt * (26 + 60 * dsh) * min(1, G.sp || 0); const nc = U.uNight.value, c = [lerp(1, .62, nc), lerp(.95, .7, nc), lerp(.92, 1.15, nc)]; while (spA > 1) { spA--; const sd = random() < .5 ? -1 : 1, o = (.25 + random() * .45) * sd * Rr, k = Rr * (.7 + random()); puffs[pi = (pi + 1) % PN] = { x: ball.x - dx * Rr * .55 - dz * o, y: Rr * .06, z: ball.z - dz * Rr * .55 + dx * o, vx: -dx * k * (.9 + dsh) - dz * sd * k * .75, vy: k * (1.3 + random() * 1.3 + dsh * .9), vz: -dz * k * (.9 + dsh) + dx * sd * k * .75, l: .75 + random() * .35, k: Rr * (.12 + random() * .3), c, g: 1 }; } }
function puff(x, y, z, n, k, col) { for (let i = 0; i < n; i++) { const a = random() * TAU, v = k * (1 + random() * 2); puffs[pi = (pi + 1) % PN] = { x, y, z, vx: cos(a) * v, vy: k * (1.2 + random() * 2.4), vz: sin(a) * v, l: 1, k: k * (.35 + random() * .5), c: col || [1, 1, 1] }; } }
function updPuff(dt) { const p = puffG.attributes.position.array, s = puffG.attributes.s.array, c = puffG.attributes.color.array; for (let i = 0; i < PN; i++) { const f = puffs[i]; if (!f || f.l <= 0) { s[i * 2] = s[i * 2 + 1] = 0; continue; } f.l -= dt * 1.7; f.vy -= (f.g ? ball.R * 4.2 : f.k * 9) * dt; if (f.g) f.k *= 1 + dt * 1.1; f.x += f.vx * dt; f.y = max(0, f.y + f.vy * dt); f.z += f.vz * dt; p[i * 3] = f.x; p[i * 3 + 1] = f.y; p[i * 3 + 2] = f.z; s[i * 2] = f.k; s[i * 2 + 1] = clamp(f.l * 1.4, 0, .9); c.set(f.c, i * 3); } puffG.attributes.position.needsUpdate = puffG.attributes.s.needsUpdate = puffG.attributes.color.needsUpdate = true; }

// 전조등과 가로등 빛줄기
const BN = 150, bmG = new T.CylinderGeometry(1, .07, 1, 20, 1, true).translate(0, .5, 0).rotateX(PI / 2), bmM = new T.InstancedMesh(bmG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...U }, vertexShader: 'varying float z;varying vec3 n,w;varying float lp;void main(){z=position.z;lp=instanceColor.r;mat3 m=mat3(instanceMatrix);vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));n=normalize(m*(vec3(position.xy,-.2)/s));w=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'varying float z;varying vec3 n,w;varying float lp;uniform float uNight;void main(){vec3 v=normalize(cameraPosition-w);float e=pow(abs(dot(normalize(n),v)),2.2);float a=e*pow(1.-z,1.6)*(.25+.75*smoothstep(0.,.05,z))*smoothstep(0.,.25,w.y);vec3 c=mix(vec3(1.,.86,.6),vec3(1.,.72,.38),lp);gl_FragColor=vec4(c*a*mix(1.7,.8,lp)*uNight*(.35+.65*uNight),1.);\n#ifdef LITE\ngl_FragColor.rgb*=.5;\n#endif\n}' }), BN); bmM.instanceColor = new T.InstancedBufferAttribute(new Float32Array(BN * 3), 3); bmM.frustumCulled = false; bmM.renderOrder = 4; bmM.count = 0; scene.add(bmM);
const BT = ['car1', 'car2', 'car3', 'car4', 'taxi', 'police', 'truck', 'food', 'bus1', 'bus2', 'sbus', 'moto']; let bmk = 0;
function beams(D) { if (bmk++ % 6) return; let n = 0; const col = bmM.instanceColor.array, lim = 70 + D * 16, on = U.uNight.value > .1 && D < 90; const add = (x, y, z, dir, L, rx, ry, k) => { if (n >= BN) return; tq.setFromUnitVectors(tv.set(0, 0, 1), dir); tm.compose(ts.set(x, y, z), tq, v2.set(rx, ry, L)); bmM.setMatrixAt(n, tm); col[n * 3] = k; n++; };
  if (on) { for (const t of BT) { const d = TY[t], L = byType[d.i]; for (const i of L) { if (I.st[i] || i % 5 > 2 || hypot(I.x[i] - ball.x, I.z[i] - ball.z) > lim) continue; const a = I.a[i], sx = sin(a), cz = cos(a), f = d.sz[2] / 2 - .05, big = d.sz[1] > 2; for (const s of big || t === 'moto' ? [0] : [-.6, .6]) add(I.x[i] + sx * f + cz * s, big ? .95 : .68, I.z[i] + cz * f - sx * s, v1.set(sx, -.055, cz).normalize(), big ? 15 : 11, big ? 2.6 : 1.5, big ? 1.5 : 1, 0); } }
    for (const i of byType[TY.lamp.i]) { if (I.st[i] || hypot(I.x[i] - ball.x, I.z[i] - ball.z) > lim * .8) continue; const a = I.a[i]; add(I.x[i] + cos(a) * 1.1, 5.4, I.z[i] - sin(a) * 1.1, v1.set(.001, -1, 0), 5.5, 2.5, 2.5, 1); } }
  bmM.count = n; bmM.visible = n > 0; bmM.instanceMatrix.needsUpdate = true; bmM.instanceColor.needsUpdate = true; }

// 이름표
const tags = [], tagS = new T.Scene();
const SPOTS = [['솔안초등학교', 4, -26], ['상동역', ...ll(37.5058355, 126.7531743)], ['신중동역', ...ll(37.5030388, 126.7762325)], ['상동호수공원', ...ll(37.5032, 126.7449)], ['중앙공원', ...ll(37.5002925, 126.7653536)], ['솔안공원', ...ll(37.48805, 126.7577)], ['복사골문화센터', ...ll(37.49465, 126.75435)], ['부천시민회관', ...ll(37.48792, 126.77047)], ['부평역', ...ll(37.4895, 126.7245)], ['인천시청', ...ll(37.4562, 126.7055)], ['인천대공원', ...ll(37.4551, 126.7589)], ['소래포구', ...ll(37.3994, 126.7335)], ['송도 센트럴파크', ...ll(37.3931, 126.6396)], ['인천대학교', ...ll(37.3752, 126.6322)], ['인하대학교', ...ll(37.4481, 126.6497)], ['청라호수공원', ...ll(37.5326, 126.6343)], ['드림파크', ...ll(37.5757, 126.6546)], ['영종하늘도시', ...ll(37.493, 126.563)], ['신도', ...ll(37.5279, 126.4514)], ['부천대학교', ...ll(37.48942, 126.77875)]];
function mkTag(i, txt, kid, px, pz) { const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = '900 44px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; const w = g.measureText(txt).width + 46; c.width = w; c.height = 74; g.font = '900 44px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; g.fillStyle = kid ? 'rgba(255,93,140,.94)' : px !== undefined ? 'rgba(28,120,96,.9)' : 'rgba(24,44,92,.9)'; g.beginPath(); g.roundRect(2, 2, w - 4, 70, 35); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 39); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false })); s.userData = { i, w: w / 74, kid, px, pz }; s.renderOrder = 8; tagS.add(s); tags.push(s); }
function makeTags() { tags.forEach(s => { tagS.remove(s); s.material.map.dispose(); s.material.dispose(); }); tags.length = 0; for (const t of ['k_teacher', 'tongtong', 'dungi', ...KIDS.map(k => 'k_' + k.id)]) for (const i of byType[TY[t].i]) mkTag(i, TY[t].n, 1); for (const i of LANDS) mkTag(i, types[I.t[i]].n, 0); mkTag(moonI, '달 !', 1); for (const [n, x, z] of SPOTS) mkTag(-1, n, 0, x, z); }
function updTags(D) {
  const c = []; for (const s of tags) { const u = s.userData, i = u.i; if (i >= 0 && I.st[i] || G.ph === 'end') { s.visible = false; continue; } const x = i >= 0 ? I.x[i] : u.px, z = i >= 0 ? I.z[i] : u.pz, d = hypot(x - ball.x, z - ball.z), pl = !u.kid;
    const lim = i === moonI ? 1e5 : u.kid ? min(14 + D * 6, 42) : 900 + D * 22; s.visible = d < lim && (u.kid || D > .9 && G.ph !== 'title' && d > D * 2); if (!s.visible) continue; if (pl) { if ((x - cam.position.x) * cam.userData.fx + (z - cam.position.z) * cam.userData.fz > d * .55) c.push([d + (u.px === 4 ? 400 : 0), s]); else s.visible = false; }
    const k = (pl ? .034 : .036) * clamp(1.25 - d / lim * .5, .7, 1.2); s.scale.set(k * u.w, k, 1); s.position.set(x, i >= 0 ? I.h[i] + I.y[i] + (u.kid && i !== moonI ? .22 : 10) : 34 + D * .6, z); }
  c.sort((a, b) => a[0] - b[0]); const mx = D < 20 ? 4 : D < 80 ? 7 : 20; for (let i = mx; i < c.length; i++) c[i][1].visible = false; }

// 부천 지도 (작은 지도 + 큰 지도)
const MP = { cv: null, n: 0 };
{ const im = new Image(); im.onload = () => { const w = 1450, h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const o = g.getImageData(0, 0, w, h), q = o.data; for (let i = 0; i < q.length; i += 4) { const p = q[i + 1] > 128 ? [122, 190, 240] : q[i] > 124 ? [255, 255, 255] : q[i + 2] > 128 ? [188, 226, 190] : [226, 231, 243]; q[i] = p[0]; q[i + 1] = p[1]; q[i + 2] = p[2]; } const k = document.createElement('canvas'); k.width = w; k.height = h; k.getContext('2d').putImageData(o, 0, 0); MP.wd = k; }; im.src = W1; }
{ const a = new Image(), b = new Image(); let k = 0; const go = () => { if (++k < 2) return; const w = a.width, h = a.height, rd = im => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h); }, A = rd(a).data, B = rd(b).data, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), o = g.createImageData(w, h), q = o.data; for (let i = 0; i < q.length; i += 4) { let p = [239, 243, 251]; if (B[i] > 128) p = [188, 226, 190]; if (B[i + 1] > 128) p = [150, 212, 160]; if (A[i] > 128) p = B[i + 2] > 128 ? [255, 214, 140] : [255, 255, 255]; if (A[i + 1] > 128) p = [122, 190, 240]; if (A[i + 2] > 128) p = [96, 104, 128]; q[i] = p[0]; q[i + 1] = p[1]; q[i + 2] = p[2]; q[i + 3] = 255; } g.putImageData(o, 0, 0); const kx = w / CITY.w; g.fillStyle = '#b9c2dc'; for (const [x, z, L, W, an] of CITY.b) { g.save(); g.translate((x - CITY.x0) * kx, (z - CITY.z0) * kx); g.rotate(an * PI / 180); g.fillRect(-L * kx / 2, -W * kx / 2, L * kx, W * kx); g.restore(); } MP.cv = c; MP.k = kx; }; a.onload = b.onload = go; a.src = M1; b.src = M2; }
const places = () => [...LANDS.map(i => [types[I.t[i]].n, I.x[i], I.z[i], I.st[i] === 1]), ...SPOTS];
const MF = '800 {}px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
function label(g, t, x, y, fs, got) { g.font = MF.replace('{}', fs); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = fs * .32; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.fillStyle = got ? '#9aa3bb' : '#1d3670'; g.strokeText(t, x, y); g.fillText(t, x, y); }
function me(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-(G.yaw + inp.look)); g.beginPath(); g.moveTo(0, -r * 1.35); g.lineTo(r, r); g.lineTo(0, r * .45); g.lineTo(-r, r); g.closePath(); g.fillStyle = '#ff3d77'; g.strokeStyle = '#fff'; g.lineWidth = r * .32; g.stroke(); g.fill(); g.restore(); }
let lbR = []; const lbFree = (n, x, y, f) => { const w = f * n.length * .52 + 6, h = f * .72; for (const q of lbR) if (abs(x - q[0]) < w + q[2] && abs(y - q[1]) < h + q[3]) return false; lbR.push([x, y, w, h]); return true; };
function miniMap(D) { if (!MP.cv || MP.n++ % (quality.lite ? 4 : 6)) return; const c = $('#mm'), S = c.width, g = c.getContext('2d'), rad = min(15000, max(460, D * 13)), z = S / 2 / rad, X = x => S / 2 + (x - ball.x) * z, Z = y => S / 2 + (y - ball.z) * z; g.fillStyle = '#e4eaf6'; g.fillRect(0, 0, S, S); g.imageSmoothingEnabled = true; if (MP.wd) g.drawImage(MP.wd, X(WIDE.x0), Z(WIDE.z0), WIDE.w * z, WIDE.h * z); g.drawImage(MP.cv, X(CITY.x0), Z(CITY.z0), CITY.w * z, CITY.h * z); const R_ = S / 2 - 16; const P = places().map(p => [...p.slice(0, 3), p[3], hypot(p[1] - ball.x, p[2] - ball.z)]).sort((a, b) => a[4] - b[4]); let out = 0; lbR = []; for (const [n, x, y, got, d] of P) { let px = X(x), py = Z(y); const dd = hypot(px - S / 2, py - S / 2), far = dd > R_; if (far) { if (got || out++ > 1) continue; px = S / 2 + (px - S / 2) * R_ / dd; py = S / 2 + (py - S / 2) * R_ / dd; } g.beginPath(); g.arc(px, py, far ? 6 : 7, 0, TAU); g.fillStyle = got ? '#b6bdd0' : '#ffb400'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.fill(); g.stroke(); if (!far) { const lx = clamp(px, 60, S - 60); if (lbFree(n, lx, py - 19, 20)) label(g, n, lx, py - 19, 20, got); } } if (D >= MOON_D && !G.moon) { g.beginPath(); g.arc(clamp(X(moonPos[0]), 20, S - 20), clamp(Z(moonPos[1]), 20, S - 20), 13, 0, TAU); g.fillStyle = '#ffd94a'; g.fill(); g.stroke(); } me(g, S / 2, S / 2, 12); const nr = P.find(p => !p[3] && p[4] > D && p[0] !== '솔안초등학교'); $('#near').textContent = nr ? `${nr[0]} ${nr[4] < 1000 ? Math.round(nr[4] / 10) * 10 + 'm' : (nr[4] / 1000).toFixed(1) + 'km'}` : ''; }
function bigMap() { if (!MP.cv) return; pause(); const c = $('#bm'), g = c.getContext('2d'), W = c.width = 1400, k = W / WIDE.w, H = c.height = Math.round(WIDE.h * k); if (MP.wd) g.drawImage(MP.wd, 0, 0, W, H); g.drawImage(MP.cv, (CITY.x0 - WIDE.x0) * k, (CITY.z0 - WIDE.z0) * k, CITY.w * k, CITY.h * k); g.strokeStyle = '#ff5d8c'; g.lineWidth = 4; g.strokeRect((CITY.x0 - WIDE.x0) * k, (CITY.z0 - WIDE.z0) * k, CITY.w * k, CITY.h * k); const X = x => (x - WIDE.x0) * k, Z = z => (z - WIDE.z0) * k; const fs = innerWidth < 700 ? 32 : 23; lbR = []; const inC = (x, z) => x > CITY.x0 && x < CITY.x0 + CITY.w && z > CITY.z0 && z < CITY.z0 + CITY.h; for (const [n, x, z, got] of places()) { if (inC(x, z) && n !== '솔안초등학교') continue; g.beginPath(); g.arc(X(x), Z(z), fs * .33, 0, TAU); g.fillStyle = got ? '#b6bdd0' : '#ffb400'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.fill(); g.stroke(); { const lx = clamp(X(x), fs * n.length * .5, W - fs * n.length * .5), y0 = Z(z), up = y0 - fs * .95, dn = y0 + fs; if (y0 > fs * 1.7 && lbFree(n, lx, up, fs)) label(g, n, lx, up, fs, got); else if (lbFree(n, lx, dn, fs)) label(g, n, lx, dn, fs, got); } } me(g, clamp(X(ball.x), 20, W - 20), clamp(Z(ball.z), 20, H - 20), fs * .62); $('#mapv').classList.add('on'); }

// ═════ 화질 ═════
const QL = [
  { dpr: 2, ms: 4, rf: 1, mb: 1, ao: 1, sh: 2048, vis: 82, stuck: 230, lod: .05 }, { dpr: 1.75, ms: 4, rf: 1, mb: 1, ao: 1, sh: 2048, vis: 76, stuck: 200, lod: .06 }, { dpr: 1.5, ms: 4, rf: 1, mb: 1, ao: 1, sh: 2048, vis: 68, stuck: 180, lod: .075 },
  { dpr: 1.3, ms: 2, rf: 1, mb: 1, ao: 1, sh: 1024, vis: 58, stuck: 150, lod: .1 }, { dpr: 1.1, ms: 2, rf: 0, mb: 1, ao: 0, sh: 1024, vis: 50, stuck: 110, lod: .14 }, { dpr: .9, ms: 0, rf: 0, mb: 1, ao: 0, sh: 512, vis: 46, stuck: 80, lod: .18 },
  { lite: 1, dpr: 1.15, ms: 0, rf: 0, mb: 0, ao: 0, sh: 1024, vis: 44, stuck: 70, lod: .2 }, { lite: 1, dpr: 1, ms: 0, rf: 0, mb: 0, ao: 0, sh: 512, vis: 38, stuck: 55, lod: .28 }, { lite: 1, dpr: .85, ms: 0, rf: 0, mb: 0, ao: 0, sh: 0, vis: 33, stuck: 45, lod: .4 }, { lite: 1, dpr: .68, ms: 0, rf: 0, mb: 0, ao: 0, sh: 0, vis: 28, stuck: 35, lod: .6 }], QM = QL.length - 1;
let RTdirty = 1; let ql = clamp(save.lv3 ?? (WEAK ? 6 : 2), WEAK ? 6 : 0, QM), quality = QL[ql], LITE = 0;
const LM = [MAT, MATS, PM, gMat, bMat, sky.material, bmM.material];
function setLite(v) { if (LITE === v) return; LITE = v; for (const m of LM) { const d = { ...m.defines }; if (v) d.LITE = 1; else delete d.LITE; m.defines = d; m.needsUpdate = true; } roomL.visible = !v; if (v && PP.rt) { PP.rt.depthTexture?.dispose(); PP.rt.dispose(); PP.mip.forEach(m => m.dispose()); PP.up.forEach(m => m.dispose()); PP.ao.dispose(); rRT.setSize(4, 4); PP.rt = null; PP.mip = []; PP.up = []; PP.ao = null; } }
function setQ(i) { ql = clamp(i, 0, QM); quality = QL[ql]; if (save.q === 'auto') save.lv3 = ql; setLite(quality.lite | 0); sun.castShadow = quality.sh > 0; if (quality.sh && sun.shadow.mapSize.x !== quality.sh) { sun.shadow.mapSize.set(quality.sh, quality.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } fit(); }
function fit() { RTdirty = 1; const w = innerWidth, h = innerHeight; R.setPixelRatio(min(devicePixelRatio || 1, quality.dpr)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h > 1 ? 50 : 62; cam.updateProjectionMatrix(); const px = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360)); snowPts.material.uniforms.px.value = px; puffM.material.uniforms.px.value = px; }
addEventListener('resize', fit);
// 느릴 때도(초당 5장이라도) 반드시 내려가는 자동 화질
let fa = .016, slow = 0, fn = 0, ups = 0; const fps = { v: 60 };
function autoQ(raw) {
  if (raw > 1 || G.T < (G.qh || 2)) return; raw = min(raw, .25); fa += (raw - fa) * .08; fn++; fps.v = 1 / fa; if (G.ph !== 'play' && G.ph !== 'title') return;
  const lim = save.q === 'hi' ? .05 : ql > 6 ? .036 : .028; slow = max(0, slow + (raw > lim ? min(3, raw / lim / 1.4) : -1)); if (slow < 20 && fn < 45) return; fn = 0;
  if (slow >= 20 && ql < QM) { setQ(ql < 5 && fa > .06 ? 6 : ql + 1); fa = .018; slow = 0; G.qh = G.T + 1.2; ups = 99; }
  else if (save.q === 'auto' && fa < .0178 && ql > (WEAK ? 6 : 0) && ql !== 6 && ups < 2 && G.ph === 'title') { ups++; setQ(ql - 1); }
}
function setMode(m) { save.q = m; ups = 0; fn = slow = 0; fa = .018; G.qh = G.T + 1.5; setQ(baseQ()); store(); ui(); }
const baseQ = () => save.q === 'hi' ? (WEAK ? 5 : 0) : save.q === 'fast' ? (WEAK ? 7 : 6) : WEAK ? 6 : 2;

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
const G = { ph: 'load', T: 0, left: 180, el: 0, yaw: 0, dash: 1, combo: 0, ct: 0, got: {}, n: 0, kids: [], lands: [], maxR: .6, ev: [], bump: 0, endT: 0, lastBump: -9 };
const inp = { x: 0, y: 0, dash: 0, look: 0 }; const keys = {};
const STAGE = [[.3, '책가방도 붙어요!'], [.95, '친구들도 태우자!'], [2.2, '운동장이 작아졌다!'], [4.5, '자동차도 꿀꺽!'], [9, '버스도 문제없어!'], [18, '빌라가 붙는다!'], [42, '송내동 아파트까지!'], [90, '부천이 내 손안에!'], [MOON_D, '달이 내려왔다! 중앙공원으로!'], [330, '이제 인천으로 굴러가자!'], [600, '인천 앞바다도 꽁꽁!'], [1000, '영종도까지 한 바퀴!'], [1800, '눈덩이가 섬만 해졌다!']];
const NEXT = [['책가방', TY.bag.sv / K], ['친구들', .5 / K], ['미끄럼틀', TY.slide.sv / K], ['자동차', TY.car1.sv / K], ['버스', TY.bus1.sv / K], ['빌라', 18], ['아파트', 55], ['송내역', TY.songnae.sv / K], ['부천시청', TY.cityhall.sv / K], ['성주산', TY.mount.sv / K], ['달', MOON_D], ['문학산', cbrt(360 * 213 * 331) / K], ['인천대교', TY.inbridge.sv / K], ['계양산', cbrt(620 * 395 * 570) / K]];
function reset() {
  save.runs = (save.runs || 0) + 1; buildWorld(save.runs * 77 + 5); lightMap(); makeMeshes(); makeTags(); clearStuck(); makeRider();
  Object.assign(ball, { x: 5.5, z: -3.6, vx: 0, vz: 0, R: D0 / 2 }); ball.q.identity(); Object.assign(G, { left: TM(), el: 0, yaw: 0, dash: 1, combo: 0, ct: 0, got: {}, n: 0, kids: [], lands: [], stg: 0, sn1: 0, moon: 0, trainN: 0, endT: 0, kDone: 0 }); trail.p.length = 0; inp.look = 0; resetPower(); camS.d = 0; $('#feed').innerHTML = '';
}
const volOf = s => .42 * s * s * s;
function grow(v) { const Rr = ball.R, V = 4.18879 * Rr ** 3 + v; ball.R = cbrt(V / 4.18879); }
function pickup(i) {
  const d = types[I.t[i]], s = I.s[i], D = ball.R * 2; I.st[i] = 1; stick(i); grow(volOf(min(s, D * .8)) * G_GAIN * gk_() * (D < .6 ? 1.25 : D > 3 ? .8 * min(1, 350 / D) ** 1.6 : 1)); G.n++; G.combo++; G.ct = 1.1; const fresh = !save.seen[d.id]; G.got[d.id] = (G.got[d.id] || 0) + 1; save.seen[d.id] = (save.seen[d.id] || 0) + 1;
  const Rr = ball.R; if (s > D * .14) puff(I.x[i], min(I.h[i] * .4, Rr), I.z[i], s > D * .35 ? 9 : 4, max(s * .35, Rr * .12)); sPick(s, D, G.combo); if (d.kid) { sGiggle(); G.kids.push(d.n); banner(`<b>${d.n}</b> 합류! 꺄르르~`); } else if (d.land) { G.lands.push(d.n); banner(`<em>${josa(d.n, '을', '를')}</em> 통째로!`); sUp(); }
  else if (d.star && !d.kid) { banner(`<b>${josa(d.n, '이', '가')}</b> 함께해요!`); sGiggle(); }
  if (s > D * .16 || fresh) feed(d, fresh); if (s > D * .3 && navigator.vibrate && save.sfx) try { navigator.vibrate(12); } catch { }
  if (i === moonI) { G.moon = 1; save.moon = 1; banner('<b>달까지 붙였다!!</b>'); sUp(); }
}
let G_GAIN = 1.65;
const qx = new T.Quaternion(), ax = new T.Vector3();
function step(dt) {
  G.el += dt; G.left -= dt; G.ct -= dt; if (G.ct < 0) G.combo = 0;
  let ix = inp.x, iy = inp.y; const kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), ky = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); if (kx || ky) { const l = hypot(kx, ky); ix = kx / l; iy = ky / l; }
  G.dHold = max(0, (G.dHold || 0) - dt); const wantD = inp.dash || keys.Space || G.dHold > 0; if (wantD && !G.dlock && hypot(ix, iy) < .15) { ix = 0; iy = 1; } const D = ball.R * 2, m = min(1, hypot(ix, iy)), dashOn = wantD && G.dash > .02 && !G.dlock; if (dashOn) G.dash = max(0, G.dash - dt * .34); else G.dash = min(1, G.dash + dt * .42); if (G.dash <= .02) G.dlock = 1; if (G.dash > .2) G.dlock = 0; G.dashing = dashOn;
  G.yaw -= ix * dt * 1.5 * (iy < -.3 ? .6 : 1); // 화면 기준 조종
  const fx = -sin(G.yaw), fz = -cos(G.yaw), wx = fx * iy - fz * ix, wz = fz * iy + fx * ix; const vmax = 4.7 * D ** .8 * (dashOn ? 2.1 : 1) * (pw.fast > 0 ? 1.6 : 1), acc = 1 - Math.exp(-dt * 5.5);
  ball.vx += (wx * vmax - ball.vx) * acc; ball.vz += (wz * vmax - ball.vz) * acc;
  const mx = ball.vx * dt, mz = ball.vz * dt, mv = hypot(mx, mz); ball.x += mx; ball.z += mz;
  ball.x = clamp(ball.x, WIDE.x0 + 20, WIDE.x0 + WIDE.w - 20); ball.z = clamp(ball.z, WIDE.z0 + 20, WIDE.z0 + WIDE.h - 20);
  if (mv > 1e-7) { ax.set(mz / mv, 0, -mx / mv); qx.setFromAxisAngle(ax, mv / ball.R); ball.q.premultiply(qx).normalize(); ball.R += gk_() * (pw.snow > 0 ? 4 : 1) * min(mv * .0029, ball.R * .03 * dt) * min(1, 175 / ball.R) ** 1.6; }
  collide(D, dashOn); powers(dt); G.sp = hypot(ball.vx, ball.vz) / (vmax || 1);
  const D2 = ball.R * 2; while (G.stg < STAGE.length && D2 >= STAGE[G.stg][0]) { if (STAGE[G.stg][0] === MOON_D) { I.st[moonI] = 0; I.y[moonI] = 0; G.moonT = G.T; } banner(STAGE[G.stg][1], 1); sUp(); G.stg++; }
  if (G.left <= 0) finish();
}
// ═════ 아이템: 자석·쓰레기통·로켓 썰매·눈구름·시계·호루라기 ═════
const METAL = new Set(['clip', 'scissors', 'cap', 'can', 'mcar', 'robot', 'ttrain', 'globe', 'chair', 'desk', 'tv', 'locker', 'tambourine', 'racket', 'umb', 'shovel', 'bike', 'kick', 'hydrant', 'vending', 'mailbox', 'recycle', 'lamp', 'signal', 'sign', 'stop', 'goal', 'jungle', 'swing', 'slide', 'seesaw', 'hoop', 'flag', 'moto', 'car1', 'car2', 'car3', 'car4', 'taxi', 'police', 'truck', 'food', 'bus1', 'bus2', 'sbus', 'train']);
const TRASH = new Set(['trash', 'can', 'pcup', 'tissue', 'bin', 'recycle', 'parcel', 'milk', 'cap', 'banana', 'apple', 'milkbox', 'crate', 'notebook', 'choco', 'onigiri', 'bottle', 'gift', 'cup', 'snowb', 'leaf', 'potato', 'bung', 'hoppang', 'lolli', 'jelly', 'cookie', 'origami']);
const pw = { mag: 0, bin: 0, fast: 0, snow: 0, call: 0 }, pulled = new Set(), drops = [], PG = {}; let dropT = 0, scanT = 0, lastPw = '';
for (const p of POWER) { p.geo = p.f(); PG[p.id] = p; }
const dropPool = Array.from({ length: 3 }, () => { const g = new T.Group(), m = new T.Mesh(POWER[0].geo, MATS), h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55 })), rg = new T.Mesh(new T.RingGeometry(.62, .74, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.castShadow = true; h.scale.setScalar(2.3); h.position.y = .6; rg.position.y = .02; g.add(m, h, rg); g.visible = false; scene.add(g); return { g, m, h, rg, on: 0 }; });
const pTags = {}; for (const p of POWER) { mkTag(-1, p.n, 1, 0, 0); const s = tags.pop(); s.visible = false; pTags[p.id] = s; }
function resetPower() { for (const k in pw) pw[k] = 0; pulled.clear(); dropPool.forEach(d => { d.on = 0; d.g.visible = false; }); dropT = 3; scanT = 0; for (const k in pTags) pTags[k].visible = false; }
const inRoom = (x, z) => x > 0 && x < 11 && z > -9 && z < 0;
function freeAt(x, z, rad, D) { for (let l = 0; l < 3; l++) { const c = LV[l], m = rad + [1.6, 12.5, 60][l]; if (l === 0 && D > 12) continue; for (let a = floor((x - m) / c); a <= floor((x + m) / c); a++) for (let b = floor((z - m) / c); b <= floor((z + m) / c); b++) { const g = grids[l].get(gk(a, b)); if (g) for (const i of g) if (!I.st[i] && I.s[i] > D * .5 && hypot(I.x[i] - x, I.z[i] - z) < rad + max(I.hx[i], I.hz[i]) * 1.05) return false; } } return true; }
function spawnDrop(D) {
  const d = dropPool.find(d => !d.on); if (!d) return; const room = inRoom(ball.x, ball.z) && D < 2; let ids = ['mag', 'mag', 'fast', 'fast', 'snow', 'time']; if (D < 12) ids.push('bin', 'bin'); if (D > .8 && D < 9 && KIDS.some(k => byType[TY['k_' + k.id].i].some(i => !I.st[i]))) ids.push('call'); ids = ids.filter(i => i !== lastPw && !dropPool.some(q => q.on && q.id === i)); const id = ids[floor(random() * ids.length)];
  for (let t = 0; t < 26; t++) { const a = G.yaw + (random() - .5) * 2.4, q = D * (5 + random() * 8) + .5; let x = ball.x - sin(a) * q, z = ball.z - cos(a) * q; if (room) { x = clamp(x, 1, 10); z = clamp(z, -7.4, -.5); if (hypot(x - ball.x, z - ball.z) < D * 3) continue; } if (x < WIDE.x0 + 40 || x > WIDE.x0 + WIDE.w - 40 || z < WIDE.z0 + 40 || z > WIDE.z0 + WIDE.h - 40 || !freeAt(x, z, D * .7, D)) continue; Object.assign(d, { on: 1, id, x, z, k: D * .75 + .03, t: 0 }); lastPw = id; const p = PG[id]; d.m.geometry = p.geo; d.h.material.color.set(p.c); d.rg.material.color.set(p.c); d.g.visible = true; return; }
}
function powers(dt) {
  const D = ball.R * 2; dropT -= dt; if (dropT <= 0) { dropT = 6 + random() * 4; spawnDrop(D); }
  for (const k in pw) pw[k] = max(0, pw[k] - dt);
  for (const d of dropPool) { if (!d.on) continue; d.t += dt; const q = hypot(d.x - ball.x, d.z - ball.z); if (q < ball.R + d.k * .62) { d.on = 0; d.g.visible = false; gainPower(d.id); } else if (q > D * 34 + 4 || d.t > 40) { d.on = 0; d.g.visible = false; } }
  scanT -= dt; if (scanT <= 0 && (pw.mag || pw.bin || pw.call)) { scanT = .18; const rad = D * 6.5 + 1.1; for (let l = 0; l < 2; l++) { if (!l && D > 9) continue; const c = LV[l]; let n = 0; for (let a = floor((ball.x - rad) / c); a <= floor((ball.x + rad) / c); a++) for (let b = floor((ball.z - rad) / c); b <= floor((ball.z + rad) / c); b++) { const g = grids[l].get(gk(a, b)); if (!g) continue; for (const i of g) { if (I.st[i] || pulled.has(i) || n > 26) continue; const s = I.s[i], t = types[I.t[i]]; if (s > D * .74 || s < D * .03 || !(pw.mag && METAL.has(t.id) || pw.bin && TRASH.has(t.id)) || hypot(I.x[i] - ball.x, I.z[i] - ball.z) > rad) continue; pulled.add(i); n++; } } }
    if (pw.call) for (const k of KIDS) for (const i of byType[TY['k_' + k.id].i]) if (!I.st[i] && !pulled.has(i) && hypot(I.x[i] - ball.x, I.z[i] - ball.z) < 90) pulled.add(i); }
  if (pulled.size) { const sp = hypot(ball.vx, ball.vz) + D * 5 + 1; for (const i of pulled) { if (I.st[i]) { pulled.delete(i); continue; } const dx = ball.x - I.x[i], dz = ball.z - I.z[i], q = hypot(dx, dz) || 1, kid = types[I.t[i]].kid; if (q < ball.R + min(I.hx[i], I.hz[i]) + D * .05) { pulled.delete(i); I.y[i] = 0; if (kid && I.s[i] > D * .8) { G.w8 = 1; continue; } pickup(i); continue; } const m = min(q, sp * dt * (kid ? .9 : 1)); I.x[i] += dx / q * m; I.z[i] += dz / q * m; if (kid) I.a[i] = Math.atan2(dx, dz); else { I.a[i] += dt * 7; I.y[i] = min(ball.R * .9, I.y[i] + D * dt * 1.6); } } }
}
function gainPower(id) { const p = PG[id]; if (id === 'time') G.left += 10; else pw[id] = p.t; scanT = 0; G.pwN = (G.pwN || 0) + 1; banner(`<b>${p.n}</b> ${p.d}`, 1); const Rr = ball.R, c = new T.Color(p.c); puff(ball.x, Rr, ball.z, 26, Rr * .7, [c.r * 1.6 + .2, c.g * 1.6 + .2, c.b * 1.6 + .2]); if (sfxOn()) { const t = A.cx.currentTime; if (id === 'call') for (const q of [0, .16, .32]) tone(2300, t + q, .13, .22, 'square', 2500); else [0, 5, 9, 12, 17].forEach((n, i) => tone(523 * 2 ** (n / 12), t + i * .055, .28, .22, 'triangle')); } }
function drawPower(D) { for (const k in pTags) pTags[k].visible = false; const s = new Set(); for (const i of pulled) s.add(I.t[i]); s.forEach(t => fillType(t, D)); for (const d of dropPool) { if (!d.on || G.ph === 'title' || G.ph === 'end') { d.g.visible = false; continue; } d.g.visible = true; const e = min(1, d.t * 3); d.g.position.set(d.x, 0, d.z); d.g.scale.setScalar(d.k * (e * (2 - e))); d.m.position.y = .14 + sin(G.T * 3) * .07; d.m.rotation.y = G.T * 1.7; d.h.material.opacity = .2 + .05 * sin(G.T * 6); d.rg.scale.setScalar(1 + .12 * sin(G.T * 5)); const t = pTags[d.id]; t.visible = true; t.position.set(d.x, d.k * 1.45, d.z); const k = .04; t.scale.set(k * t.userData.w, k, 1); } }
function pwHud() { const b = $('#pw'); let n = 0; for (const p of POWER) { const v = pw[p.id] || 0; let e = b.querySelector(`[data-p=${p.id}]`); if (v <= 0) { if (e) e.remove(); continue; } if (!e) { e = document.createElement('div'); e.dataset.p = p.id; if (!thC['p_' + p.id]) thC['p_' + p.id] = shoot(p.geo, .5, .2).toDataURL(); const im = new Image(); im.src = thC['p_' + p.id]; im.alt = p.n; e.append(im); e.insertAdjacentHTML('beforeend', '<b></b><i></i>'); e.style.setProperty('--c', p.c); b.append(e); } e.querySelector('b').textContent = Math.ceil(v); e.querySelector('i').style.width = v / p.t * 100 + '%'; n++; } }
const near = [];
function collide(D, dash) {
  const Rr = ball.R, x = ball.x, z = ball.z; near.length = 0;
  for (let l = 0; l < 3; l++) { if (l === 0 && D > 22 || l === 1 && D > 420) continue; const c = LV[l], m = Rr * 1.1 + [1.6, 12.5, 190][l], ml = l === 2 ? max(m, 0) : m; const a0 = floor((x - ml) / c), a1 = floor((x + ml) / c), b0 = floor((z - ml) / c), b1 = floor((z + ml) / c); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const g = grids[l].get(gk(a, b)); if (!g) continue; for (let j = 0; j < g.length; j++) { const i = g[j]; if (I.st[i] === 1) { g[j] = g[g.length - 1]; g.pop(); j--; continue; } if (!I.st[i]) near.push(i); } } }
  for (let j = 0; j < bigs.length; j++) { const i = bigs[j]; if (I.st[i] === 1) { bigs[j] = bigs[bigs.length - 1]; bigs.pop(); j--; } else if (!I.st[i]) near.push(i); }
  const lim = D * (dash ? .72 : K);
  for (const i of near) {
    if (pulled.has(i)) continue;
    const dx = x - I.x[i], dz = z - I.z[i], rr = Rr + I.r[i]; if (dx * dx + dz * dz > rr * rr) continue; const s = I.s[i], d = types[I.t[i]], ca = cos(I.a[i]), sa = sin(I.a[i]); const can = s <= lim; if (s < D * .016) { I.st[i] = 1; grow(volOf(s)); continue; }
    let hx = I.hx[i], hz = I.hz[i]; if (!can && d.col) { hx = hz = d.col * I.sx[i]; } if (!can && (d.id === 'tree' || d.id.startsWith('pine') || d.id === 'xmas')) hx = hz = .35 * I.sx[i]; const ocx = d.cx * I.sx[i], ocz = d.cz * I.sz[i];
    const lx = dx * ca - dz * sa - (can ? ocx : d.col ? 0 : ocx), lz = dx * sa + dz * ca - (can ? ocz : d.col ? 0 : ocz); let px = clamp(lx, -hx, hx), pz = clamp(lz, -hz, hz); let ex = lx - px, ez = lz - pz; const h = I.h[i], yy = h < Rr ? Rr - h : 0, dd = ex * ex + ez * ez + yy * yy, reach = can ? Rr * 1.06 : Rr * .97;
    if (d.id === 'mount' || d.id === 'moon' || d.hill) { const q = hypot(lx, lz), rM = d.hill ? I.sx[i] * .86 : d.id === 'moon' ? 80 : 130; if (q > Rr * .8 + rM) continue; if (!can) { const nx = dx / (q || 1), nz = dz / (q || 1); ball.x += nx * (Rr * .8 + rM - q); ball.z += nz * (Rr * .8 + rM - q); bump(nx, nz, i); continue; } } else if (dd > reach * reach) continue;
    if (can) { pickup(i); continue; }
    if (h < Rr * .3) continue;
    let L = hypot(ex, ez), pen; if (L < 1e-6) { const ox = hx - abs(lx), oz = hz - abs(lz); if (ox < oz) { ex = Math.sign(lx) || 1; ez = 0; pen = ox + Rr; } else { ex = 0; ez = Math.sign(lz) || 1; pen = oz + Rr; } } else { ex /= L; ez /= L; pen = sqrt(max(0, reach * reach - yy * yy)) - L; }
    const nx = ex * ca + ez * sa, nz = -ex * sa + ez * ca; ball.x += nx * pen; ball.z += nz * pen; bump(nx, nz, i);
  }
}
function bump(nx, nz, i) { const vn = ball.vx * nx + ball.vz * nz; if (vn < 0) { const v = hypot(ball.vx, ball.vz); ball.vx -= nx * vn * 1.35; ball.vz -= nz * vn * 1.35; if (-vn > v * .5 && -vn > ball.R * 2 && G.T - G.lastBump > .7) { G.lastBump = G.T; sBump(); G.shake = 1; puff(ball.x - nx * ball.R, ball.R, ball.z - nz * ball.R, 6, ball.R * .25); const d = types[I.t[i]]; say(`${josa(d.n, '은', '는')} ${fmt(I.s[i] / K)}부터 붙어요`); } } }
function play() { audio(); reset(); G.ph = 'play'; store(); ui(); fillAll(D0, 1); say('눈덩이를 굴려서 작은 것부터 붙여요!', 3.5); }
function finish() {
  if (G.ph === 'end') return; G.ph = 'end'; G.endT = 0; G.D = ball.R * 2; save.bt = save.bt || {}; if (save.best && !save.bt[3]) save.bt[3] = save.best; { const k = save.min || 3; G.newBest = G.D > (save.bt[k] || 0); save.bt[k] = max(save.bt[k] || 0, G.D); } save.best = max(save.best, G.D); store(); ui(); sUp(); inp.x = inp.y = inp.dash = 0;
  const D = G.D, t = G.moon && D < 400 ? '달까지 붙인 우주 눈덩이!' : D < .5 ? '교실 눈뭉치' : D < 1.5 ? '책상만 한 눈덩이' : D < 5 ? '운동장 대장 눈덩이' : D < 12 ? '자동차 꿀꺽 눈덩이' : D < 30 ? '송내동 명물 눈덩이' : D < 70 ? '아파트만 한 눈덩이' : D < 150 ? '부천 대표 눈덩이' : D < 400 ? '부천을 삼킨 눈덩이' : D < 1000 ? '인천을 삼킨 눈덩이' : '서해 바다 눈덩이 섬';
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
  const D = ball.R * 2; let yaw = G.yaw + inp.look, zk = sm(.5, 3, D), dist = D * lerp(3.35, 4.9, zk) + .19, hgt = D * lerp(1.95, 3.15, zk) + .13, tx = ball.x, ty = D * .78, tz = ball.z; const port = cam.aspect < 1 ? 1.18 : 1; dist *= port; hgt *= port;
  if (G.ph === 'title') { yaw = G.T * .13; dist = 2.1; hgt = .95; ty = .42; tz = ball.z; }
  if (G.ph === 'end') { const t = G.endT; yaw = G.yaw + PI + sin(t * .25) * .55; const k = sm(0, 2.4, t); dist = lerp(D * 3, D * 3.6 * (cam.aspect < 1 ? 1.45 : 1.05), k); hgt = lerp(D * 1.5, D * .95, k); ty = lerp(D * .7, D * .78, k); if (cam.aspect >= 1) { const o = D * .95 * k; tx -= cos(yaw) * -o; tz += sin(yaw) * -o; } else ty -= D * .55 * k; }
  camS.d = camS.d ? lerp(camS.d, dist, 1 - Math.exp(-dt * 4)) : dist; const kk = camS.d / dist; const dx = sin(yaw) * camS.d, dz = cos(yaw) * camS.d; G.shake = max(0, (G.shake || 0) - dt * 4); const sh = G.shake * D * .03;
  cam.position.set(tx + dx + sin(G.T * 70) * sh, hgt * kk + cos(G.T * 83) * sh, tz + dz); if (G.ph === 'end') cam.lookAt(tx, ty, tz); else cam.lookAt(tx - dx * lerp(.25, .42, zk), ty, tz - dz * lerp(.25, .42, zk));
  { const k = G.dashing || pw.fast > 0 && G.ph === 'play' ? 1 : 0; G.fv = lerp(G.fv || 0, k, 1 - Math.exp(-dt * 5)); cam.fov = (cam.aspect > 1 ? 50 : 62) + G.fv * 9; } cam.near = max(.01, camS.d * .05); cam.far = max(3600, camS.d * 14); cam.updateProjectionMatrix(); const l = hypot(dx, dz); cam.userData.fx = -dx / l; cam.userData.fz = -dz / l;
  U.uCam.value.copy(cam.position); U.uBall.value.set(ball.x, ball.R, ball.z); U.uR.value = ball.R; U.uFade.value = G.ph === 'play' || G.ph === 'pause' ? 1 : 0; sky.position.copy(cam.position); sky.scale.setScalar(cam.far * .9); U.uFogD.value.set(380 + D * 13, 2900 + D * 16);
  const e = G.ph === 'title' ? 3.2 : max(camS.d * 1.9, .7) * (G.ph === 'end' ? 1.2 : 1), sc = sun.shadow.camera; const cxx = ball.x - dx * .35, czz = ball.z - dz * .35; const tex = e * 2 / (quality.sh || 1024); sun.target.position.set(Math.round(cxx / tex) * tex, 0, Math.round(czz / tex) * tex); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, e * 4 + 120 * min(1, D / 3)); sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.near = .01; sc.far = e * 8 + 260 * min(1, D / 3); sc.updateProjectionMatrix(); sun.shadow.normalBias = (tex * 1.3) * 2.2; sun.shadow.bias = -.0006;
  snowPts.material.uniforms.c.value.copy(cam.position); snowPts.material.uniforms.k.value = camS.d * 3.2; snowG.setDrawRange(0, Math.round(SN * (.22 + .78 * U.uAcc.value) * (ql > 3 ? .6 : 1))); snowPts.visible = !(G.ph !== 'end' && ball.x > 0 && ball.x < 11 && ball.z < -.2 && ball.z > -9 && D < 2);
}

// ═════ 글자·버튼 ═════
let bT = 0, sT = 0; function banner(h, big) { const b = $('#ban'); b.innerHTML = h; b.className = ''; void b.offsetWidth; b.className = 'go' + (big ? ' bg' : ''); bT = G.T; }
function say(t, d = 1.8) { const s = $('#say'); s.textContent = t; s.classList.add('on'); sT = G.T + d; }
function feed(d, nw) { const f = $('#feed'), l = f.lastElementChild; if (l && l.dataset.id === d.id) { l.dataset.n = +l.dataset.n + 1; l.querySelector('u').textContent = '×' + l.dataset.n; l.dataset.t = G.T; return; } const e = document.createElement('div'); e.dataset.id = d.id; e.dataset.n = 1; e.dataset.t = G.T; if (thC[d.id] || !quality.lite) e.append(thumb(d)); else e.style.paddingLeft = '16px'; e.insertAdjacentHTML('beforeend', `<span>${d.n}</span><u></u>${nw ? '<i>처음!</i>' : ''}`); f.append(e); while (f.children.length > 4) f.firstElementChild.remove(); }
// 작은 그림: 실제 3D 모델을 찍어서 사용
const thC = {}, thS = new T.Scene(), thCam = new T.PerspectiveCamera(28, 1, .01, 5000), thRT = new T.WebGLRenderTarget(144, 144, { samples: 4 }), thM = new T.MeshLambertMaterial({ vertexColors: true }); thS.add(new T.HemisphereLight('#fff', '#9fb0d0', 2.3)); { const l = new T.DirectionalLight('#fff4dd', 2.6); l.position.set(1, 1.6, 1.4); thS.add(l); }
function shoot(geo, ang = .6, el = .35, col) { const m = new T.Mesh(geo, thM); thM.color.set(col || '#fff'); const s = geo.boundingSphere, r = s.radius; thS.add(m); const d = r / sin(14 * PI / 180) * 1.0; thCam.position.set(s.center.x + sin(ang) * cos(el) * d, s.center.y + sin(el) * d, s.center.z + cos(ang) * cos(el) * d); thCam.near = d * .2; thCam.far = d * 3; thCam.updateProjectionMatrix(); thCam.lookAt(s.center); const cc = new T.Color(); R.getClearColor(cc); const ca = R.getClearAlpha(); R.setRenderTarget(thRT); R.setClearColor(0, 0); R.clear(); R.render(thS, thCam); const px = new Uint8Array(144 * 144 * 4); R.readRenderTargetPixels(thRT, 0, 0, 144, 144, px); R.setRenderTarget(null); R.setClearColor(cc, ca); thS.remove(m); const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'), im = g.createImageData(144, 144); for (let y = 0; y < 144; y++) for (let x = 0; x < 144; x++) { const a = ((143 - y) * 144 + x) * 4, b = (y * 144 + x) * 4; for (let k = 0; k < 3; k++) { const v = px[a + k] / 255; im.data[b + k] = 255 * min(1, v <= .0031 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } im.data[b + 3] = px[a + 3]; } g.putImageData(im, 0, 0); return c; }
function thumb(d) { if (!thC[d.id]) { let g = d.geo; if (d.unit) { g = g.clone(); g.scale(...({ villa: [11, 10, 10], shop: [14, 9, 11], apt: [42, 50, 12], apt2: [40, 62, 15], tower: [22, 22, 18], tower2: [24, 32, 20], tower3: [24, 42, 22], mart: [40, 20, 30], town: [90, 14, 84], danji: [120, 60, 110], factory: [100, 17, 84], sky3: [50, 190, 50], hill: [300, 160, 280], gyeyang: [620, 395, 570], munhak: [360, 213, 331], sorae: [460, 300, 423], manwol: [330, 187, 304], wonmi: [300, 167, 276], horyong: [480, 244, 442], school: [40, 16, 16] }[d.id] || [20, 20, 20])); g.computeBoundingSphere(); } thC[d.id] = shoot(g, d.kid ? .25 : .7, d.kid ? .05 : .38, d.tint ? d.tint[0] : d.unit ? '#e3cdb0' : 0).toDataURL(); } const i = new Image(); i.src = thC[d.id]; i.alt = ''; return i; }
function ui() {
  const p = G.ph; $('#title').classList.toggle('on', p === 'title'); $('#hud').classList.toggle('on', p === 'play' || p === 'pause'); $('#pause').classList.toggle('on', p === 'pause'); if (p !== 'end') $('#end').classList.remove('on'); { const k = save.min || 3, b = (save.bt || {})[k] || (k === 3 ? save.best : 0); $('#best').innerHTML = b ? `${k}분 최고 기록 <b>${fmt(b)}</b>${save.moon ? ' · 달 성공' : ''}` : ''; } document.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('sel', +b.dataset.m === (save.min || 3)));
  document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('sel', b.dataset.q === save.q)); document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('off', !save[b.dataset.t])); document.querySelectorAll('#kids button').forEach(b => b.classList.toggle('sel', b.dataset.k === save.kid)); const c = Object.keys(save.seen).filter(k => TY[k]).length; $('#bookB').textContent = `도감 ${c}/${types.length}`;
}
function hud() {
  const D = ball.R * 2; $('#size').textContent = fmt(D); const L = max(0, Math.ceil(G.left)); miniMap(D); pwHud(); $('#time').textContent = `${floor(L / 60)}:${String(L % 60).padStart(2, '0')}`; $('#time').classList.toggle('hot', L <= 20); const nx = NEXT.find(n => n[1] > D); const pv = [...NEXT].reverse().find(n => n[1] <= D); $('#nxt').textContent = nx ? `다음 ${nx[0]} ${fmt(nx[1])}` : '인천을 몽땅!'; const a = pv ? pv[1] : D0; $('#bar i').style.width = (nx ? clamp(Math.log(D / a) / Math.log(nx[1] / a), 0, 1) * 100 : 100) + '%'; $('#dash').style.setProperty('--d', G.dash * 360 + 'deg'); $('#dash').classList.toggle('on', !!G.dashing); $('#dash').classList.toggle('lock', !!G.dlock);
  if (G.T > sT) $('#say').classList.remove('on'); for (const e of [...$('#feed').children]) if (G.T - e.dataset.t > 3) e.remove();
  // 달·명소 방향 화살표
  const ar = $('#arrow'); if (D >= MOON_D && !G.moon) { const dx = moonPos[0] - ball.x, dz = moonPos[1] - ball.z, a = Math.atan2(-dx, -dz) - (G.yaw + inp.look); ar.style.transform = `translate(-50%,-50%) rotate(${-a}rad) translateY(-${min(innerWidth, innerHeight) * .3}px)`; ar.classList.add('on'); } else ar.classList.remove('on');
}
$('#kids').append(...KIDS.map(k => { const b = document.createElement('button'); b.dataset.k = k.id; const i = new Image(); i.src = shoot(TY['k_' + k.id].geo, .22, .03).toDataURL(); i.alt = ''; b.append(i); b.insertAdjacentHTML('beforeend', `<span>${k.n}</span>`); b.onclick = () => { save.kid = k.id; store(); audio(); makeRider(); ui(); sPick(.01, 1, KIDS.indexOf(k)); }; return b; }));
$('#go').onclick = play; $('#again').onclick = play; $('#home').onclick = () => toTitle(); $('#pz').onclick = () => pause(); $('#mmb').onclick = bigMap; $('#mapB').onclick = bigMap; $('#mapX').onclick = () => { $('#mapv').classList.remove('on'); G.ph = 'play'; ui(); }; $('#rs').onclick = () => { G.ph = 'play'; ui(); }; $('#fin').onclick = () => { G.ph = 'play'; finish(); }; $('#qt').onclick = () => { const b = $('#qt'); if (b.dataset.ok) { resetQuit(); toTitle(); return; } b.dataset.ok = 1; b.textContent = '정말 나갈까요? 한 번 더!'; b.classList.add('sure'); clearTimeout(G.qt_); G.qt_ = setTimeout(resetQuit, 3500); }; document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => setMode(b.dataset.q)); document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; save[t] = save[t] ? 0 : 1; audio(); if (t === 'mus' && A.mu) A.mu.gain.value = save.mus ? .2 : 0; store(); ui(); });
const needOf = d => ({ town: 82, danji: 145, factory: 88, sky3: 130, hill: 210, gyeyang: 925, munhak: 525, sorae: 690, manwol: 475, wonmi: 430, horyong: 665, villa: 16, shop: 11, apt: 42, apt2: 52, tower: 32, tower2: 40, tower3: 46, mart: 55, school: 30, moon: MOON_D }[d.id] || d.sv / K); let bkJob = 0;
$('#bookB').onclick = () => { const b = $('#bookL'), job = ++bkJob; b.innerHTML = ''; $('#bookN').textContent = `붙여 본 것 ${types.filter(d => save.seen[d.id]).length} / ${types.length}`; const L = [...types].sort((p, q) => needOf(p) - needOf(q)); const cells = L.map(d => { const e = document.createElement('div'), n = save.seen[d.id]; if (!n) e.className = 'no'; const nm = document.createElement('span'), sm = document.createElement('small'); nm.textContent = d.n; if (d.n.length > 6) nm.style.fontSize = (78 / d.n.length) + 'px'; sm.textContent = n ? `${n}번 붙임` : needOf(d) <= D0 ? '아직 · 처음부터' : `아직 · ${fmt(needOf(d))}부터`; const h = document.createElement('em'); e.append(h, nm, sm); b.append(e); return [d, h]; }); $('#book').classList.add('on'); let i = 0; const go = () => { if (job !== bkJob || !$('#book').classList.contains('on')) return; for (let k = 0; k < 6 && i < cells.length; k++, i++) cells[i][1].append(thumb(cells[i][0])); if (i < cells.length) requestAnimationFrame(go); }; go(); };
$('#bookX').onclick = () => $('#book').classList.remove('on');
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { save.min = +b.dataset.m; store(); audio(); ui(); sPick(.01, 1, save.min); });
function resetQuit() { clearTimeout(G.qt_); const b = $('#qt'); delete b.dataset.ok; b.textContent = '나가기'; b.classList.remove('sure'); }
function pause() { if (G.ph === 'play') { G.ph = 'pause'; resetQuit(); inp.x = inp.y = inp.dash = 0; if (A.rg) A.rg.gain.value = 0; ui(); } }
try { history.pushState(1, ''); addEventListener('popstate', () => { if (G.ph === 'play' || G.ph === 'pause') { pause(); history.pushState(1, ''); } }); } catch { }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.cx?.suspend(); } else A.cx?.resume(); });
function toTitle() { reset(); save.runs--; if (man) man.visible = false; G.ph = 'title'; ball.R = .22; rider.visible = true; ui(); fillAll(.44, 1); }
// 손가락 조종: 왼쪽 = 굴리기, 오른쪽 = 둘러보기
const st = { id: null, x: 0, y: 0 }, lk = { id: null, x: 0 }, pad = $('#pad');
const mv = e => { const Rm = 62; let dx = e.clientX - st.x, dy = e.clientY - st.y, l = hypot(dx, dy); if (l > Rm) { st.x += dx * (1 - Rm / l); st.y += dy * (1 - Rm / l); dx *= Rm / l; dy *= Rm / l; l = Rm; pad.style.left = st.x + 'px'; pad.style.top = st.y + 'px'; } const k = l < 7 ? 0 : 1; inp.x = k * dx / Rm; inp.y = k * -dy / Rm; if (k) { const n = hypot(inp.x, inp.y), g = min(1, n * 1.35) / n; inp.x *= g; inp.y *= g; } pad.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; };
cv.addEventListener('pointerdown', e => { if (G.ph !== 'play') return; cv.setPointerCapture(e.pointerId); if (st.id === null && e.clientX < innerWidth * .62) { st.id = e.pointerId; st.x = e.clientX; st.y = e.clientY; pad.style.left = st.x + 'px'; pad.style.top = st.y + 'px'; pad.classList.add('on'); mv(e); } else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; } });
cv.addEventListener('pointermove', e => { if (e.pointerId === st.id) mv(e); else if (e.pointerId === lk.id) { G.yaw -= (e.clientX - lk.x) * .006; lk.x = e.clientX; } });
const up = e => { if (e.pointerId === st.id) { st.id = null; inp.x = inp.y = 0; pad.classList.remove('on'); } if (e.pointerId === lk.id) lk.id = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const db = $('#dash'), dOn = () => { if (inp.dash) return; inp.dash = 1; G.dHold = .55; db.classList.add('press'); if (sfxOn()) { nois(A.cx.currentTime, .4, .5, 1400); tone(240, A.cx.currentTime, .3, .2, 'sawtooth', 620); } if (navigator.vibrate) try { navigator.vibrate(18); } catch { } }, dOff = () => { inp.dash = 0; db.classList.remove('press'); };
// 어떤 기기에서도 눌리도록 터치와 마우스를 따로 받음
db.addEventListener('touchstart', e => { e.preventDefault(); dOn(); }, { passive: false }); db.addEventListener('touchend', e => { e.preventDefault(); if (!e.targetTouches.length) dOff(); }, { passive: false }); db.addEventListener('touchcancel', dOff); db.addEventListener('mousedown', dOn); addEventListener('mouseup', dOff); addEventListener('blur', dOff);
addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'Escape') G.ph === 'pause' ? (G.ph = 'play', ui()) : pause(); }); addEventListener('keyup', e => keys[e.code] = 0); addEventListener('contextmenu', e => e.preventDefault());

// ═════ 마무리: 빛 번짐 · 먼 곳 흐림 · 구석 그늘 · 색감 ═════
const PP = { cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T.Scene(), q: null, rt: null, mip: [], up: [], ao: null };
PP.q = new T.Mesh(new T.PlaneGeometry(2, 2)); PP.q.frustumCulled = false; PP.sc.add(PP.q);
const pv = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', pm = (f, un) => new T.ShaderMaterial({ vertexShader: pv, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false }), v_ = v => ({ value: v });
const mDown = pm('uniform sampler2D t;uniform vec2 px;uniform float first;vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.5;gl_FragColor=vec4(c/10.,1.);}', { t: v_(null), px: v_(new T.Vector2()), first: v_(0) });
const mUp = pm('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){float w=(i==0?2.:1.)*(j==0?2.:1.);c+=texture2D(t,u+vec2(float(i),float(j))*px).rgb*w;}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.);}', { t: v_(null), b: v_(null), px: v_(new T.Vector2()), k: v_(1) });
const dz = 'uniform sampler2D d;uniform vec2 nf;float Z(vec2 q){return nf.x*nf.y/(nf.y-texture2D(d,q).x*(nf.y-nf.x));}';
const mAO = pm(dz + 'uniform vec2 pj;uniform float rad;vec3 P(vec2 q){float z=Z(q);return vec3((q*2.-1.)*pj*z,z);}void main(){vec3 p=P(u);if(p.z>rad*70.){gl_FragColor=vec4(1.);return;}vec3 n=normalize(cross(dFdy(p),dFdx(p)));if(dot(n,p)>0.)n=-n;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.;float r=min(rad/(p.z*pj.y*2.),.22);for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;float g=a+float(i)*2.4;vec2 q=u+vec2(cos(g)*pj.y/pj.x,sin(g))*r*sqrt(k);vec3 v=P(q)-p;float vv=dot(v,v);o+=max(0.,dot(v,n)-p.z*.016)*rad/(vv+rad*rad*.05)*step(vv,rad*rad*2.2);}gl_FragColor=vec4(clamp(1.-o*.27,0.,1.));}', { d: v_(null), nf: v_(new T.Vector2()), pj: v_(new T.Vector2()), rad: v_(1) });
const mFin = pm(dz + `uniform sampler2D t,b,s1,s2,ao;uniform vec2 ap;uniform float ua,dof,foc,night,asp,mb;uniform mat4 vi,vp0;uniform vec4 bl4;uniform vec3 sp3;uniform float rb,tm;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
void main(){vec3 c=texture2D(t,u).rgb;float z=Z(u);
if(mb+rb>.01){vec4 w=vi*vec4(u*2.-1.,texture2D(d,u).x*2.-1.,1.);w/=w.w;vec4 q=vp0*w;vec2 ve=(u-(q.xy/q.w*.5+.5))*mb;vec2 rc=u-vec2(.5,.47);ve+=rc*rb*smoothstep(.1,.62,length(rc*vec2(min(asp,1.6),1.)));float L=length(ve);ve*=min(1.,.055/max(L,1e-5));ve*=smoothstep(bl4.w*1.25,bl4.w*2.4,distance(w.xyz,bl4.xyz));if(L>.0008){float j=h(u*77.)-.5;vec3 s=c;float n=1.;for(int i=1;i<8;i++){float k=(float(i)+j)/8.-.5;vec2 p=u+ve*k;float zz=Z(p);float ok=step(foc*1.12,zz);s+=min(texture2D(t,p).rgb,vec3(14.))*ok;n+=ok;}c=s/n;}}
if(ua>.5){float a=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture2D(ao,u+(vec2(float(i),float(j))-1.5)*ap).r;a/=16.;float l=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(.17,.15,.24),vec3(1.),a),vec3(1.),smoothstep(1.2,2.6,l));}
float f=smoothstep(foc*1.5,foc*7.,z)*dof+smoothstep(foc*.62,foc*.3,z)*.75;vec3 s1c=texture2D(s1,u).rgb,s2c=texture2D(s2,u).rgb;c=mix(c,s1c/(1.-min(max(s1c.r,max(s1c.g,s1c.b))*.2,.7)),smoothstep(0.,.45,f));c=mix(c,s2c*1.12,smoothstep(.5,1.,f)*.8);
if(sp3.z>.01){vec3 gr=vec3(0.);vec2 dl=(sp3.xy-u)/14.*.85;vec2 p=u+dl*h(u*37.+tm);float w=1.;for(int i=0;i<14;i++){float sk=step(.9995,texture2D(d,p).x);gr+=min(texture2D(s2,p).rgb,vec3(5.))*sk*w;w*=.92;p+=dl;}c+=gr*.026*sp3.z;}vec3 bl=texture2D(b,u).rgb;c=c*.97+bl*(.006+.011*night);
vec2 q=(u-.5)*vec2(min(asp,1.5),1.);c*=1.-.42*smoothstep(.35,1.05,length(q));
c=aces(c*.86);float l=dot(c,vec3(.3,.59,.11));
// 영화 색감: 그늘은 청록, 밝은 곳은 주황, 필름 곡선
c=mix(vec3(l),c,mix(1.02,.94,night));c=mix(c,c*c*(3.-2.*c),.6);l=dot(c,vec3(.3,.59,.11));vec3 shd=mix(vec3(.006,.008,.018),vec3(.004,.01,.022),night),hil=vec3(1.05,1.005,.93);c=c+shd*(1.-l)*(1.-l);c*=mix(vec3(1.),hil,smoothstep(.3,.95,l));c=mix(c,vec3(l)*vec3(1.02,1.,.97),.06*smoothstep(.55,1.,l));c+=(h(u*713.+tm)-.5)*.011*(1.-l*.6);
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031,c));gl_FragColor=vec4(c+(h(u*991.)-.5)/255.,1.);}`, { t: v_(null), b: v_(null), s1: v_(null), s2: v_(null), ao: v_(null), d: v_(null), nf: v_(new T.Vector2()), ap: v_(new T.Vector2()), ua: v_(0), dof: v_(0), foc: v_(1), night: v_(0), asp: v_(1), mb: v_(0), vi: v_(null), vp0: v_(null), bl4: v_(new T.Vector4()), sp3: v_(new T.Vector3()), rb: v_(0), tm: v_(0) });
function mkRT() {
  RTdirty = 0; PP.rt?.depthTexture?.dispose(); PP.rt?.dispose(); PP.mip.forEach(m => m.dispose()); PP.up.forEach(m => m.dispose()); PP.ao?.dispose(); PP.mip = []; PP.up = [];
  const w = cv.width, h = cv.height, o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }; PP.rt = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: quality.ms, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
  let a = w, b = h; for (let i = 0; i < 6; i++) { a = max(2, a >> 1); b = max(2, b >> 1); PP.mip.push(new T.WebGLRenderTarget(a, b, o)); if (i < 5) PP.up.push(new T.WebGLRenderTarget(a, b, o)); } PP.ao = new T.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false, minFilter: T.LinearFilter });
}
const rCam = new T.PerspectiveCamera(), rRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: false }); U.uRefl.value = rRT.texture; const rl = new T.Vector3(), ru = new T.Vector3();
function reflection() { const on = quality.rf && G.ph !== 'title' && !(ball.R < 1 && ball.x > -1 && ball.x < 12 && ball.z < 0 && ball.z > -9); U.uWet.value = on ? 1 : 0; if (!on) return; const w = cv.width >> 1, h = cv.height >> 1; if (rRT.width !== w || rRT.height !== h) rRT.setSize(w, h);
  rl.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); ru.set(0, 1, 0).applyQuaternion(cam.quaternion); rCam.position.copy(cam.position); rCam.position.y *= -1; rl.y *= -1; ru.y *= -1; rCam.up.copy(ru); rCam.lookAt(rl); rCam.updateMatrixWorld(); rCam.projectionMatrix.copy(cam.projectionMatrix); rCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rCam.matrixWorldInverse.copy(rCam.matrixWorld).invert();
  U.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rCam.projectionMatrix).multiply(rCam.matrixWorldInverse); const hid = [ground, trM, snowPts, puffM], vs = hid.map(o => o.visible); hid.forEach(o => o.visible = false); U.uWet.value = 0; const pf = U.uFade.value; U.uFade.value = 0; R.setRenderTarget(rRT); R.render(scene, rCam); U.uFade.value = pf; U.uWet.value = 1; hid.forEach((o, i) => o.visible = vs[i]); }
const vp = new T.Matrix4(), vpP = new T.Matrix4(), vpI = new T.Matrix4(); let mbT = 0; mFin.uniforms.vi.value = vpI; mFin.uniforms.vp0.value = vpP;
const pass = (m, rt) => { PP.q.material = m; R.setRenderTarget(rt); R.render(PP.sc, PP.cam); };
function present() {
  if (quality.lite) { U.uWet.value = 0; R.setRenderTarget(null); R.render(scene, cam); PP.tri = R.info.render.triangles; if (G.ph !== 'end') { const as = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.autoClear = false; R.render(tagS, cam); R.autoClear = true; R.shadowMap.autoUpdate = as; } mbT = 0; return; }
  if (RTdirty) mkRT(); const D = ball.R * 2; reflection(); R.setRenderTarget(PP.rt); R.render(scene, cam); PP.tri = R.info.render.triangles; const as = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  let src = PP.rt; PP.mip.forEach((m, i) => { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); mDown.uniforms.first.value = i ? 0 : 1; pass(mDown, m); src = m; });
  for (let i = 4; i >= 0; i--) { const t = i === 4 ? PP.mip[5] : PP.up[i + 1]; mUp.uniforms.t.value = t.texture; mUp.uniforms.b.value = PP.mip[i].texture; mUp.uniforms.px.value.set(1 / t.width, 1 / t.height); mUp.uniforms.k.value = 1.1; pass(mUp, PP.up[i]); }
  const ty = Math.tan(cam.fov * PI / 360); if (quality.ao) { const q = mAO.uniforms; q.d.value = PP.rt.depthTexture; q.nf.value.set(cam.near, cam.far); q.pj.value.set(ty * cam.aspect, ty); q.rad.value = max(ball.R * .8, .03) * (G.ph === 'title' ? .6 : 1); pass(mAO, PP.ao); }
  const q = mFin.uniforms; q.t.value = PP.rt.texture; q.b.value = PP.up[0].texture; q.s1.value = PP.mip[0].texture; q.s2.value = PP.mip[1].texture; q.ao.value = PP.ao.texture; q.d.value = PP.rt.depthTexture; q.nf.value.set(cam.near, cam.far); q.ap.value.set(1 / PP.ao.width, 1 / PP.ao.height); q.ua.value = quality.ao; q.foc.value = camS.d; q.dof.value = lerp(1, .22, sm(1, 30, D)); q.night.value = U.uNight.value; q.asp.value = cam.aspect; vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); vpI.copy(vp).invert(); q.vi.value = vpI; q.vp0.value = vpP; q.mb.value = quality.mb && G.ph === 'play' && mbT > 2 ? (G.dashing || pw.fast > 0 ? 1.7 : .85) * clamp(.0166 / max(G.dt, .004), .3, 2) : 0; q.bl4.value.set(ball.x, ball.R, ball.z, ball.R); { q.rb.value = lerp(q.rb.value, quality.mb && G.ph === 'play' ? (G.dashing ? .17 : pw.fast > 0 ? .13 : .035 * min(1, G.sp || 0)) : 0, .12); q.tm.value = G.T % 10; v1.copy(U.uSun.value).multiplyScalar(cam.far * .5).add(cam.position).project(cam); q.sp3.value.set(v1.x * .5 + .5, v1.y * .5 + .5, v1.z < 1 && abs(v1.x) < 1.7 && abs(v1.y) < 1.7 ? (1 - U.uNight.value * .75) * sm(1.7, .7, max(abs(v1.x), abs(v1.y))) : 0); }
  pass(mFin, null); vpP.copy(vp); mbT = G.ph === 'play' ? mbT + 1 : 0; if (G.ph !== 'end') { R.autoClear = false; R.render(tagS, cam); R.autoClear = true; } R.shadowMap.autoUpdate = as;
}
// 길과 집 앞에 번지는 불빛 지도
const lc = document.createElement('canvas'); lc.width = lc.height = 1024; const lT = new T.CanvasTexture(lc); lT.flipY = false; lT.colorSpace = T.NoColorSpace; gU.lm.value = lT;
const lS = ['#ffae4d', '#ffc46b', '#ff8d5a', '#ffd79a'].map(c => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c); q.addColorStop(.35, c + '88'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return k; });
function lightMap() { const g = lc.getContext('2d'), kx = 1024 / CITY.w, kz = 1024 / CITY.h; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'lighter'; const dot = (x, z, r, a, i) => { if (x < CITY.x0 - 30 || z < CITY.z0 - 30 || x > CITY.x0 + CITY.w + 30 || z > CITY.z0 + CITY.h + 30) return; g.globalAlpha = a; g.drawImage(lS[i % 4], (x - r - CITY.x0) * kx, (z - r - CITY.z0) * kz, r * 2 * kx, r * 2 * kz); }; for (let i = 0; i < N; i++) { const t = types[I.t[i]].id; if (t === 'lamp') dot(I.x[i], I.z[i], 19, .8, 1); else if (t === 'shop' || t === 'mart') dot(I.x[i], I.z[i], I.r[i] + 15, .7, i); else if (t === 'villa') { if (i % 3) dot(I.x[i], I.z[i], I.r[i] + 9, .34, i); } else if (t === 'apt' || t === 'tower') dot(I.x[i], I.z[i], I.r[i] + 14, .28, i); else if (BT.includes(t)) { if (i % 5 < 3) { const a = I.a[i]; for (const k of [5, 9]) dot(I.x[i] + sin(a) * k, I.z[i] + cos(a) * k, 4 + k * .4, .5, 3); } } else if (t === 'xmas' || t === 'food' || t === 'snack' || t === 'stop' || t === 'vending') dot(I.x[i], I.z[i], 12, .65, i); } dot(6, 3, 17, .9, 1); dot(30, 46, 20, .8, 1); dot(20, 18, 30, .25, 3); dot(50, 20, 30, .25, 3); lT.needsUpdate = true; }

// ═════ 매 장면 ═════
function frame(dt) {
  G.T += dt; G.dt = dt; U.uT.value = G.T; if (G.ph === 'play') { let t = min(dt, .25); while (t > 1e-4 && G.ph === 'play') { const s = min(t, .0334); step(s); t -= s; } } if (G.ph === 'pause') return;
  const D = ball.R * 2; if (G.ph === 'title') { qx.setFromAxisAngle(ax.set(1, 0, 0), dt * 1.2); ball.q.premultiply(qx); } if (G.ph === 'end') G.endT += dt; U.uAcc.value = G.ph === 'title' ? .25 : .05 + .95 * clamp(G.el / TM(), 0, 1) ** .75; if (G.ph === 'play' && !G.sn1 && G.el > TM() * .3) { G.sn1 = 1; say('함박눈이 펑펑! 눈이 점점 쌓여요', 3); }
  setTOD(G.ph === 'title' ? .1 : clamp(G.el / TM(), 0, 1)); camera(dt);
  bg.position.set(ball.x, ball.R, ball.z); bg.quaternion.copy(ball.q); bm.scale.setScalar(ball.R); updStuck(dt); fillAll(D); drawPower(D); if (G.ph !== 'title') updTrail(); trM.visible = G.ph !== 'title'; if (G.ph === 'play') spray(dt); updPuff(dt); updTags(D); beams(D);
  if (rider) { const k = ball.R * lerp(.6, .36, sm(.5, 3, D)) * (G.ph === 'title' ? 1 : 1), mvv = G.ph === 'title' ? .6 : G.sp || 0, ph = (G.rp = (G.rp || 0) + dt * (4 + mvv * 9)); rider.scale.setScalar(k); rider.position.set(ball.x, D * .985 + abs(sin(ph)) * k * .05 * mvv, ball.z); const ta = G.ph === 'end' || G.ph === 'title' ? (G.ph === 'title' ? G.T * .13 : G.yaw + PI) : mvv > .1 ? Math.atan2(ball.vx, ball.vz) : rider.rotation.y; let da = (ta - rider.rotation.y) % TAU; if (da > PI) da -= TAU; if (da < -PI) da += TAU; rider.rotation.y += da * min(1, dt * 9); rider.userData.legs.forEach((l, i) => l.rotation.x = sin(ph + i * PI) * .85 * mvv); rider.userData.body.rotation.z = sin(ph) * .05 * mvv; rider.userData.body.rotation.x = -.1 * mvv; rider.rotation.z = 0;
    if (G.ph === 'end' && man) { man.visible = true; const a = sm(.4, 1.3, G.endT), R2 = ball.R; man.scale.setScalar(R2 * max(.001, a)); man.position.set(ball.x, D + R2 * .42 + (1 - a) * R2 * 2.5, ball.z); man.rotation.y = Math.atan2(cam.position.x - ball.x, cam.position.z - ball.z); const side = G.yaw + PI + .95; rider.position.set(ball.x + sin(side) * R2 * 1.75, abs(sin(G.T * 4)) * R2 * .12, ball.z + cos(side) * R2 * 1.75); rider.scale.setScalar(R2 * .8); } }
  if (G.moonT && I.st[moonI] === 0) { const a = sm(0, 3, G.T - G.moonT); I.y[moonI] = (1 - a) * 900; fillType(TY.moon.i, D); }
  if (A.rg) { A.rg.gain.value = save.sfx && G.ph === 'play' ? min(.55, (G.sp || 0) * .4) : 0; A.rf.frequency.value = 900 / (1 + D * .05) + 140; } if (G.ph === 'play' && (!quality.lite || (G.hk = (G.hk | 0) + 1) % 5 === 1)) hud(); music(); roomL.intensity = (D < 9 ? 26 : 0) * (.12 + .88 * U.uNight.value); present();
}
let last = 0; function loop(t) { requestAnimationFrame(loop); if (window.__hold) return; const raw = (t - last) / 1000; last = t; if (raw <= 0) return; autoQ(raw); frame(min(raw, .25)); }
window.__g = { meshes, U, rr: R, gain: gainPower, pulled, pw, G, ball, I, types, TY, step, frame, play, finish, inp, toTitle, setQ, setMode, fillAll, near, byType, save, landIdx, get N() { return N; }, get R() { return R; }, fps, WEAK, GPU, get quality() { return quality; }, get ql() { return ql; }, setGain: v => G_GAIN = v, CITY, moonPos, scene, cam, ll };
setQ(save.q === 'auto' ? ql : baseQ()); toTitle(); gU.m1.value.source; ui();
// 물건 모양을 미리 그래픽 칩에 올려 두기 (굴리다가 처음 보는 물건에서 멈칫하지 않게)
{ const sc = new T.Scene(), m = new T.MeshBasicMaterial(), rt = new T.WebGLRenderTarget(4, 4); for (const d of types) for (const g of [d.geo, d.lo]) if (g) { const o = new T.Mesh(g, m); o.frustumCulled = false; sc.add(o); } R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(null); rt.dispose(); m.dispose(); }
frame(.016); $('#load').classList.add('off'); requestAnimationFrame(t => { last = t; loop(t); });
